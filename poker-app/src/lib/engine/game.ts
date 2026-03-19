// ========================================
// Poker Game Engine
// Full Texas Hold'em 6-Max with Fast Fold
// ========================================

import { Shoe, type Card } from './deck';
import { evaluateHand, compareHands, HAND_NAMES, type EvaluatedHand, HandRank } from './evaluator';
import { calculateEquity, preflopEquity, type EquityResult } from './equity';
import { gameConfig } from '../../config/game';
import { makePersonaDecision } from './ai-decision';
import { selectTablePersonas } from './personas';
import { runAllGuardrailChecks } from './guardrails';
import type { Persona } from '../../types/persona';

export type Phase = 'waiting' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown' | 'finished';
export type PlayerAction = 'fold' | 'check' | 'call' | 'raise' | 'allin';

// 6-max positions in order of action (preflop)
export const POSITION_NAMES = gameConfig.rules.positions;
export type PositionName = (typeof POSITION_NAMES)[number];

export interface SeatPlayer {
	id: string;
	name: string;
	stack: number; // in bb
	holeCards: Card[];
	bet: number; // current street bet
	totalBet: number; // total invested this hand
	folded: boolean;
	allIn: boolean;
	isHero: boolean;
	seatIndex: number; // 0-5 (fixed seat at the table)
	position: PositionName; // current hand's position
	lastAction?: PlayerAction;
	actedThisStreet: boolean; // has this player taken a voluntary action this street?

	// HUD stats
	vpip: number;
	pfr: number;
	handsPlayed: number;
	winRate: number; // bb/100

	// Persona (AI players only)
	persona?: Persona;

	// Track raises this street for pot type classification
	numRaisesThisStreet: number;
}

export interface PotInfo {
	amount: number;
	eligible: string[]; // player ids eligible for this pot
}

export interface HandResult {
	winnerId: string;
	winnerName: string;
	amount: number;
	handName: string;
	bestCards: Card[];
	/** TDA Rule 17: showdown order index (0 = first to show) */
	showdownOrder?: number;
}

export interface GameEvent {
	type: 'deal' | 'action' | 'community' | 'showdown' | 'win' | 'new_hand' | 'fast_fold' | 'phase_change';
	playerId?: string;
	action?: PlayerAction;
	amount?: number;
	cards?: Card[];
	phase?: Phase;
	results?: HandResult[];
	message?: string;
}

export interface AllInEquityInfo {
	playerId: string;
	playerName: string;
	cards: Card[];
	equity: number; // 0-1
}

export interface GameState {
	phase: Phase;
	handNumber: number;
	shoe: Shoe;

	// Players — seatIndex is fixed, position rotates
	seats: (SeatPlayer | null)[];
	btnSeatIndex: number; // which seat has the button (rotates each hand)
	activeIndex: number; // which seat's turn it is
	heroIndex: number; // which seat is the hero (always 0)

	// Community
	board: Card[];

	// Betting
	pot: number;
	sidePots: PotInfo[];
	currentBet: number;
	minRaise: number;
	bigBlind: number;
	smallBlind: number;

	// Tracking who has acted this street
	lastAggressor: number; // seat index of last raiser
	numActedThisStreet: number;

	// Equity
	heroEquity: number | null;
	equities: (number | null)[];

	// All-in showdown equity display
	allInEquities: AllInEquityInfo[];

	// TDA Rule 16: when all-in and all action complete, cards must be tabled
	allInShowdown: boolean;

	// Available actions for the hero
	availableActions: AvailableActions;

	// Fast Fold
	fastFoldUsed: boolean;

	// OD-15: Preflop fold reservation — hero can fold before their turn
	heroFoldReserved: boolean;

	// Event log
	events: GameEvent[];
	lastResults: HandResult[];
}

export interface AvailableActions {
	canFold: boolean;
	canCheck: boolean;
	canCall: boolean;
	callAmount: number;
	canRaise: boolean;
	/** true = nobody has bet yet this street (so the action is BET, not RAISE) */
	isBet: boolean;
	minRaise: number;
	maxRaise: number;
	canFastFold: boolean;
}

// ========================================
// AI Names
// ========================================
const AI_NAMES = gameConfig.ai.namePool;

// ========================================
// Position helpers
// ========================================

/** Get the position name for a seat given the button seat index */
function getPositionForSeat(seatIndex: number, btnSeatIndex: number): PositionName {
	// Offset from BTN: 0=BTN, 1=SB, 2=BB, 3=UTG, 4=HJ, 5=CO
	const offset = (seatIndex - btnSeatIndex + 6) % 6;
	return POSITION_NAMES[offset];
}

/** Get seat index for a given position */
function getSeatForPosition(position: PositionName, btnSeatIndex: number): number {
	const offset = POSITION_NAMES.indexOf(position);
	return (btnSeatIndex + offset) % 6;
}

// ========================================
// Create initial game state
// ========================================
export function createGame(providedPersonas?: Persona[]): GameState {
	const shoe = new Shoe();
	const seats: (SeatPlayer | null)[] = [];

	// Hero at seat 0
	seats.push({
		id: 'hero',
		name: 'You',
		stack: gameConfig.rules.defaultStackBb,
		holeCards: [],
		bet: 0,
		totalBet: 0,
		folded: false,
		allIn: false,
		isHero: true,
		seatIndex: 0,
		position: 'BTN',
		actedThisStreet: false,
		vpip: 24.2,
		pfr: 19.8,
		handsPlayed: 0,
		winRate: 0,
		numRaisesThisStreet: 0,
	});

	// 5 AI players — use provided personas (from league) or fallback to QA21 pool
	const tablePersonas = providedPersonas ?? selectTablePersonas(5);
	for (let i = 1; i <= 5; i++) {
		const persona = tablePersonas[i - 1];

		seats.push({
			id: persona.id,
			name: persona.display_name,
			stack: gameConfig.rules.defaultStackBb,
			holeCards: [],
			bet: 0,
			totalBet: 0,
			folded: false,
			allIn: false,
			isHero: false,
			seatIndex: i,
			position: 'SB', // will be set properly on deal
			actedThisStreet: false,
			vpip: persona.target_stats.VPIP,
			pfr: persona.target_stats.PFR,
			handsPlayed: Math.floor(
				gameConfig.ai.startingHandsPlayedRange.min +
				Math.random() * (gameConfig.ai.startingHandsPlayedRange.max - gameConfig.ai.startingHandsPlayedRange.min)
			),
			winRate: gameConfig.ai.startingWinRateRange.min + Math.random() * (gameConfig.ai.startingWinRateRange.max - gameConfig.ai.startingWinRateRange.min),
			persona,
			numRaisesThisStreet: 0,
		});
	}

	// Run guardrail checks on assigned personas
	runAllGuardrailChecks(tablePersonas);

	// Start BTN at a random seat
	const btnSeatIndex = Math.floor(Math.random() * 6);

	return {
		phase: 'waiting',
		handNumber: 0,
		shoe,
		seats,
		btnSeatIndex,
		activeIndex: -1,
		heroIndex: 0,
		board: [],
		pot: 0,
		sidePots: [],
		currentBet: 0,
		minRaise: 1,
		bigBlind: gameConfig.rules.blinds.bigBlind,
		smallBlind: gameConfig.rules.blinds.smallBlind,
		lastAggressor: -1,
		numActedThisStreet: 0,
		heroEquity: null,
		equities: new Array(6).fill(null),
		allInEquities: [],
		allInShowdown: false,
		availableActions: emptyActions(),
		fastFoldUsed: false,
		heroFoldReserved: false,
		events: [],
		lastResults: [],
	};
}

function emptyActions(): AvailableActions {
	return {
		canFold: false,
		canCheck: false,
		canCall: false,
		callAmount: 0,
		canRaise: false,
		isBet: false,
		minRaise: 0,
		maxRaise: 0,
		canFastFold: false,
	};
}

// ========================================
// Get active (non-folded, non-allin) players
// ========================================
function activePlayers(state: GameState): SeatPlayer[] {
	return state.seats.filter((s): s is SeatPlayer => s !== null && !s.folded && !s.allIn);
}

function alivePlayers(state: GameState): SeatPlayer[] {
	return state.seats.filter((s): s is SeatPlayer => s !== null && !s.folded);
}

// ========================================
// Deal a new hand
// ========================================
export function dealNewHand(state: GameState): GameState {
	const s = { ...state };
	s.shoe.reset();
	s.handNumber++;
	s.phase = 'preflop';
	s.board = [];
	s.pot = 0;
	s.sidePots = [];
	s.currentBet = s.bigBlind;
	s.minRaise = s.bigBlind;
	s.heroEquity = null;
	s.equities = new Array(6).fill(null);
	s.allInEquities = [];
	s.allInShowdown = false;
	s.fastFoldUsed = false;
	s.heroFoldReserved = false;
	s.events = [];
	s.lastResults = [];
	s.lastAggressor = -1;
	s.numActedThisStreet = 0;

	// Rotate BTN to next seat (clockwise: +1)
	if (s.handNumber > 1) {
		s.btnSeatIndex = (s.btnSeatIndex + 1) % 6;
	}

	// Assign positions based on BTN — reset ALL stacks to 100bb every hand
	for (const seat of s.seats) {
		if (seat) {
			seat.holeCards = [];
			seat.bet = 0;
			seat.totalBet = 0;
			seat.folded = false;
			seat.allIn = false;
			seat.lastAction = undefined;
			seat.actedThisStreet = false;
			seat.numRaisesThisStreet = 0;
			seat.position = getPositionForSeat(seat.seatIndex, s.btnSeatIndex);
			seat.stack = gameConfig.rules.defaultStackBb;
		}
	}

	// Post blinds
	const sbSeat = getSeatForPosition('SB', s.btnSeatIndex);
	const bbSeat = getSeatForPosition('BB', s.btnSeatIndex);
	const sbPlayer = s.seats[sbSeat]!;
	const bbPlayer = s.seats[bbSeat]!;

	const sbAmount = Math.min(s.smallBlind, sbPlayer.stack);
	sbPlayer.stack -= sbAmount;
	sbPlayer.bet = sbAmount;
	sbPlayer.totalBet = sbAmount;
	s.pot += sbAmount;

	const bbAmount = Math.min(s.bigBlind, bbPlayer.stack);
	bbPlayer.stack -= bbAmount;
	bbPlayer.bet = bbAmount;
	bbPlayer.totalBet = bbAmount;
	s.pot += bbAmount;

	// Deal hole cards — TDA: deal starts from SB, clockwise, one card per round x2
	const dealOrder: number[] = [];
	for (let i = 1; i <= 6; i++) {
		dealOrder.push((s.btnSeatIndex + i) % 6); // SB, BB, UTG, HJ, CO, BTN
	}
	// Round 1: one card each
	for (const idx of dealOrder) {
		const seat = s.seats[idx];
		if (seat) seat.holeCards.push(s.shoe.dealOne());
	}
	// Round 2: second card each
	for (const idx of dealOrder) {
		const seat = s.seats[idx];
		if (seat) seat.holeCards.push(s.shoe.dealOne());
	}

	// Pre-flop: first to act is UTG (seat 3 positions after BTN)
	const utgSeat = getSeatForPosition('UTG', s.btnSeatIndex);
	s.activeIndex = utgSeat;

	s.events.push({
		type: 'new_hand',
		message: `Hand #${s.handNumber} — BTN: Seat ${s.btnSeatIndex}`,
	});
	s.events.push({
		type: 'deal',
		message: 'Cards dealt',
	});

	// Calculate hero equity
	updateHeroEquity(s);
	updateAvailableActions(s);

	return s;
}

// ========================================
// Update hero equity
// ========================================
function updateHeroEquity(state: GameState): void {
	const hero = state.seats[state.heroIndex];
	if (!hero || hero.folded || hero.holeCards.length < 2) {
		state.heroEquity = null;
		return;
	}

	if (state.phase === 'preflop') {
		state.heroEquity = preflopEquity(hero.holeCards[0], hero.holeCards[1]);
	} else if (state.board.length >= 3) {
		const alive = alivePlayers(state);
		if (alive.length <= 1) {
			state.heroEquity = 1;
			return;
		}

		const holeCards: Card[][] = [];
		const heroIdx = alive.findIndex((p) => p.isHero);
		for (let i = 0; i < alive.length; i++) {
			holeCards.push(alive[i].holeCards);
		}

		const results = calculateEquity(holeCards, state.board, gameConfig.equity.postflopIterations);
		if (heroIdx >= 0 && heroIdx < results.length) {
			state.heroEquity = results[heroIdx].equityWithTies;
		}
	}
}

// ========================================
// Update available actions for the current player
// ========================================
function updateAvailableActions(state: GameState): void {
	const player = state.seats[state.activeIndex];
	if (!player || player.folded || player.allIn) {
		state.availableActions = emptyActions();
		return;
	}

	const toCall = state.currentBet - player.bet;

	// Preflop: BB is a forced bet, so any voluntary action opening is still a "raise" preflop.
	// Postflop: if currentBet === 0, nobody has bet yet — so the action is "BET".
	const isBet = state.phase !== 'preflop' && state.currentBet === 0;

	// Fast Fold availability (OD-04):
	// BB-only: hero is BB in preflop with no raise facing them
	const hero = state.seats[state.heroIndex]!;
	const canBBFastFold = player.isHero && hero.position === 'BB' && state.phase === 'preflop' && !hero.folded && state.currentBet <= state.bigBlind;

	state.availableActions = {
		canFold: true,
		canCheck: toCall === 0,
		canCall: toCall > 0 && player.stack >= toCall,
		callAmount: Math.min(toCall, player.stack),
		canRaise: player.stack > toCall,
		isBet,
		minRaise: Math.min(state.currentBet + state.minRaise, player.stack + player.bet),
		maxRaise: player.stack + player.bet,
		canFastFold: canBBFastFold,
	};
}

// ========================================
// Process a player action
// ========================================
export function processAction(state: GameState, playerId: string, action: PlayerAction, raiseAmount?: number): GameState {
	const s = { ...state };
	const playerIdx = s.seats.findIndex((seat) => seat?.id === playerId);
	if (playerIdx < 0) return s;
	const player = s.seats[playerIdx]!;
	const bbUnit = gameConfig.rules.blinds.unitLabel;

	switch (action) {
		case 'fold':
			player.folded = true;
			player.lastAction = 'fold';
			s.events.push({ type: 'action', playerId, action: 'fold', message: `${player.name} folds` });
			break;

		case 'check':
			player.lastAction = 'check';
			s.events.push({ type: 'action', playerId, action: 'check', message: `${player.name} checks` });
			break;

		case 'call': {
			const callAmt = Math.min(s.currentBet - player.bet, player.stack);
			player.stack -= callAmt;
			player.bet += callAmt;
			player.totalBet += callAmt;
			s.pot += callAmt;
			player.lastAction = 'call';
			if (player.stack === 0) player.allIn = true;
			s.events.push({ type: 'action', playerId, action: 'call', amount: callAmt, message: `${player.name} calls ${callAmt.toFixed(1)} ${bbUnit}` });
			break;
		}

		case 'raise': {
			const amt = raiseAmount || s.currentBet * 2;
			const totalToAdd = amt - player.bet;
			const actualAdd = Math.min(totalToAdd, player.stack);
			player.stack -= actualAdd;
			const newBet = player.bet + actualAdd;

			// TDA Rule 43: next min raise = max of current minRaise and this raise size
			const raiseSize = newBet - s.currentBet;
			if (raiseSize >= s.minRaise) s.minRaise = raiseSize;

			s.currentBet = newBet;
			player.bet = newBet;
			player.totalBet += actualAdd;
			s.pot += actualAdd;
			player.lastAction = 'raise';
			s.lastAggressor = playerIdx;
			s.numActedThisStreet = 0; // reset — everyone needs to act again
			// Reset actedThisStreet for all other players — they need to respond to the raise
			for (const seat of s.seats) {
				if (seat && seat.id !== playerId) seat.actedThisStreet = false;
			}
			if (player.stack === 0) player.allIn = true;
			s.events.push({ type: 'action', playerId, action: 'raise', amount: newBet, message: `${player.name} raises to ${newBet.toFixed(1)} ${bbUnit}` });
			break;
		}

		case 'allin': {
			const allInAmt = player.stack;
			const newTotal = player.bet + allInAmt;

			if (newTotal > s.currentBet) {
				const raiseSize = newTotal - s.currentBet;
				// Only reopen action if the all-in constitutes a full raise.
				// An all-in for less than a full raise updates currentBet
				// but does NOT reopen action to players who already acted.
				if (raiseSize >= s.minRaise) {
					s.minRaise = raiseSize;
					s.lastAggressor = playerIdx;
					s.numActedThisStreet = 0;
					// Reset actedThisStreet for all other players — full raise reopens action
					for (const seat of s.seats) {
						if (seat && seat.id !== playerId) seat.actedThisStreet = false;
					}
				}
				s.currentBet = newTotal;
			}

			player.bet = newTotal;
			player.totalBet += allInAmt;
			s.pot += allInAmt;
			player.stack = 0;
			player.allIn = true;
			player.lastAction = 'allin';
			s.events.push({ type: 'action', playerId, action: 'allin', amount: newTotal, message: `${player.name} ALL IN ${newTotal.toFixed(1)} ${bbUnit}` });
			break;
		}
	}

	s.numActedThisStreet++;
	player.actedThisStreet = true;

	// Check if hand is over (only 1 player left)
	const alive = alivePlayers(s);
	if (alive.length <= 1) {
		return resolveHand(s);
	}

	// Calculate all-in equities when all remaining players are all-in
	const activeAfterAction = activePlayers(s);
	if (activeAfterAction.length <= 1 && alive.length > 1) {
		calculateAllInEquities(s);
	}

	// Move to next player or next phase
	return advanceGame(s);
}

// ========================================
// Fast Fold — hero folds immediately, gets new hand instantly
// ========================================
export function fastFold(state: GameState): GameState {
	const s = { ...state };
	const hero = s.seats[s.heroIndex]!;
	hero.folded = true;
	hero.lastAction = 'fold';
	s.fastFoldUsed = true;

	s.events.push({
		type: 'fast_fold',
		playerId: 'hero',
		message: '⚡ Fast Fold',
	});

	// Immediately deal a new hand
	return dealNewHand(s);
}

// ========================================
// OD-15: Reserve hero fold — hero can fold preflop before their turn
// Sets a flag; when hero's turn comes, auto-fold is executed
// ========================================
export function reserveHeroFold(state: GameState): GameState {
	const s = { ...state };
	s.heroFoldReserved = true;
	return s;
}

/** Check if hero has a fold reservation and it's their turn — auto-fold */
export function checkHeroFoldReservation(state: GameState): boolean {
	if (!state.heroFoldReserved) return false;
	if (state.phase !== 'preflop') return false;
	const seat = state.seats[state.activeIndex];
	return seat?.isHero ?? false;
}

// ========================================
// Hero folds — immediately deal next hand (no waiting)
// ========================================
export function heroFoldAndNewHand(state: GameState): GameState {
	const s = { ...state };
	const hero = s.seats[s.heroIndex]!;
	hero.folded = true;
	hero.lastAction = 'fold';

	s.events.push({
		type: 'action',
		playerId: 'hero',
		action: 'fold',
		message: 'You fold',
	});

	// Immediately deal next hand — don't wait for AI to finish
	return dealNewHand(s);
}

// ========================================
// Advance to next player or phase
// ========================================
function advanceGame(state: GameState): GameState {
	const s = { ...state };

	// Find next active player (clockwise from current)
	let nextIdx = (s.activeIndex + 1) % 6;
	let checked = 0;

	while (checked < 6) {
		const seat = s.seats[nextIdx];
		if (seat && !seat.folded && !seat.allIn) {
			break;
		}
		nextIdx = (nextIdx + 1) % 6;
		checked++;
	}

	// Check if betting round is complete
	const active = activePlayers(s);
	const allMatched = active.every((p) => p.bet === s.currentBet);
	const allActed = active.every((p) => p.actedThisStreet);

	// Street is done when:
	// 1) Every active player's bet matches the current bet, AND
	// 2) Every active player has had at least one chance to act this street
	//    (using per-player flag to prevent fold-count shrinkage from skipping players)
	const streetComplete = allMatched && allActed;

	if (streetComplete) {
		return advancePhase(s);
	}

	s.activeIndex = nextIdx;
	updateAvailableActions(s);

	return s;
}

// ========================================
// Calculate all-in equities when everyone is all-in
// ========================================
function calculateAllInEquities(state: GameState): void {
	const alive = alivePlayers(state);
	if (alive.length < 2) return;

	// Only calculate when all remaining players are all-in (or only 1 active left)
	const active = activePlayers(state);
	if (active.length > 1) return;

	const holeCards: Card[][] = alive.map(p => p.holeCards);
	const results = calculateEquity(holeCards, state.board, gameConfig.equity.allInIterations);

	state.allInEquities = alive.map((p, i) => ({
		playerId: p.id,
		playerName: p.name,
		cards: p.holeCards,
		equity: results[i]?.equityWithTies ?? 0,
	}));

	// TDA Rule 16: all-in + all action complete → cards must be tabled
	state.allInShowdown = true;
}

// ========================================
// Advance to next phase (flop, turn, river, showdown)
// ========================================
function advancePhase(state: GameState): GameState {
	const s = { ...state };

	// Reset bets for new street
	for (const seat of s.seats) {
		if (seat) {
			seat.bet = 0;
			seat.lastAction = undefined;
			seat.actedThisStreet = false;
		}
	}
	s.currentBet = 0;
	s.minRaise = s.bigBlind;
	s.lastAggressor = -1;
	s.numActedThisStreet = 0;

	switch (s.phase) {
		case 'preflop':
			s.phase = 'flop';
			s.shoe.burn();
			s.board.push(...s.shoe.deal(3));
			s.events.push({ type: 'community', phase: 'flop', cards: s.board.slice(0, 3), message: 'Flop' });
			break;
		case 'flop':
			s.phase = 'turn';
			s.shoe.burn();
			s.board.push(s.shoe.dealOne());
			s.events.push({ type: 'community', phase: 'turn', cards: [s.board[3]], message: 'Turn' });
			break;
		case 'turn':
			s.phase = 'river';
			s.shoe.burn();
			s.board.push(s.shoe.dealOne());
			s.events.push({ type: 'community', phase: 'river', cards: [s.board[4]], message: 'River' });
			break;
		case 'river':
			return resolveHand(s);
	}

	s.events.push({ type: 'phase_change', phase: s.phase });

	// If all active players are all-in, calculate equities and run out the board
	const active = activePlayers(s);
	if (active.length <= 1) {
		const alive = alivePlayers(s);
		if (alive.length > 1) {
			calculateAllInEquities(s);
			if (s.phase !== 'river') {
				return advancePhase(s);
			}
		}
		return resolveHand(s);
	}

	// Post-flop: first to act is first active player after BTN (SB, BB, UTG...)
	// Walk clockwise from SB
	const sbSeat = getSeatForPosition('SB', s.btnSeatIndex);
	let firstIdx = sbSeat;
	let count = 0;
	while (count < 6) {
		const seat = s.seats[firstIdx];
		if (seat && !seat.folded && !seat.allIn) break;
		firstIdx = (firstIdx + 1) % 6;
		count++;
	}
	s.activeIndex = firstIdx;

	updateHeroEquity(s);
	updateAvailableActions(s);

	return s;
}

// ========================================
// Side pot calculation
// ========================================

interface SidePotEntry {
	amount: number;
	eligible: string[]; // player IDs eligible for this pot
}

/**
 * Build side pots from player bets.
 * Algorithm: sort alive players by totalBet ascending, peel off layers.
 */
function buildSidePots(alivePlayers: SeatPlayer[]): SidePotEntry[] {
	const sorted = [...alivePlayers].sort((a, b) => a.totalBet - b.totalBet);
	const pots: SidePotEntry[] = [];
	let prevCap = 0;

	for (let i = 0; i < sorted.length; i++) {
		const cap = sorted[i].totalBet;
		if (cap <= prevCap) continue;

		const layerSize = cap - prevCap;
		// Everyone who put in at least this much is eligible
		const eligible = sorted.filter((p) => p.totalBet >= cap).map((p) => p.id);
		// The pot for this layer = layerSize * number of players who contributed at least this much
		// (including folded players who put in chips)
		pots.push({ amount: 0, eligible });

		// Count contributions from ALL players (including folded)
		// We need to recalculate from all seats
		pots[pots.length - 1].amount = layerSize * eligible.length;
		prevCap = cap;
	}

	return pots;
}

/**
 * Build side pots considering all players (including folded ones who contributed chips).
 */
function buildSidePotsFromAllPlayers(seats: (SeatPlayer | null)[]): SidePotEntry[] {
	// Collect all players who put chips in (including folded)
	const contributors = seats.filter((s): s is SeatPlayer => s !== null && s.totalBet > 0);
	if (contributors.length === 0) return [];

	// Alive (non-folded) players — only they can WIN pots
	const alive = contributors.filter((p) => !p.folded);

	// Get unique bet levels from alive players (folded players don't create new pot boundaries)
	const betLevels = [...new Set(alive.map((p) => p.totalBet))].sort((a, b) => a - b);

	const pots: SidePotEntry[] = [];
	let prevCap = 0;

	for (const cap of betLevels) {
		const layerSize = cap - prevCap;
		if (layerSize <= 0) continue;

		// Eligible to WIN: alive players who invested >= cap
		const eligible = alive.filter((p) => p.totalBet >= cap).map((p) => p.id);

		// Amount: each contributor puts in min(their totalBet, cap) - prevCap (clamped to 0)
		let amount = 0;
		for (const c of contributors) {
			amount += Math.min(c.totalBet, cap) - Math.min(c.totalBet, prevCap);
		}

		if (amount > 0 && eligible.length > 0) {
			pots.push({ amount, eligible });
		}
		prevCap = cap;
	}

	return pots;
}

// ========================================
// Resolve hand — determine winners (with side pots)
// ========================================
function resolveHand(state: GameState): GameState {
	const s = { ...state };
	s.phase = 'showdown';

	const alive = alivePlayers(s);
	const results: HandResult[] = [];

	if (alive.length === 1) {
		// Uncontested — winner takes entire pot
		const winner = alive[0];
		winner.stack += s.pot;
		results.push({
			winnerId: winner.id,
			winnerName: winner.name,
			amount: s.pot,
			handName: 'Uncontested',
			bestCards: [],
		});
	} else {
		// Evaluate all alive hands
		const evaluated = new Map<string, EvaluatedHand>();
		for (const p of alive) {
			if (p.holeCards.length === 2 && s.board.length >= 3) {
				evaluated.set(p.id, evaluateHand([...p.holeCards, ...s.board]));
			}
		}

		// Build side pots
		const pots = buildSidePotsFromAllPlayers(s.seats);

		// Store for UI display
		s.sidePots = pots.map((p) => ({ amount: p.amount, eligible: p.eligible }));

		// Award each pot to its winner(s)
		// TDA Rule 20: odd chips go to the first eligible seat left of the button
		for (const pot of pots) {
			// Among eligible players, find the best hand
			const contenders = pot.eligible
				.map((id) => ({ id, hand: evaluated.get(id) }))
				.filter((c): c is { id: string; hand: EvaluatedHand } => c.hand !== undefined);

			if (contenders.length === 0) continue;

			contenders.sort((a, b) => compareHands(b.hand, a.hand));
			const bestScore = contenders[0].hand.score;
			const winners = contenders.filter((c) => c.hand.score === bestScore);

			// Integer-safe split: use smallest denomination (0.5 bb)
			const unit = gameConfig.rules.showdownChipUnitBb;
			const totalUnits = Math.round(pot.amount / unit);
			const baseUnits = Math.floor(totalUnits / winners.length);
			let remainderUnits = totalUnits - baseUnits * winners.length;

			// Sort winners by seat position: first seat left of BTN gets odd chip(s)
			const winnerSeats = winners.map((w) => {
				const seat = s.seats.find((seat) => seat?.id === w.id);
				const seatIdx = seat?.seatIndex ?? 0;
				// Distance clockwise from BTN+1 (SB position)
				const dist = (seatIdx - s.btnSeatIndex - 1 + 6) % 6;
				return { ...w, seat, seatIdx, dist };
			}).sort((a, b) => a.dist - b.dist);

			for (const w of winnerSeats) {
				let myUnits = baseUnits;
				if (remainderUnits > 0) {
					myUnits++;
					remainderUnits--;
				}
				const share = myUnits * unit;
				if (w.seat) {
					w.seat.stack += share;
					const existing = results.find((r) => r.winnerId === w.id);
					if (existing) {
						existing.amount += share;
					} else {
						results.push({
							winnerId: w.id,
							winnerName: w.seat.name,
							amount: share,
							handName: w.hand.name,
							bestCards: w.hand.bestCards,
						});
					}
				}
			}
		}
	}

	// TDA Rule 17: Assign showdown order.
	// Last aggressor on the final street shows first; if no final bet, first to act shows first.
	if (alive.length > 1) {
		const startSeat = s.lastAggressor >= 0
			? s.lastAggressor
			: getSeatForPosition('SB', s.btnSeatIndex);
		const aliveIds = new Set(alive.map((p) => p.id));
		const showOrder: string[] = [];
		for (let i = 0; i < 6; i++) {
			const idx = (startSeat + i) % 6;
			const seat = s.seats[idx];
			if (seat && aliveIds.has(seat.id)) {
				showOrder.push(seat.id);
			}
		}
		for (const r of results) {
			r.showdownOrder = showOrder.indexOf(r.winnerId);
		}
	}

	s.pot = 0;
	s.lastResults = results;
	s.heroEquity = null;

	s.events.push({
		type: 'showdown',
		results,
		message: results.map((r) => `${r.winnerName} wins ${r.amount.toFixed(1)} bb${r.handName !== 'Uncontested' ? ` (${r.handName})` : ''}`).join(' | '),
	});

	s.availableActions = emptyActions();

	return s;
}

// ========================================
// AI Decision Making — Persona-based Engine
// ========================================
export function makeAIDecision(state: GameState): { action: PlayerAction; amount?: number } {
	const player = state.seats[state.activeIndex];
	if (!player || player.isHero) return { action: 'check' };

	// Determine current street
	const street = state.phase as 'preflop' | 'flop' | 'turn' | 'river';
	if (street !== 'preflop' && street !== 'flop' && street !== 'turn' && street !== 'river') {
		return { action: 'check' };
	}

	// Find opener position for preflop context
	let openerPosition: string | undefined;
	if (street === 'preflop') {
		for (const seat of state.seats) {
			if (seat && seat.lastAction === 'raise' && !seat.folded) {
				openerPosition = seat.position;
				break;
			}
		}
	}

	// Count raises this street
	let numRaises = 0;
	for (const seat of state.seats) {
		if (seat && seat.lastAction === 'raise') numRaises++;
	}

	// If player has a persona, use persona-based decision
	if (player.persona) {
		return makePersonaDecision(
			player.persona,
			street,
			player.position,
			player.holeCards,
			state.board,
			state.pot,
			state.currentBet,
			player.bet,
			player.stack,
			state.bigBlind,
			numRaises,
			openerPosition,
		);
	}

	// Fallback for players without persona (legacy compatibility)
	return makeBasicAIDecision(state, player);
}

/** Legacy fallback AI decision for players without a persona */
function makeBasicAIDecision(state: GameState, player: SeatPlayer): { action: PlayerAction; amount?: number } {
	const toCall = state.currentBet - player.bet;

	let handStrength = 0.5;
	if (player.holeCards.length === 2) {
		handStrength = preflopEquity(player.holeCards[0], player.holeCards[1]);
	}
	if (state.board.length >= 3) {
		const hand = evaluateHand([...player.holeCards, ...state.board]);
		handStrength = 0.3 + (hand.rank / 9) * 0.7;
	}

	const noiseRange = gameConfig.ai.postflopNoiseRange.max - gameConfig.ai.postflopNoiseRange.min;
	const noise = gameConfig.ai.postflopNoiseRange.min + Math.random() * noiseRange;
	const effective = handStrength + noise;
	const aggression = player.vpip / 50;

	if (toCall === 0) {
		if (effective > 0.6 + (1 - aggression) * 0.2) {
			const betSize = state.bigBlind * (2 + Math.floor(Math.random() * 3));
			const raiseAmt = Math.min(betSize + player.bet, player.stack + player.bet);
			return { action: 'raise', amount: raiseAmt };
		}
		return { action: 'check' };
	}

	if (effective < gameConfig.ai.weakFoldThreshold - aggression * 0.1) {
		return { action: 'fold' };
	}

	if (effective > gameConfig.ai.strongRaiseThreshold && Math.random() > 0.5) {
		const raiseAmt = Math.min(state.currentBet * 2.5, player.stack + player.bet);
		return { action: 'raise', amount: raiseAmt };
	}

	const potOdds = toCall / (state.pot + toCall);
	if (effective > 0.3 && potOdds < effective) {
		return { action: 'call' };
	}

	return { action: 'fold' };
}
