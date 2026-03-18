import { writable, derived } from 'svelte/store';
import type { GameState } from '$lib/engine/game';
import { cardId } from '$lib/engine/deck';
import type { AiCumulativeStats } from '../../types/ranking';
import {
	recordAiHandResults,
	computeRanking,
	aiCumulativeStats,
	rankingEntries,
	clearAiStats,
} from './rankingStore';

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
		threeBet: false,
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
		threeBet: false,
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
}

// ========================================
// User stats — derived from session data
// ========================================

export interface PositionStats {
	position: string;
	hands: number;
	profit: number;
	winRate: number; // bb/100
}

export interface UserStats {
	totalHands: number;
	winRate: number;      // bb/100
	evWinRate: number;    // EV bb/100 (approximate)
	vpip: number;
	pfr: number;
	threeBet: number;
	profit: number;       // total bb won
	graphData: { hand: number; bb: number; evBb: number }[];
	positionStats: PositionStats[];
}

export const userStats = derived(sessionData, ($session) => {
	const records = $session.records;
	const totalHands = records.length;

	if (totalHands === 0) {
		return {
			totalHands: 0,
			winRate: 0,
			evWinRate: 0,
			vpip: 0,
			pfr: 0,
			threeBet: 0,
			profit: 0,
			graphData: [{ hand: 0, bb: 0, evBb: 0 }],
			positionStats: [],
		};
	}

	const profit = $session.cumulativeProfit;
	const winRate = Math.round((profit / totalHands) * 100 * 10) / 10;

	const vpipCount = records.filter((r) => r.voluntaryPut).length;
	const pfrCount = records.filter((r) => r.preflopRaise).length;
	const threeBetCount = records.filter((r) => r.threeBet).length;

	// Build graph data — cumulative profit every hand
	const graphData: { hand: number; bb: number; evBb: number }[] = [{ hand: 0, bb: 0, evBb: 0 }];
	let cumBb = 0;
	let cumEvBb = 0;
	for (let i = 0; i < records.length; i++) {
		cumBb += records[i].profit;
		cumEvBb += records[i].profit * 0.8;
		if ((i + 1) % 5 === 0 || i === records.length - 1) {
			graphData.push({
				hand: i + 1,
				bb: Math.round(cumBb * 10) / 10,
				evBb: Math.round(cumEvBb * 10) / 10,
			});
		}
	}

	// Position-based stats
	const posMap = new Map<string, { hands: number; profit: number }>();
	for (const r of records) {
		const existing = posMap.get(r.position) ?? { hands: 0, profit: 0 };
		existing.hands++;
		existing.profit += r.profit;
		posMap.set(r.position, existing);
	}
	const positions = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
	const positionStats: PositionStats[] = positions.map((pos) => {
		const data = posMap.get(pos) ?? { hands: 0, profit: 0 };
		return {
			position: pos,
			hands: data.hands,
			profit: Math.round(data.profit * 10) / 10,
			winRate: data.hands > 0 ? Math.round((data.profit / data.hands) * 100 * 10) / 10 : 0,
		};
	});

	return {
		totalHands,
		winRate,
		evWinRate: Math.round(winRate * 0.8 * 10) / 10,
		vpip: Math.round((vpipCount / totalHands) * 100 * 10) / 10,
		pfr: Math.round((pfrCount / totalHands) * 100 * 10) / 10,
		threeBet: Math.round((threeBetCount / totalHands) * 100 * 10) / 10,
		profit: Math.round(profit * 10) / 10,
		graphData,
		positionStats,
	};
});

// ========================================
// Ranking integration — delegates to rankingStore
// ========================================

/** Called by gameStore to refresh ranking from current game state */
export function updateRanking(gameState: GameState): void {
	// Record AI cumulative stats
	recordAiHandResults(gameState);

	// Get current snapshots for ranking computation
	const session = getSessionSnapshot();
	const heroHands = session.records.length;
	const heroProfit = session.cumulativeProfit;

	const vpipCount = session.records.filter((r) => r.voluntaryPut).length;
	const pfrCount = session.records.filter((r) => r.preflopRaise).length;

	let aiStats = new Map<string, AiCumulativeStats>();
	aiCumulativeStats.subscribe((s) => (aiStats = s))();

	computeRanking(
		{
			totalHands: heroHands,
			totalProfitBB: heroProfit,
			vpip: heroHands > 0 ? Math.round((vpipCount / heroHands) * 100 * 10) / 10 : 0,
			pfr: heroHands > 0 ? Math.round((pfrCount / heroHands) * 100 * 10) / 10 : 0,
		},
		aiStats,
	);
}

// Helper to synchronously get session snapshot
function getSessionSnapshot(): SessionData {
	let snapshot: SessionData = { records: [], cumulativeProfit: 0 };
	sessionData.subscribe((s) => (snapshot = s))();
	return snapshot;
}
