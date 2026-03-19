// ========================================
// Background League Engine
// Simulates CPU-only poker hands across 16 tables
// Called between hero's hands (interleave model)
// ========================================

import type { Persona } from '../../types/persona';
import { getAllPersonas } from '../engine/personas';
import { Shoe, type Card } from '../engine/deck';
import { evaluateHand, compareHands } from '../engine/evaluator';
import { preflopEquity } from '../engine/equity';
import { makePersonaDecision } from '../engine/ai-decision';
import { gameConfig } from '../../config/game';
import { leagueConfig } from '../../config/league';
import type { LeagueState, LeagueTable, CPUPlayerStats } from './league';

// ========================================
// Simulated hand types (lightweight, no UI)
// ========================================

interface SimPlayer {
	personaId: string;
	persona: Persona;
	stack: number;
	holeCards: Card[];
	bet: number;
	totalBet: number;
	folded: boolean;
	allIn: boolean;
	position: string;
	lastAction: string | undefined;
	actedThisStreet: boolean;
	wasVpip: boolean;
	wasPfr: boolean;
}

type SimPhase = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

interface SimHandState {
	players: SimPlayer[];
	board: Card[];
	pot: number;
	currentBet: number;
	minRaise: number;
	activeIndex: number;
	phase: SimPhase;
	shoe: Shoe;
	btnIndex: number;
}

const POSITIONS_6MAX = gameConfig.rules.positions;

// ========================================
// Main API
// ========================================

/**
 * Advance all CPU tables by a specified number of hands each.
 * Mutates the league state in-place for performance (caller should copy if needed).
 * Returns the updated state.
 */
export function advanceLeague(
	state: LeagueState,
	handsPerTable: number = leagueConfig.handsPerTablePerAdvance,
): LeagueState {
	const personaMap = buildPersonaMap();

	for (const table of state.tables) {
		for (let h = 0; h < handsPerTable; h++) {
			simulateOneHand(table, state.playerStats, personaMap);
			table.handsPlayed++;
			state.totalHandsPlayed++;
		}
	}

	state.lastUpdatedAt = Date.now();
	return state;
}

// ========================================
// Hand simulation
// ========================================

function simulateOneHand(
	table: LeagueTable,
	stats: Record<string, CPUPlayerStats>,
	personaMap: Map<string, Persona>,
): void {
	const shoe = new Shoe();

	// Setup players
	const btnIndex = table.handsPlayed % table.playerIds.length;
	const players: SimPlayer[] = table.playerIds.map((id, i) => {
		const persona = personaMap.get(id);
		if (!persona) return null!;
		const offset = (i - btnIndex + table.playerIds.length) % table.playerIds.length;
		return {
			personaId: id,
			persona,
			stack: leagueConfig.defaultStackBb,
			holeCards: [],
			bet: 0,
			totalBet: 0,
			folded: false,
			allIn: false,
			position: POSITIONS_6MAX[offset] ?? 'BTN',
			lastAction: undefined,
			actedThisStreet: false,
			wasVpip: false,
			wasPfr: false,
		};
	}).filter(Boolean);

	if (players.length < 2) return;

	const state: SimHandState = {
		players,
		board: [],
		pot: 0,
		currentBet: gameConfig.rules.blinds.bigBlind,
		minRaise: gameConfig.rules.blinds.bigBlind,
		activeIndex: 0,
		phase: 'preflop',
		shoe,
		btnIndex: 0, // normalized — first player is BTN after mapping
	};

	// Post blinds
	const sbPlayer = players.find(p => p.position === 'SB');
	const bbPlayer = players.find(p => p.position === 'BB');
	if (sbPlayer) {
		const sbAmt = Math.min(gameConfig.rules.blinds.smallBlind, sbPlayer.stack);
		sbPlayer.stack -= sbAmt;
		sbPlayer.bet = sbAmt;
		sbPlayer.totalBet = sbAmt;
		state.pot += sbAmt;
	}
	if (bbPlayer) {
		const bbAmt = Math.min(gameConfig.rules.blinds.bigBlind, bbPlayer.stack);
		bbPlayer.stack -= bbAmt;
		bbPlayer.bet = bbAmt;
		bbPlayer.totalBet = bbAmt;
		state.pot += bbAmt;
	}

	// Deal hole cards (TDA style: SB first, clockwise, 2 rounds)
	const dealOrder = getDealOrder(players);
	for (const p of dealOrder) p.holeCards.push(shoe.dealOne());
	for (const p of dealOrder) p.holeCards.push(shoe.dealOne());

	// Preflop: UTG acts first
	const utgIndex = players.findIndex(p => p.position === 'UTG');
	state.activeIndex = utgIndex >= 0 ? utgIndex : 0;

	// Play the hand
	playStreet(state);

	if (alivePlayers(state).length > 1 && state.phase !== 'showdown') {
		// Flop
		state.phase = 'flop';
		shoe.burn();
		state.board.push(...shoe.deal(3));
		resetBetsForNewStreet(state);
		playStreet(state);
	}

	if (alivePlayers(state).length > 1 && state.phase !== 'showdown') {
		// Turn
		state.phase = 'turn';
		shoe.burn();
		state.board.push(shoe.dealOne());
		resetBetsForNewStreet(state);
		playStreet(state);
	}

	if (alivePlayers(state).length > 1 && state.phase !== 'showdown') {
		// River
		state.phase = 'river';
		shoe.burn();
		state.board.push(shoe.dealOne());
		resetBetsForNewStreet(state);
		playStreet(state);
	}

	// Resolve & update stats
	resolveAndRecordResults(state, stats);
}

// ========================================
// Street execution
// ========================================

function playStreet(state: SimHandState): void {
	const maxActions = state.players.length * 4; // safety limit
	let actionCount = 0;

	while (actionCount < maxActions) {
		const active = activePlayers(state);
		if (active.length <= 1) break;

		const player = state.players[state.activeIndex];
		if (!player || player.folded || player.allIn) {
			advanceToNext(state);
			actionCount++;
			continue;
		}

		// All active players matched bet and have acted?
		if (isStreetComplete(state)) break;

		// Get AI decision
		const numRaises = state.players.filter(p => p.lastAction === 'raise' || p.lastAction === 'allin').length;
		let openerPosition: string | undefined;
		if (state.phase === 'preflop') {
			const opener = state.players.find(p => p.lastAction === 'raise' && !p.folded);
			openerPosition = opener?.position;
		}

		const street = state.phase as 'preflop' | 'flop' | 'turn' | 'river';
		const decision = makePersonaDecision(
			player.persona,
			street,
			player.position,
			player.holeCards,
			state.board,
			state.pot,
			state.currentBet,
			player.bet,
			player.stack,
			gameConfig.rules.blinds.bigBlind,
			numRaises,
			openerPosition,
		);

		applyAction(state, state.activeIndex, decision.action, decision.amount);
		actionCount++;

		// Check if only 1 alive
		if (alivePlayers(state).length <= 1) break;

		advanceToNext(state);
	}
}

function isStreetComplete(state: SimHandState): boolean {
	const active = activePlayers(state);
	return active.every(p => p.actedThisStreet && p.bet === state.currentBet);
}

function applyAction(
	state: SimHandState,
	playerIndex: number,
	action: string,
	amount?: number,
): void {
	const player = state.players[playerIndex];
	if (!player) return;

	switch (action) {
		case 'fold':
			player.folded = true;
			player.lastAction = 'fold';
			break;

		case 'check':
			player.lastAction = 'check';
			break;

		case 'call': {
			const callAmt = Math.min(state.currentBet - player.bet, player.stack);
			player.stack -= callAmt;
			player.bet += callAmt;
			player.totalBet += callAmt;
			state.pot += callAmt;
			player.lastAction = 'call';
			if (player.stack === 0) player.allIn = true;
			// Track VPIP
			if (state.phase === 'preflop') player.wasVpip = true;
			break;
		}

		case 'raise': {
			const amt = amount || state.currentBet * 2;
			const totalToAdd = amt - player.bet;
			const actualAdd = Math.min(totalToAdd, player.stack);
			player.stack -= actualAdd;
			const newBet = player.bet + actualAdd;
			const raiseSize = newBet - state.currentBet;
			if (raiseSize >= state.minRaise) state.minRaise = raiseSize;
			state.currentBet = newBet;
			player.bet = newBet;
			player.totalBet += actualAdd;
			state.pot += actualAdd;
			player.lastAction = 'raise';
			if (player.stack === 0) player.allIn = true;
			// Reset actedThisStreet for others
			for (const p of state.players) {
				if (p !== player) p.actedThisStreet = false;
			}
			// Track VPIP/PFR
			if (state.phase === 'preflop') {
				player.wasVpip = true;
				player.wasPfr = true;
			}
			break;
		}

		case 'allin': {
			const allInAmt = player.stack;
			const newTotal = player.bet + allInAmt;
			if (newTotal > state.currentBet) {
				const raiseSize = newTotal - state.currentBet;
				if (raiseSize >= state.minRaise) {
					state.minRaise = raiseSize;
					for (const p of state.players) {
						if (p !== player) p.actedThisStreet = false;
					}
				}
				state.currentBet = newTotal;
			}
			player.bet = newTotal;
			player.totalBet += allInAmt;
			state.pot += allInAmt;
			player.stack = 0;
			player.allIn = true;
			player.lastAction = 'allin';
			// Track VPIP/PFR
			if (state.phase === 'preflop') {
				player.wasVpip = true;
				player.wasPfr = true;
			}
			break;
		}
	}

	player.actedThisStreet = true;
}

// ========================================
// Hand resolution
// ========================================

function resolveAndRecordResults(
	state: SimHandState,
	stats: Record<string, CPUPlayerStats>,
): void {
	const alive = alivePlayers(state);

	if (alive.length === 1) {
		// Uncontested
		alive[0].stack += state.pot;
		recordPlayerResult(stats, alive[0], state.pot - alive[0].totalBet);
		// Record losses for folded players
		for (const p of state.players) {
			if (p.folded) {
				recordPlayerResult(stats, p, -p.totalBet);
			}
		}
		return;
	}

	// Run out remaining board cards if needed
	while (state.board.length < 5) {
		state.shoe.burn();
		state.board.push(state.shoe.dealOne());
	}

	// Evaluate all alive hands
	const evaluated = new Map<string, { score: number; name: string; bestCards: Card[] }>();
	for (const p of alive) {
		if (p.holeCards.length === 2 && state.board.length >= 3) {
			const result = evaluateHand([...p.holeCards, ...state.board]);
			evaluated.set(p.personaId, { score: result.score, name: result.name, bestCards: result.bestCards });
		}
	}

	// Build side pots
	const contributors = state.players.filter(p => p.totalBet > 0);
	const aliveBets = [...new Set(alive.map(p => p.totalBet))].sort((a, b) => a - b);
	let prevCap = 0;

	interface PotAward { amount: number; eligible: SimPlayer[] }
	const pots: PotAward[] = [];

	for (const cap of aliveBets) {
		if (cap <= prevCap) continue;
		let amount = 0;
		for (const c of contributors) {
			amount += Math.min(c.totalBet, cap) - Math.min(c.totalBet, prevCap);
		}
		const eligible = alive.filter(p => p.totalBet >= cap);
		if (amount > 0 && eligible.length > 0) {
			pots.push({ amount, eligible });
		}
		prevCap = cap;
	}

	// Award pots
	const winnings = new Map<string, number>();
	for (const pot of pots) {
		const contenders = pot.eligible
			.map(p => ({ player: p, eval: evaluated.get(p.personaId) }))
			.filter((c): c is { player: SimPlayer; eval: { score: number; name: string; bestCards: Card[] } } =>
				c.eval !== undefined);

		if (contenders.length === 0) continue;

		contenders.sort((a, b) => b.eval.score - a.eval.score);
		const bestScore = contenders[0].eval.score;
		const winners = contenders.filter(c => c.eval.score === bestScore);

		const share = pot.amount / winners.length;
		for (const w of winners) {
			winnings.set(w.player.personaId, (winnings.get(w.player.personaId) ?? 0) + share);
		}
	}

	// Record results
	for (const p of state.players) {
		const won = winnings.get(p.personaId) ?? 0;
		const profit = won - p.totalBet;
		recordPlayerResult(stats, p, profit);
	}
}

function recordPlayerResult(
	stats: Record<string, CPUPlayerStats>,
	player: SimPlayer,
	profit: number,
): void {
	const s = stats[player.personaId];
	if (!s) return;
	s.handsPlayed++;
	s.totalProfitBB += profit;
	if (player.wasVpip) s.vpipCount++;
	if (player.wasPfr) s.pfrCount++;
}

// ========================================
// Helpers
// ========================================

function activePlayers(state: SimHandState): SimPlayer[] {
	return state.players.filter(p => !p.folded && !p.allIn);
}

function alivePlayers(state: SimHandState): SimPlayer[] {
	return state.players.filter(p => !p.folded);
}

function advanceToNext(state: SimHandState): void {
	const n = state.players.length;
	let next = (state.activeIndex + 1) % n;
	let checked = 0;
	while (checked < n) {
		const p = state.players[next];
		if (p && !p.folded && !p.allIn) break;
		next = (next + 1) % n;
		checked++;
	}
	state.activeIndex = next;
}

function resetBetsForNewStreet(state: SimHandState): void {
	for (const p of state.players) {
		p.bet = 0;
		p.lastAction = undefined;
		p.actedThisStreet = false;
	}
	state.currentBet = 0;
	state.minRaise = gameConfig.rules.blinds.bigBlind;

	// Post-flop: first to act is first active after BTN (SB direction)
	const n = state.players.length;
	// Find SB
	const sbIndex = state.players.findIndex(p => p.position === 'SB');
	let firstIdx = sbIndex >= 0 ? sbIndex : 0;
	let checked = 0;
	while (checked < n) {
		const p = state.players[firstIdx];
		if (p && !p.folded && !p.allIn) break;
		firstIdx = (firstIdx + 1) % n;
		checked++;
	}
	state.activeIndex = firstIdx;
}

function getDealOrder(players: SimPlayer[]): SimPlayer[] {
	const sbIndex = players.findIndex(p => p.position === 'SB');
	if (sbIndex < 0) return players;
	const order: SimPlayer[] = [];
	for (let i = 0; i < players.length; i++) {
		order.push(players[(sbIndex + i) % players.length]);
	}
	return order;
}

let _personaMapCache: Map<string, Persona> | null = null;

function buildPersonaMap(): Map<string, Persona> {
	if (_personaMapCache) return _personaMapCache;
	const map = new Map<string, Persona>();
	for (const p of getAllPersonas()) {
		map.set(p.id, p);
	}
	_personaMapCache = map;
	return map;
}
