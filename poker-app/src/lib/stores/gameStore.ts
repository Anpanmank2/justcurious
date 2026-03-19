// ========================================
// Svelte Store — bridges game engine to UI
// Smooth, fast operation with instant fold transitions
// Integrated with CPU100人 League system
// ========================================

import { writable, derived, get } from 'svelte/store';
import { gameConfig } from '../../config/game';
import {
	createGame,
	dealNewHand,
	processAction,
	fastFold,
	heroFoldAndNewHand,
	reserveHeroFold,
	checkHeroFoldReservation,
	makeAIDecision,
	type GameState,
	type PlayerAction,
} from '$lib/engine/game';
import { recordHandResult, recordHeroFold, sessionData } from './game';
import {
	onHeroHandComplete,
	refreshRanking,
	getHeroTableCpuPersonas,
} from './leagueStore';

// ========================================
// Helper: get hero stats for ranking
// ========================================
function getHeroStatsForRanking() {
	let session = { records: [] as { voluntaryPut: boolean; preflopRaise: boolean }[], cumulativeProfit: 0 };
	sessionData.subscribe((s) => (session = s))();
	const totalHands = session.records.length;
	const vpipCount = session.records.filter((r) => r.voluntaryPut).length;
	const pfrCount = session.records.filter((r) => r.preflopRaise).length;
	return {
		totalHands,
		totalProfitBB: session.cumulativeProfit,
		vpip: totalHands > 0 ? Math.round((vpipCount / totalHands) * 100 * 10) / 10 : 0,
		pfr: totalHands > 0 ? Math.round((pfrCount / totalHands) * 100 * 10) / 10 : 0,
	};
}

// Core game state — initialize with league personas
export const gameState = writable<GameState>(createGame(getHeroTableCpuPersonas()));

// Derived stores for UI convenience
export const phase = derived(gameState, ($s) => $s.phase);
export const pot = derived(gameState, ($s) => $s.pot);
export const board = derived(gameState, ($s) => $s.board);
export const seats = derived(gameState, ($s) => $s.seats);
export const heroEquity = derived(gameState, ($s) => $s.heroEquity);
export const availableActions = derived(gameState, ($s) => $s.availableActions);
export const handNumber = derived(gameState, ($s) => $s.handNumber);
export const lastResults = derived(gameState, ($s) => $s.lastResults);
export const events = derived(gameState, ($s) => $s.events);
export const activeIndex = derived(gameState, ($s) => $s.activeIndex);
export const dealerIndex = derived(gameState, ($s) => $s.btnSeatIndex);
export const allInEquities = derived(gameState, ($s) => $s.allInEquities);
export const allInShowdown = derived(gameState, ($s) => $s.allInShowdown);
export const currentBet = derived(gameState, ($s) => $s.currentBet);

// UI state
export const showdown = derived(gameState, ($s) => $s.phase === 'showdown');
export const isHeroTurn = derived(gameState, ($s) => {
	const seat = $s.seats[$s.activeIndex];
	return seat?.isHero ?? false;
});

// OD-15: Preflop fold available even when not hero's turn
export const canPreflopFold = derived(gameState, ($s) => {
	if ($s.phase !== 'preflop') return false;
	const hero = $s.seats[$s.heroIndex];
	if (!hero || hero.folded || hero.allIn) return false;
	const currentSeat = $s.seats[$s.activeIndex];
	// Only show when it's NOT hero's turn (when it is hero's turn, normal buttons show)
	return !(currentSeat?.isHero ?? false);
});

// Hero hand info
export const heroCards = derived(gameState, ($s) => {
	const hero = $s.seats[$s.heroIndex];
	return hero?.holeCards ?? [];
});

export const heroStack = derived(gameState, ($s) => {
	const hero = $s.seats[$s.heroIndex];
	return hero?.stack ?? 0;
});

// ========================================
// Timer management
// ========================================
let aiTimer: ReturnType<typeof setTimeout> | null = null;
let showdownTimer: ReturnType<typeof setTimeout> | null = null;

function clearAllTimers() {
	if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
	if (showdownTimer) { clearTimeout(showdownTimer); showdownTimer = null; }
}

// ========================================
// League integration — advance CPU league after each hero hand
// ========================================
function advanceLeagueAfterHand() {
	console.log('[GameStore] advanceLeagueAfterHand called');
	const heroStats = getHeroStatsForRanking();
	onHeroHandComplete(heroStats);
}

// ========================================
// Actions
// ========================================

/** Start a new hand */
export function startNewHand() {
	clearAllTimers();
	gameState.update((s) => dealNewHand(s));
	scheduleAiIfNeeded();
}

/** Hero performs an action */
export function heroAction(action: PlayerAction, raiseAmount?: number) {
	clearAllTimers();

	// If hero folds, record the fold then immediately go to next hand
	if (action === 'fold') {
		recordHeroFold(get(gameState));
		gameState.update((s) => heroFoldAndNewHand(s));
		advanceLeagueAfterHand();
		aiTimer = setTimeout(() => {
			scheduleAiIfNeeded();
		}, gameConfig.timings.betweenHandsDelayMs);
		return;
	}

	gameState.update((s) => processAction(s, 'hero', action, raiseAmount));
	scheduleAiIfNeeded();
}

/** OD-15: Hero reserves preflop fold — immediately deals next hand */
export function heroPreflopFold() {
	clearAllTimers();
	// Record the fold for stats (hero invested blinds at most)
	recordHeroFold(get(gameState));
	// Reserve the fold in engine state, then immediately deal new hand
	gameState.update((s) => {
		const reserved = reserveHeroFold(s);
		return dealNewHand(reserved);
	});
	advanceLeagueAfterHand();
	aiTimer = setTimeout(() => {
		scheduleAiIfNeeded();
	}, gameConfig.timings.betweenHandsDelayMs);
}

/** Hero uses Fast Fold */
export function heroFastFold() {
	clearAllTimers();
	recordHeroFold(get(gameState));
	gameState.update((s) => fastFold(s));
	advanceLeagueAfterHand();
	aiTimer = setTimeout(() => {
		scheduleAiIfNeeded();
	}, gameConfig.timings.betweenHandsDelayMs);
}

/** Schedule AI actions with smooth, fast delays */
function scheduleAiIfNeeded() {
	const s = get(gameState);

	if (s.phase === 'waiting' || s.phase === 'finished') return;

	if (s.phase === 'showdown') {
		// Record hand result for stats tracking
		recordHandResult(s);
		advanceLeagueAfterHand();
		// Auto-deal next hand after short display
		showdownTimer = setTimeout(() => {
			startNewHand();
		}, gameConfig.timings.showdownDisplayMs);
		return;
	}

	const currentSeat = s.seats[s.activeIndex];
	if (!currentSeat || currentSeat.isHero) return;

	// AI delay: fast but varied for natural feel
	const delay = gameConfig.timings.aiDelayMinMs + Math.random() * (gameConfig.timings.aiDelayMaxMs - gameConfig.timings.aiDelayMinMs);
	aiTimer = setTimeout(() => {
		const currentState = get(gameState);

		// Safety: make sure it's still an AI's turn
		const seat = currentState.seats[currentState.activeIndex];
		if (!seat || seat.isHero || currentState.phase === 'showdown' || currentState.phase === 'waiting') return;

		const decision = makeAIDecision(currentState);
		gameState.update((state) =>
			processAction(state, state.seats[state.activeIndex]!.id, decision.action, decision.amount)
		);
		scheduleAiIfNeeded();
	}, delay);
}

/** Skip showdown timer and deal next hand immediately (PD-01: tap skip) */
export function skipShowdown() {
	const s = get(gameState);
	if (s.phase !== 'showdown') return;
	clearAllTimers();
	startNewHand();
}

/** Cleanup */
export function destroyGame() {
	clearAllTimers();
}
