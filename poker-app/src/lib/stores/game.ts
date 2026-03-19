import { writable, derived } from 'svelte/store';
import type { GameState } from '$lib/engine/game';
import { cardId } from '$lib/engine/deck';
import {
	clearAiStats,
	rankingEntries,
} from './rankingStore';
import { resetLeague } from './leagueStore';

// ========================================
// Session tracking — accumulates results from played hands
// ========================================

export interface HandAction {
	playerName: string;
	isHero: boolean;
	action: string;       // fold, check, call, raise, allin
	amount?: number;
	phase: string;        // preflop, flop, turn, river
}

export interface HandRecord {
	handNumber: number;
	heroBet: number;      // total chips hero invested
	heroWon: number;      // total chips hero received back
	profit: number;       // heroWon - heroBet (in bb)
	voluntaryPut: boolean; // true if hero called/raised preflop (VPIP)
	preflopRaise: boolean; // true if hero raised preflop (PFR)
	threeBet: boolean;     // true if hero 3-bet preflop
	position: string;
	holeCards: string[];   // hero's cards as string IDs e.g. ['As', 'Kh']
	result: 'win' | 'loss' | 'fold'; // outcome type
	board: string[];      // community cards as string IDs
	actions: HandAction[]; // action log for detail view
}

interface SessionData {
	records: HandRecord[];
	cumulativeProfit: number;
}

// ========================================
// localStorage persistence (PD-04)
// ========================================
const STORAGE_KEY = 'tenfour_session';

function loadSession(): SessionData {
	if (typeof window === 'undefined') return { records: [], cumulativeProfit: 0 };
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return { records: [], cumulativeProfit: 0 };
		const parsed = JSON.parse(raw);
		if (Array.isArray(parsed.records) && typeof parsed.cumulativeProfit === 'number') {
			return parsed;
		}
	} catch { /* ignore corrupted data */ }
	return { records: [], cumulativeProfit: 0 };
}

function saveSession(data: SessionData): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	} catch { /* storage full or unavailable */ }
}

export const sessionData = writable<SessionData>(loadSession());

// Auto-save on every update
sessionData.subscribe(saveSession);

/** Clear saved session data and ranking */
export function clearSession(): void {
	sessionData.set({ records: [], cumulativeProfit: 0 });
	clearAiStats();
	rankingEntries.set([]);
	resetLeague();
}

/**
 * Detect whether a player 3-bet preflop.
 * 3-Bet = a re-raise over an opponent's initial raise (open).
 * Open raise (first voluntary raise) is NOT a 3-bet.
 * BB's raise after limps is NOT a 3-bet (no prior raise).
 */
function detect3Bet(events: GameState['events'], playerId: string): boolean {
	let raiseCount = 0; // number of raises seen preflop before this player acts
	let reachedPostflop = false;

	for (const evt of events) {
		if (evt.type === 'phase_change' && evt.phase && evt.phase !== 'preflop') {
			reachedPostflop = true;
			break;
		}
		if (evt.type !== 'action') continue;

		const isRaise = evt.action === 'raise' || evt.action === 'allin';
		if (!isRaise) continue;

		if (evt.playerId === playerId) {
			// Hero is raising — if there's already been at least 1 raise, this is a 3-bet (or 4-bet+)
			if (raiseCount >= 1) return true;
			raiseCount++;
		} else {
			raiseCount++;
		}
	}

	return false;
}

/** Called from gameStore after each hand resolves (showdown) */
export function recordHandResult(resultState: GameState): void {
	const hero = resultState.seats[resultState.heroIndex];
	if (!hero) return;

	// Find hero's result
	const heroResult = resultState.lastResults.find((r) => r.winnerId === 'hero');
	const heroWon = heroResult?.amount ?? 0;

	const heroBet = hero.totalBet;
	const profit = heroWon - heroBet;

	// Detect VPIP: hero voluntarily put chips in preflop (not just posting blinds)
	const heroEvents = resultState.events.filter((e) => e.playerId === 'hero');
	const voluntaryPut = heroEvents.some(
		(e) => e.type === 'action' && (e.action === 'call' || e.action === 'raise' || e.action === 'allin')
	);
	const preflopRaise = heroEvents.some(
		(e) => e.type === 'action' && (e.action === 'raise' || e.action === 'allin')
	);

	// Detect 3-Bet: hero re-raised after an opponent's open raise preflop
	const threeBet = detect3Bet(resultState.events, 'hero');

	// Extract action log for detail view
	const actions: HandAction[] = [];
	let currentPhase = 'preflop';
	for (const evt of resultState.events) {
		if (evt.type === 'phase_change' && evt.phase) {
			currentPhase = evt.phase;
		}
		if (evt.type === 'action' && evt.playerId && evt.action) {
			const seat = resultState.seats.find(s => s?.id === evt.playerId);
			actions.push({
				playerName: seat?.name ?? evt.playerId,
				isHero: evt.playerId === 'hero',
				action: evt.action,
				amount: evt.amount,
				phase: currentPhase,
			});
		}
	}

	const record: HandRecord = {
		handNumber: resultState.handNumber,
		heroBet,
		heroWon,
		profit,
		voluntaryPut,
		preflopRaise,
		threeBet,
		position: hero.position,
		holeCards: hero.holeCards.map(cardId),
		result: profit >= 0 ? 'win' : 'loss',
		board: resultState.board.map(cardId),
		actions,
	};

	sessionData.update((s) => ({
		records: [...s.records, record],
		cumulativeProfit: s.cumulativeProfit + profit,
	}));

	// Record hand range heatmap data
	recordHandRange(record.holeCards, profit);
}

/** Called from gameStore when hero folds (no showdown) */
export function recordHeroFold(state: GameState): void {
	const hero = state.seats[state.heroIndex];
	if (!hero) return;

	const heroBet = hero.totalBet;
	const profit = -heroBet; // lost whatever was invested

	const heroEvents = state.events.filter((e) => e.playerId === 'hero');
	const voluntaryPut = heroEvents.some(
		(e) => e.type === 'action' && (e.action === 'call' || e.action === 'raise' || e.action === 'allin')
	);
	const preflopRaise = heroEvents.some(
		(e) => e.type === 'action' && (e.action === 'raise' || e.action === 'allin')
	);

	// Detect 3-Bet: hero re-raised after an opponent's open raise preflop
	const threeBet = detect3Bet(state.events, 'hero');

	// Extract action log for detail view
	const actions: HandAction[] = [];
	let currentPhase = 'preflop';
	for (const evt of state.events) {
		if (evt.type === 'phase_change' && evt.phase) {
			currentPhase = evt.phase;
		}
		if (evt.type === 'action' && evt.playerId && evt.action) {
			const seat = state.seats.find(s => s?.id === evt.playerId);
			actions.push({
				playerName: seat?.name ?? evt.playerId,
				isHero: evt.playerId === 'hero',
				action: evt.action,
				amount: evt.amount,
				phase: currentPhase,
			});
		}
	}

	const record: HandRecord = {
		handNumber: state.handNumber,
		heroBet,
		heroWon: 0,
		profit,
		voluntaryPut,
		preflopRaise,
		threeBet,
		position: hero.position,
		holeCards: hero.holeCards.map(cardId),
		result: 'fold',
		board: state.board.map(cardId),
		actions,
	};

	sessionData.update((s) => ({
		records: [...s.records, record],
		cumulativeProfit: s.cumulativeProfit + profit,
	}));

	// Record hand range heatmap data
	recordHandRange(record.holeCards, profit);
}

// ========================================
// User stats — derived from session data
// ========================================

export interface PositionStats {
	position: string;
	hands: number;
	profit: number;
	winRate: number; // bb/hand
	vpip: number;    // %
	pfr: number;     // %
	threeBet: number; // %
}

export interface UserStats {
	totalHands: number;
	winRate: number;      // bb/100
	vpip: number;
	pfr: number;
	threeBet: number;
	profit: number;       // total bb won
	graphData: { hand: number; bb: number }[];
	positionStats: PositionStats[];
}

export const userStats = derived(sessionData, ($session) => {
	const records = $session.records;
	const totalHands = records.length;

	if (totalHands === 0) {
		return {
			totalHands: 0,
			winRate: 0,
			vpip: 0,
			pfr: 0,
			threeBet: 0,
			profit: 0,
			graphData: [{ hand: 0, bb: 0 }],
			positionStats: [],
		};
	}

	const profit = $session.cumulativeProfit;
	const winRate = Math.round((profit / totalHands) * 100 * 10) / 10;

	const vpipCount = records.filter((r) => r.voluntaryPut).length;
	const pfrCount = records.filter((r) => r.preflopRaise).length;
	const threeBetCount = records.filter((r) => r.threeBet).length;

	// Build graph data — cumulative profit every hand
	const graphData: { hand: number; bb: number }[] = [{ hand: 0, bb: 0 }];
	let cumBb = 0;
	for (let i = 0; i < records.length; i++) {
		cumBb += records[i].profit;
		if ((i + 1) % 5 === 0 || i === records.length - 1) {
			graphData.push({
				hand: i + 1,
				bb: Math.round(cumBb * 10) / 10,
			});
		}
	}

	// Position-based stats
	const posMap = new Map<string, {
		hands: number;
		profit: number;
		vpipCount: number;
		pfrCount: number;
		threeBetCount: number;
	}>();
	for (const r of records) {
		const existing = posMap.get(r.position) ?? {
			hands: 0, profit: 0, vpipCount: 0, pfrCount: 0, threeBetCount: 0,
		};
		existing.hands++;
		existing.profit += r.profit;
		if (r.voluntaryPut) existing.vpipCount++;
		if (r.preflopRaise) existing.pfrCount++;
		if (r.threeBet) existing.threeBetCount++;
		posMap.set(r.position, existing);
	}
	const positions = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
	const positionStats: PositionStats[] = positions.map((pos) => {
		const data = posMap.get(pos) ?? {
			hands: 0, profit: 0, vpipCount: 0, pfrCount: 0, threeBetCount: 0,
		};
		return {
			position: pos,
			hands: data.hands,
			profit: Math.round(data.profit * 10) / 10,
			winRate: data.hands > 0 ? Math.round((data.profit / data.hands) * 10) / 10 : 0,
			vpip: data.hands > 0 ? Math.round((data.vpipCount / data.hands) * 100 * 10) / 10 : 0,
			pfr: data.hands > 0 ? Math.round((data.pfrCount / data.hands) * 100 * 10) / 10 : 0,
			threeBet: data.hands > 0 ? Math.round((data.threeBetCount / data.hands) * 100 * 10) / 10 : 0,
		};
	});

	return {
		totalHands,
		winRate,
		vpip: Math.round((vpipCount / totalHands) * 100 * 10) / 10,
		pfr: Math.round((pfrCount / totalHands) * 100 * 10) / 10,
		threeBet: Math.round((threeBetCount / totalHands) * 100 * 10) / 10,
		profit: Math.round(profit * 10) / 10,
		graphData,
		positionStats,
	};
});

// ========================================
// Hand Range Heatmap — cumulative per-hand-type stats
// ========================================

const HAND_RANGE_KEY = 'tenfour_hand_range';

const RANK_ORDER = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const;

/**
 * Normalize two hole cards into a canonical 169-type hand name.
 * e.g. ['As', 'Kh'] → 'AKo', ['Js', 'Jh'] → 'JJ', ['Ts', '9s'] → 'T9s'
 */
function normalizeHand(cards: string[]): string {
	if (cards.length < 2) return '';
	const r0 = cards[0][0];
	const s0 = cards[0][1];
	const r1 = cards[1][0];
	const s1 = cards[1][1];

	const i0 = RANK_ORDER.indexOf(r0 as typeof RANK_ORDER[number]);
	const i1 = RANK_ORDER.indexOf(r1 as typeof RANK_ORDER[number]);

	// Higher rank first
	const high = i0 <= i1 ? r0 : r1;
	const low = i0 <= i1 ? r1 : r0;
	const highSuit = i0 <= i1 ? s0 : s1;
	const lowSuit = i0 <= i1 ? s1 : s0;

	if (high === low) return `${high}${low}`; // pair
	if (highSuit === lowSuit) return `${high}${low}s`; // suited
	return `${high}${low}o`; // offsuit
}

export interface HandRangeRecord {
	totalProfitBB: number;
	playCount: number;
}

interface HandRangeData {
	records: Record<string, HandRangeRecord>;
}

function loadHandRange(): HandRangeData {
	if (typeof window === 'undefined') return { records: {} };
	try {
		const raw = localStorage.getItem(HAND_RANGE_KEY);
		if (!raw) return { records: {} };
		const parsed = JSON.parse(raw);
		if (parsed && typeof parsed.records === 'object') return parsed;
	} catch { /* ignore corrupted data */ }
	return { records: {} };
}

function saveHandRange(data: HandRangeData): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(HAND_RANGE_KEY, JSON.stringify(data));
	} catch { /* storage full or unavailable */ }
}

export const handRangeData = writable<HandRangeData>(loadHandRange());
handRangeData.subscribe(saveHandRange);

/** Record a hand's result into the hand range heatmap data */
function recordHandRange(holeCards: string[], profit: number): void {
	const hand = normalizeHand(holeCards);
	if (!hand) return;

	handRangeData.update((data) => {
		const existing = data.records[hand] ?? { totalProfitBB: 0, playCount: 0 };
		existing.totalProfitBB += profit;
		existing.playCount++;
		return { records: { ...data.records, [hand]: existing } };
	});
}

/** Clear hand range data (independent from session reset) */
export function clearHandRange(): void {
	handRangeData.set({ records: {} });
}

/** All 169 hand types in grid order (row=high rank, col=low rank) */
export const HAND_RANGE_GRID: string[][] = RANK_ORDER.map((r, ri) =>
	RANK_ORDER.map((c, ci) => {
		if (ri === ci) return `${r}${c}`; // diagonal = pair
		if (ri < ci) return `${RANK_ORDER[ri]}${RANK_ORDER[ci]}s`; // above = suited
		return `${RANK_ORDER[ci]}${RANK_ORDER[ri]}o`; // below = offsuit
	})
);

