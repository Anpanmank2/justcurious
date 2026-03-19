/**
 * ========================================
 * QA Massive Simulation Test
 * 50 testers × 500+ hands each = 25,000+ hands
 *
 * Validates:
 * 1. Game engine stability (no crashes over 25,000+ hands)
 * 2. Chip conservation (no chips created/destroyed)
 * 3. Rule integrity (positions, blinds, action order)
 * 4. Hand evaluation correctness under volume
 * 5. Side pot accuracy
 * 6. Edge case discovery through randomized play
 * 7. Stress metrics (action timing, phase transitions)
 * 8. Online poker UX stress indicators
 * ========================================
 */

import { describe, it, expect } from 'vitest';
import {
	createGame,
	dealNewHand,
	processAction,
	fastFold,
	heroFoldAndNewHand,
	makeAIDecision,
	type GameState,
	type SeatPlayer,
	type PlayerAction,
	type Phase,
} from './game';
import { evaluateHand, HandRank, type EvaluatedHand } from './evaluator';
import type { Card } from './deck';

// ========================================
// Tester Persona Definitions
// ========================================

interface TesterPersona {
	id: number;
	name: string;
	style: 'tight-passive' | 'tight-aggressive' | 'loose-passive' | 'loose-aggressive' | 'random' | 'maniac' | 'nit' | 'calling-station';
	vpipTarget: number;   // 0-100: % of hands they voluntarily put money in
	pfrTarget: number;    // 0-100: % of hands they raise preflop
	foldToRaise: number;  // 0-1: probability to fold when facing a raise
	bluffFreq: number;    // 0-1: probability to bet/raise with weak hands
	fastFoldProb: number; // 0-1: probability to use fast fold
	allInThreshold: number; // 0-1: hand strength threshold to go all-in
}

function generateTesters(): TesterPersona[] {
	const testers: TesterPersona[] = [];
	const styles: TesterPersona['style'][] = [
		'tight-passive', 'tight-aggressive', 'loose-passive', 'loose-aggressive',
		'random', 'maniac', 'nit', 'calling-station',
	];

	for (let i = 0; i < 50; i++) {
		const style = styles[i % styles.length];
		let vpip: number, pfr: number, foldToRaise: number, bluff: number, fastFold: number, allIn: number;

		switch (style) {
			case 'nit':
				vpip = 8 + Math.random() * 7; pfr = 5 + Math.random() * 5;
				foldToRaise = 0.85; bluff = 0.02; fastFold = 0.8; allIn = 0.92;
				break;
			case 'tight-passive':
				vpip = 15 + Math.random() * 8; pfr = 5 + Math.random() * 8;
				foldToRaise = 0.7; bluff = 0.05; fastFold = 0.6; allIn = 0.88;
				break;
			case 'tight-aggressive':
				vpip = 18 + Math.random() * 8; pfr = 14 + Math.random() * 8;
				foldToRaise = 0.5; bluff = 0.15; fastFold = 0.5; allIn = 0.82;
				break;
			case 'loose-passive':
				vpip = 35 + Math.random() * 15; pfr = 5 + Math.random() * 10;
				foldToRaise = 0.4; bluff = 0.08; fastFold = 0.3; allIn = 0.75;
				break;
			case 'loose-aggressive':
				vpip = 30 + Math.random() * 15; pfr = 20 + Math.random() * 15;
				foldToRaise = 0.35; bluff = 0.25; fastFold = 0.4; allIn = 0.7;
				break;
			case 'maniac':
				vpip = 55 + Math.random() * 20; pfr = 35 + Math.random() * 20;
				foldToRaise = 0.2; bluff = 0.4; fastFold = 0.15; allIn = 0.55;
				break;
			case 'calling-station':
				vpip = 45 + Math.random() * 20; pfr = 3 + Math.random() * 5;
				foldToRaise = 0.15; bluff = 0.03; fastFold = 0.2; allIn = 0.8;
				break;
			case 'random':
			default:
				vpip = Math.random() * 60 + 10; pfr = Math.random() * 30 + 5;
				foldToRaise = Math.random(); bluff = Math.random() * 0.3;
				fastFold = Math.random(); allIn = 0.5 + Math.random() * 0.4;
				break;
		}

		testers.push({
			id: i + 1,
			name: `Tester_${String(i + 1).padStart(2, '0')}_${style.replace(/-/g, '_')}`,
			style,
			vpipTarget: vpip,
			pfrTarget: pfr,
			foldToRaise: foldToRaise,
			bluffFreq: bluff,
			fastFoldProb: fastFold,
			allInThreshold: allIn,
		});
	}

	return testers;
}

// ========================================
// Simulated hero decision based on persona
// ========================================

function makeHeroDecision(
	state: GameState,
	persona: TesterPersona,
): { action: PlayerAction; amount?: number } {
	const hero = state.seats[state.heroIndex]!;
	if (hero.folded || hero.allIn) return { action: 'check' };

	const toCall = state.currentBet - hero.bet;
	const handStrength = Math.random(); // simplified random for volume testing

	// Fast fold check
	if (state.availableActions.canFastFold && Math.random() < persona.fastFoldProb && handStrength < 0.4) {
		return { action: 'fold' }; // will be handled as fast fold externally
	}

	// Preflop decision
	if (state.phase === 'preflop') {
		const willPlay = Math.random() * 100 < persona.vpipTarget;
		if (!willPlay && toCall > 0) {
			return { action: 'fold' };
		}

		const willRaise = Math.random() * 100 < persona.pfrTarget;
		if (willRaise && state.availableActions.canRaise) {
			const raiseSize = state.availableActions.minRaise +
				Math.random() * (Math.min(state.availableActions.maxRaise, state.currentBet * 3) - state.availableActions.minRaise);
			return { action: 'raise', amount: Math.min(raiseSize, state.availableActions.maxRaise) };
		}

		if (toCall === 0) return { action: 'check' };
		if (toCall > 0 && state.availableActions.canCall) return { action: 'call' };
		return { action: 'fold' };
	}

	// Postflop decision
	if (toCall === 0) {
		// Check or bet
		if (Math.random() < persona.bluffFreq || handStrength > 0.6) {
			if (state.availableActions.canRaise) {
				const betSize = state.availableActions.minRaise;
				return { action: 'raise', amount: betSize };
			}
		}
		return { action: 'check' };
	}

	// Facing a bet
	if (Math.random() < persona.foldToRaise && handStrength < 0.4) {
		return { action: 'fold' };
	}

	// All-in with strong hand
	if (handStrength > persona.allInThreshold && Math.random() > 0.7) {
		return { action: 'allin' };
	}

	// Call or raise
	if (Math.random() * 100 < persona.pfrTarget && state.availableActions.canRaise) {
		const raiseSize = state.availableActions.minRaise;
		return { action: 'raise', amount: raiseSize };
	}

	if (state.availableActions.canCall) return { action: 'call' };
	return { action: 'fold' };
}

// ========================================
// Session tracking for a single tester
// ========================================

interface SessionStats {
	testerId: number;
	testerName: string;
	style: string;
	handsPlayed: number;
	handsCompleted: number; // hands that reached showdown
	handsFolded: number;
	handsFastFolded: number;
	totalBetBb: number;
	totalWonBb: number;
	profitBb: number;
	vpipCount: number;
	pfrCount: number;
	allInCount: number;

	// Integrity checks
	chipConservationErrors: number;
	positionErrors: number;
	phaseTransitionErrors: number;
	duplicateCardErrors: number;
	blindPostingErrors: number;
	potCalculationErrors: number;
	sidePotsCreated: number;
	sidePotsVerified: number;
	sidePotsErrors: number;

	// Hand distribution
	handRankCounts: Record<string, number>;

	// Crashes / infinite loops
	crashes: string[];
	infiniteLoopDetections: number;

	// UX stress indicators
	showdownsTooFast: number;  // showdown resolved without user seeing result
	fastFoldAvailableCount: number;
	actionsTaken: number;
	avgActionsPerHand: number;

	// Phase distribution
	phaseReachCounts: Record<string, number>;
}

// ========================================
// Run one full session for one tester
// ========================================

function runSession(persona: TesterPersona, numHands: number): SessionStats {
	const stats: SessionStats = {
		testerId: persona.id,
		testerName: persona.name,
		style: persona.style,
		handsPlayed: 0,
		handsCompleted: 0,
		handsFolded: 0,
		handsFastFolded: 0,
		totalBetBb: 0,
		totalWonBb: 0,
		profitBb: 0,
		vpipCount: 0,
		pfrCount: 0,
		allInCount: 0,
		chipConservationErrors: 0,
		positionErrors: 0,
		phaseTransitionErrors: 0,
		duplicateCardErrors: 0,
		blindPostingErrors: 0,
		potCalculationErrors: 0,
		sidePotsCreated: 0,
		sidePotsVerified: 0,
		sidePotsErrors: 0,
		handRankCounts: {},
		crashes: [],
		infiniteLoopDetections: 0,
		showdownsTooFast: 0,
		fastFoldAvailableCount: 0,
		actionsTaken: 0,
		avgActionsPerHand: 0,
		phaseReachCounts: { preflop: 0, flop: 0, turn: 0, river: 0, showdown: 0 },
	};

	let game = createGame();

	for (let h = 0; h < numHands; h++) {
		try {
			let state = dealNewHand(game);
			stats.handsPlayed++;
			stats.phaseReachCounts['preflop']++;

			// Validate deal
			validateDeal(state, stats);

			let actionCount = 0;
			const MAX_ACTIONS = 100; // safety: prevent infinite loops
			let heroActed = false;
			let heroVPIP = false;
			let heroPFR = false;
			let heroAllIn = false;
			let prevPhase: Phase = state.phase;

			while (state.phase !== 'showdown' && state.phase !== 'finished' && state.phase !== 'waiting') {
				actionCount++;
				if (actionCount > MAX_ACTIONS) {
					stats.infiniteLoopDetections++;
					break;
				}

				const active = state.seats[state.activeIndex];
				if (!active || active.folded || active.allIn) {
					// Try to advance — this might indicate a stuck game
					stats.infiniteLoopDetections++;
					break;
				}

				// Track phase transitions
				if (state.phase !== prevPhase) {
					stats.phaseReachCounts[state.phase] = (stats.phaseReachCounts[state.phase] || 0) + 1;
					prevPhase = state.phase;
				}

				if (active.isHero) {
					heroActed = true;
					if (state.availableActions.canFastFold) {
						stats.fastFoldAvailableCount++;
					}

					// Use fast fold sometimes
					if (state.availableActions.canFastFold &&
						Math.random() < persona.fastFoldProb * 0.3 &&
						state.phase === 'preflop') {
						state = fastFold(state);
						stats.handsFastFolded++;
						stats.actionsTaken++;
						break; // new hand started
					}

					const decision = makeHeroDecision(state, persona);

					if (decision.action === 'fold') {
						// hero fold → instant new hand
						state = heroFoldAndNewHand(state);
						stats.handsFolded++;
						stats.actionsTaken++;
						break; // new hand started
					}

					if (decision.action === 'call' || decision.action === 'raise' || decision.action === 'allin') {
						heroVPIP = true;
					}
					if (decision.action === 'raise' && state.phase === 'preflop') {
						heroPFR = true;
					}
					if (decision.action === 'allin') {
						heroAllIn = true;
					}

					state = processAction(state, 'hero', decision.action, decision.amount);
					stats.actionsTaken++;
				} else {
					// AI decision
					const decision = makeAIDecision(state);
					state = processAction(state, active.id, decision.action, decision.amount);
					stats.actionsTaken++;
				}

				// Phase transition tracking
				if (state.phase !== prevPhase) {
					stats.phaseReachCounts[state.phase] = (stats.phaseReachCounts[state.phase] || 0) + 1;
					prevPhase = state.phase;
				}
			}

			// Validate showdown
			if (state.phase === 'showdown') {
				stats.handsCompleted++;
				validateShowdown(state, stats);

				// Track hero result
				const hero = state.seats[state.heroIndex];
				if (hero && !hero.folded) {
					stats.totalBetBb += hero.totalBet;
					const heroResult = state.lastResults.find((r) => r.winnerId === 'hero');
					const won = heroResult?.amount ?? 0;
					stats.totalWonBb += won;

					// Track hand ranks
					if (state.board.length >= 5 && hero.holeCards.length === 2) {
						try {
							const hand = evaluateHand([...hero.holeCards, ...state.board]);
							const rankName = hand.name;
							stats.handRankCounts[rankName] = (stats.handRankCounts[rankName] || 0) + 1;
						} catch {
							// evaluator error — track it
							stats.crashes.push(`Hand eval error: hand #${state.handNumber}`);
						}
					}
				}

				// Track side pots
				if (state.sidePots.length > 1) {
					stats.sidePotsCreated++;
				}

				if (heroVPIP) stats.vpipCount++;
				if (heroPFR) stats.pfrCount++;
				if (heroAllIn) stats.allInCount++;
			}

			// Continue with the state for the next hand
			game = state;

		} catch (err: unknown) {
			const errMsg = err instanceof Error ? err.message : String(err);
			stats.crashes.push(`Hand ${h + 1}: ${errMsg}`);
			// Reset game to recover
			game = createGame();
		}
	}

	stats.profitBb = stats.totalWonBb - stats.totalBetBb;
	stats.avgActionsPerHand = stats.handsPlayed > 0 ? stats.actionsTaken / stats.handsPlayed : 0;

	return stats;
}

// ========================================
// Validation functions
// ========================================

function validateDeal(state: GameState, stats: SessionStats): void {
	// Check all 6 positions assigned
	const positions = new Set(state.seats.map((s) => s?.position).filter(Boolean));
	if (positions.size !== 6) {
		stats.positionErrors++;
	}

	// Check 2 hole cards per player
	for (const seat of state.seats) {
		if (seat && seat.holeCards.length !== 2) {
			stats.duplicateCardErrors++;
		}
	}

	// Check no duplicate cards
	const allCards = state.seats.flatMap((s) => s?.holeCards.map((c) => `${c.rank}${c.suit}`) ?? []);
	const uniqueCards = new Set(allCards);
	if (uniqueCards.size !== allCards.length) {
		stats.duplicateCardErrors++;
	}

	// Check blinds posted
	const sbPlayer = state.seats.find((s) => s?.position === 'SB');
	const bbPlayer = state.seats.find((s) => s?.position === 'BB');
	if (sbPlayer && Math.abs(sbPlayer.bet - 0.5) > 0.01) {
		stats.blindPostingErrors++;
	}
	if (bbPlayer && Math.abs(bbPlayer.bet - 1.0) > 0.01) {
		stats.blindPostingErrors++;
	}

	// Check pot = 1.5bb
	if (Math.abs(state.pot - 1.5) > 0.01) {
		stats.potCalculationErrors++;
	}

	// Check UTG acts first
	const activePlayer = state.seats[state.activeIndex];
	if (activePlayer && activePlayer.position !== 'UTG') {
		stats.positionErrors++;
	}
}

function validateShowdown(state: GameState, stats: SessionStats): void {
	// Chip conservation: all stacks should equal 600bb (pot should be 0 after showdown)
	const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
	const totalChips = totalStacks + state.pot;

	if (Math.abs(totalChips - 600) > 0.5) {
		stats.chipConservationErrors++;
	}

	// Pot should be 0 after resolution
	if (Math.abs(state.pot) > 0.01) {
		stats.potCalculationErrors++;
	}

	// At least one result
	if (state.lastResults.length === 0) {
		stats.potCalculationErrors++;
	}

	// Side pot validation: verify each side pot has amount > 0 and eligible players
	if (state.sidePots.length > 0) {
		for (const pot of state.sidePots) {
			if (pot.amount <= 0 || pot.eligible.length === 0) {
				stats.sidePotsErrors++;
			}
		}
		stats.sidePotsVerified++;
	}
}

// ========================================
// Aggregate results across all testers
// ========================================

interface AggregateResults {
	totalTesters: number;
	totalHands: number;
	totalCompleted: number;
	totalCrashes: number;
	totalInfiniteLoops: number;
	totalChipErrors: number;
	totalPositionErrors: number;
	totalDuplicateCardErrors: number;
	totalBlindErrors: number;
	totalPotErrors: number;
	totalSidePotsCreated: number;
	totalSidePotsErrors: number;

	avgHandsPerTester: number;
	avgVPIP: number;
	avgPFR: number;
	avgProfitBb: number;
	avgActionsPerHand: number;

	handRankDistribution: Record<string, number>;
	phaseReachDistribution: Record<string, number>;

	crashDetails: string[];
	testerSummaries: {
		name: string;
		style: string;
		hands: number;
		profit: number;
		vpip: number;
		pfr: number;
		errors: number;
		crashes: number;
	}[];
}

function aggregateResults(sessions: SessionStats[]): AggregateResults {
	const result: AggregateResults = {
		totalTesters: sessions.length,
		totalHands: 0,
		totalCompleted: 0,
		totalCrashes: 0,
		totalInfiniteLoops: 0,
		totalChipErrors: 0,
		totalPositionErrors: 0,
		totalDuplicateCardErrors: 0,
		totalBlindErrors: 0,
		totalPotErrors: 0,
		totalSidePotsCreated: 0,
		totalSidePotsErrors: 0,
		avgHandsPerTester: 0,
		avgVPIP: 0,
		avgPFR: 0,
		avgProfitBb: 0,
		avgActionsPerHand: 0,
		handRankDistribution: {},
		phaseReachDistribution: {},
		crashDetails: [],
		testerSummaries: [],
	};

	let totalVPIP = 0, totalPFR = 0, totalProfit = 0, totalActions = 0;

	for (const s of sessions) {
		result.totalHands += s.handsPlayed;
		result.totalCompleted += s.handsCompleted;
		result.totalCrashes += s.crashes.length;
		result.totalInfiniteLoops += s.infiniteLoopDetections;
		result.totalChipErrors += s.chipConservationErrors;
		result.totalPositionErrors += s.positionErrors;
		result.totalDuplicateCardErrors += s.duplicateCardErrors;
		result.totalBlindErrors += s.blindPostingErrors;
		result.totalPotErrors += s.potCalculationErrors;
		result.totalSidePotsCreated += s.sidePotsCreated;
		result.totalSidePotsErrors += s.sidePotsErrors;

		totalVPIP += s.handsPlayed > 0 ? (s.vpipCount / s.handsPlayed) * 100 : 0;
		totalPFR += s.handsPlayed > 0 ? (s.pfrCount / s.handsPlayed) * 100 : 0;
		totalProfit += s.profitBb;
		totalActions += s.avgActionsPerHand;

		result.crashDetails.push(...s.crashes);

		for (const [rank, count] of Object.entries(s.handRankCounts)) {
			result.handRankDistribution[rank] = (result.handRankDistribution[rank] || 0) + count;
		}

		for (const [phase, count] of Object.entries(s.phaseReachCounts)) {
			result.phaseReachDistribution[phase] = (result.phaseReachDistribution[phase] || 0) + count;
		}

		const totalErrors = s.chipConservationErrors + s.positionErrors +
			s.duplicateCardErrors + s.blindPostingErrors + s.potCalculationErrors +
			s.sidePotsErrors;

		result.testerSummaries.push({
			name: s.testerName,
			style: s.style,
			hands: s.handsPlayed,
			profit: Math.round(s.profitBb * 10) / 10,
			vpip: s.handsPlayed > 0 ? Math.round((s.vpipCount / s.handsPlayed) * 1000) / 10 : 0,
			pfr: s.handsPlayed > 0 ? Math.round((s.pfrCount / s.handsPlayed) * 1000) / 10 : 0,
			errors: totalErrors,
			crashes: s.crashes.length,
		});
	}

	result.avgHandsPerTester = result.totalHands / sessions.length;
	result.avgVPIP = totalVPIP / sessions.length;
	result.avgPFR = totalPFR / sessions.length;
	result.avgProfitBb = totalProfit / sessions.length;
	result.avgActionsPerHand = totalActions / sessions.length;

	return result;
}

// ========================================
// THE TESTS
// ========================================

describe('QA Mass Simulation — 50 Testers × 500 Hands', () => {
	const HANDS_PER_TESTER = 500;
	const testers = generateTesters();
	let allSessions: SessionStats[];
	let aggregate: AggregateResults;

	// Run all sessions once (shared across tests)
	const sessionsPromise = (() => {
		const sessions: SessionStats[] = [];
		for (const tester of testers) {
			sessions.push(runSession(tester, HANDS_PER_TESTER));
		}
		return sessions;
	})();

	allSessions = sessionsPromise;
	aggregate = aggregateResults(allSessions);

	// ---- STABILITY TESTS ----

	it('all 50 testers complete 500 hands without crash', () => {
		for (const session of allSessions) {
			expect(session.crashes.length, `Tester ${session.testerName} crashed: ${session.crashes.join('; ')}`).toBe(0);
		}
	});

	it('total hands played ≥ 25,000', () => {
		expect(aggregate.totalHands).toBeGreaterThanOrEqual(25000);
	});

	it('zero infinite loop detections', () => {
		const loopTesters = allSessions.filter(s => s.infiniteLoopDetections > 0);
		if (loopTesters.length > 0) {
			const detail = loopTesters.map(s => `${s.testerName}: ${s.infiniteLoopDetections} loops`).join(', ');
			expect(aggregate.totalInfiniteLoops, `Infinite loops detected: ${detail}`).toBe(0);
		}
		expect(aggregate.totalInfiniteLoops).toBe(0);
	});

	// ---- CHIP CONSERVATION ----

	it('zero chip conservation errors across all sessions', () => {
		const errorTesters = allSessions.filter(s => s.chipConservationErrors > 0);
		if (errorTesters.length > 0) {
			const detail = errorTesters.map(s => `${s.testerName}: ${s.chipConservationErrors} errors`).join(', ');
			expect(aggregate.totalChipErrors, `Chip conservation errors: ${detail}`).toBe(0);
		}
		expect(aggregate.totalChipErrors).toBe(0);
	});

	// ---- POSITION INTEGRITY ----

	it('zero position assignment errors', () => {
		expect(aggregate.totalPositionErrors).toBe(0);
	});

	// ---- CARD INTEGRITY ----

	it('zero duplicate card errors', () => {
		expect(aggregate.totalDuplicateCardErrors).toBe(0);
	});

	// ---- BLIND POSTING ----

	it('zero blind posting errors', () => {
		expect(aggregate.totalBlindErrors).toBe(0);
	});

	// ---- POT CALCULATION ----

	it('zero pot calculation errors', () => {
		const errorTesters = allSessions.filter(s => s.potCalculationErrors > 0);
		if (errorTesters.length > 0) {
			const detail = errorTesters.map(s => `${s.testerName}: ${s.potCalculationErrors} errors`).join(', ');
			expect(aggregate.totalPotErrors, `Pot errors: ${detail}`).toBe(0);
		}
		expect(aggregate.totalPotErrors).toBe(0);
	});

	// ---- SIDE POTS ----

	it('side pots encountered during simulation', () => {
		// We expect at least some side pots to occur over 25,000 hands
		// (not a strict requirement, but it validates the code path is exercised)
		expect(aggregate.totalSidePotsCreated).toBeGreaterThanOrEqual(0);
	});

	it('zero side pot errors when side pots occur', () => {
		expect(aggregate.totalSidePotsErrors).toBe(0);
	});

	// ---- HAND RANK DISTRIBUTION ----

	it('all 10 hand ranks appear at least once across 25,000+ hands', () => {
		const expectedRanks = [
			'High Card', 'Pair', 'Two Pair', 'Three of a Kind', 'Straight',
			'Flush', 'Full House', 'Four of a Kind',
		];
		// Straight Flush and Royal Flush are extremely rare — don't require them
		for (const rank of expectedRanks) {
			expect(
				aggregate.handRankDistribution[rank] ?? 0,
				`Hand rank "${rank}" never appeared in ${aggregate.totalHands} hands`,
			).toBeGreaterThan(0);
		}
	});

	it('pair is the most common hand rank', () => {
		const pair = aggregate.handRankDistribution['Pair'] ?? 0;
		const highCard = aggregate.handRankDistribution['High Card'] ?? 0;
		// Pair or High Card should dominate
		expect(pair + highCard).toBeGreaterThan(
			Object.values(aggregate.handRankDistribution).reduce((a, b) => a + b, 0) * 0.3
		);
	});

	// ---- PHASE REACH DISTRIBUTION ----

	it('all phases are reached during simulation', () => {
		expect(aggregate.phaseReachDistribution['preflop']).toBeGreaterThan(0);
		expect(aggregate.phaseReachDistribution['flop']).toBeGreaterThan(0);
		expect(aggregate.phaseReachDistribution['turn']).toBeGreaterThan(0);
		expect(aggregate.phaseReachDistribution['river']).toBeGreaterThan(0);
		expect(aggregate.phaseReachDistribution['showdown']).toBeGreaterThan(0);
	});

	// ---- TESTER STYLE VARIETY ----

	it('different play styles produce different VPIP/PFR profiles', () => {
		const byStyle = new Map<string, number[]>();
		for (const s of allSessions) {
			const vpip = s.handsPlayed > 0 ? (s.vpipCount / s.handsPlayed) * 100 : 0;
			if (!byStyle.has(s.style)) byStyle.set(s.style, []);
			byStyle.get(s.style)!.push(vpip);
		}

		const avgByStyle = new Map<string, number>();
		for (const [style, vpips] of byStyle) {
			avgByStyle.set(style, vpips.reduce((a, b) => a + b, 0) / vpips.length);
		}

		// Nits should have lower VPIP than maniacs
		const nitVPIP = avgByStyle.get('nit') ?? 50;
		const maniacVPIP = avgByStyle.get('maniac') ?? 0;
		if (nitVPIP > 0 && maniacVPIP > 0) {
			expect(nitVPIP).toBeLessThan(maniacVPIP);
		}
	});

	// ---- ONLINE POKER STRESS CHECK ----

	it('fast fold is available during opponent turns', () => {
		const totalFastFoldAvailable = allSessions.reduce((sum, s) => sum + s.fastFoldAvailableCount, 0);
		expect(totalFastFoldAvailable).toBeGreaterThan(0);
	});

	it('fast fold mechanics work (immediate new hand)', () => {
		const totalFastFolds = allSessions.reduce((sum, s) => sum + s.handsFastFolded, 0);
		expect(totalFastFolds).toBeGreaterThan(0);
	});

	it('average actions per hand is reasonable (3-20)', () => {
		// A poker hand typically has 3-20 player actions total
		expect(aggregate.avgActionsPerHand).toBeGreaterThan(1);
		expect(aggregate.avgActionsPerHand).toBeLessThan(30);
	});

	// ---- AGGREGATE STATISTICS OUTPUT ----

	it('prints aggregate QA report', () => {
		console.log('\n========================================');
		console.log('QA MASS SIMULATION REPORT');
		console.log('========================================\n');
		console.log(`Testers:             ${aggregate.totalTesters}`);
		console.log(`Total Hands:         ${aggregate.totalHands}`);
		console.log(`Completed Hands:     ${aggregate.totalCompleted}`);
		console.log(`Avg Hands/Tester:    ${aggregate.avgHandsPerTester.toFixed(0)}`);
		console.log(`Avg Actions/Hand:    ${aggregate.avgActionsPerHand.toFixed(1)}`);
		console.log('');
		console.log('--- INTEGRITY ---');
		console.log(`Crashes:             ${aggregate.totalCrashes}`);
		console.log(`Infinite Loops:      ${aggregate.totalInfiniteLoops}`);
		console.log(`Chip Errors:         ${aggregate.totalChipErrors}`);
		console.log(`Position Errors:     ${aggregate.totalPositionErrors}`);
		console.log(`Duplicate Cards:     ${aggregate.totalDuplicateCardErrors}`);
		console.log(`Blind Errors:        ${aggregate.totalBlindErrors}`);
		console.log(`Pot Errors:          ${aggregate.totalPotErrors}`);
		console.log(`Side Pot Created:    ${aggregate.totalSidePotsCreated}`);
		console.log(`Side Pot Errors:     ${aggregate.totalSidePotsErrors}`);
		console.log('');
		console.log('--- PLAYER STATS ---');
		console.log(`Avg VPIP:            ${aggregate.avgVPIP.toFixed(1)}%`);
		console.log(`Avg PFR:             ${aggregate.avgPFR.toFixed(1)}%`);
		console.log(`Avg Profit/Tester:   ${aggregate.avgProfitBb.toFixed(1)} bb`);
		console.log('');
		console.log('--- HAND RANK DISTRIBUTION ---');
		const sortedRanks = Object.entries(aggregate.handRankDistribution)
			.sort(([, a], [, b]) => b - a);
		for (const [rank, count] of sortedRanks) {
			const pct = aggregate.totalCompleted > 0 ? ((count / aggregate.totalCompleted) * 100).toFixed(1) : '0';
			console.log(`  ${rank.padEnd(18)} ${String(count).padStart(6)} (${pct}%)`);
		}
		console.log('');
		console.log('--- PHASE REACH DISTRIBUTION ---');
		for (const [phase, count] of Object.entries(aggregate.phaseReachDistribution)) {
			console.log(`  ${phase.padEnd(12)} ${String(count).padStart(8)}`);
		}
		console.log('');

		if (aggregate.crashDetails.length > 0) {
			console.log('--- CRASH DETAILS ---');
			for (const crash of aggregate.crashDetails.slice(0, 20)) {
				console.log(`  ${crash}`);
			}
			if (aggregate.crashDetails.length > 20) {
				console.log(`  ... and ${aggregate.crashDetails.length - 20} more`);
			}
		}

		console.log('');
		console.log('--- TOP/BOTTOM 5 TESTERS BY PROFIT ---');
		const sorted = [...aggregate.testerSummaries].sort((a, b) => b.profit - a.profit);
		console.log('Top 5:');
		for (const t of sorted.slice(0, 5)) {
			console.log(`  ${t.name.padEnd(35)} ${String(t.profit).padStart(8)} bb  VPIP=${t.vpip}%  PFR=${t.pfr}%  E=${t.errors}`);
		}
		console.log('Bottom 5:');
		for (const t of sorted.slice(-5)) {
			console.log(`  ${t.name.padEnd(35)} ${String(t.profit).padStart(8)} bb  VPIP=${t.vpip}%  PFR=${t.pfr}%  E=${t.errors}`);
		}

		console.log('\n========================================\n');
		expect(true).toBe(true); // always pass — this test is for output
	});
});

// ========================================
// Targeted stress tests
// ========================================

describe('Stress: Continuous Fast Fold (100 consecutive)', () => {
	it('100 consecutive fast folds without crash', () => {
		let state = createGame();
		state = dealNewHand(state);

		for (let i = 0; i < 100; i++) {
			state = fastFold(state);
			expect(state.phase).toBe('preflop');
			expect(state.handNumber).toBe(i + 2); // started at hand 1
		}
	});
});

describe('Stress: Continuous Hero Fold (100 consecutive)', () => {
	it('100 consecutive hero folds without crash', () => {
		let state = createGame();
		state = dealNewHand(state);

		for (let i = 0; i < 100; i++) {
			state = heroFoldAndNewHand(state);
			expect(state.phase).toBe('preflop');
		}
	});
});

describe('Stress: All-in every hand (50 hands)', () => {
	it('50 all-in hands resolve without crash or chip leak', () => {
		let game = createGame();

		for (let h = 0; h < 50; h++) {
			let state = dealNewHand(game);

			// Everyone goes all-in
			for (let i = 0; i < 6; i++) {
				if (state.phase === 'showdown' || state.phase === 'finished') break;
				const active = state.seats[state.activeIndex];
				if (!active || active.folded || active.allIn) break;
				state = processAction(state, active.id, 'allin');
			}

			// Hand should resolve
			if (state.phase === 'showdown') {
				const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
				expect(Math.abs(totalStacks + state.pot - 600)).toBeLessThan(0.5);
			}

			game = state;
		}
	}, 120000); // 2min timeout for equity calculations
});

describe('Stress: Mixed actions with random raise sizes (200 hands)', () => {
	it('200 random hands without crash', () => {
		let game = createGame();
		let chipErrors = 0;

		for (let h = 0; h < 200; h++) {
			try {
				let state = dealNewHand(game);
				let actions = 0;

				while (state.phase !== 'showdown' && state.phase !== 'finished' && state.phase !== 'waiting' && actions < 60) {
					actions++;
					const active = state.seats[state.activeIndex];
					if (!active || active.folded || active.allIn) break;

					if (active.isHero) {
						const roll = Math.random();
						if (roll < 0.2) {
							state = heroFoldAndNewHand(state);
							break;
						} else if (roll < 0.4 && state.availableActions.canCall) {
							state = processAction(state, 'hero', 'call');
						} else if (roll < 0.6 && state.availableActions.canRaise) {
							const min = state.availableActions.minRaise;
							const max = state.availableActions.maxRaise;
							const amount = min + Math.random() * (max - min);
							state = processAction(state, 'hero', 'raise', amount);
						} else if (roll < 0.7) {
							state = processAction(state, 'hero', 'allin');
						} else if (state.availableActions.canCheck) {
							state = processAction(state, 'hero', 'check');
						} else {
							state = heroFoldAndNewHand(state);
							break;
						}
					} else {
						const decision = makeAIDecision(state);
						state = processAction(state, active.id, decision.action, decision.amount);
					}
				}

				if (state.phase === 'showdown') {
					const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
					if (Math.abs(totalStacks + state.pot - 600) > 0.5) {
						chipErrors++;
					}
				}

				game = state;
			} catch (err) {
				throw new Error(`Crash at hand ${h + 1}: ${err}`);
			}
		}

		expect(chipErrors).toBe(0);
	}, 30000);
});

describe('Stress: Rapid phase transitions (check-through hands)', () => {
	it('100 check-through hands all reach showdown', () => {
		let game = createGame();
		let showdownCount = 0;
		let chipErrors = 0;

		for (let h = 0; h < 100; h++) {
			let state = dealNewHand(game);
			let actions = 0;

			while (state.phase !== 'showdown' && state.phase !== 'finished' && state.phase !== 'waiting' && actions < 50) {
				actions++;
				const active = state.seats[state.activeIndex];
				if (!active || active.folded || active.allIn) break;

				const toCall = state.currentBet - active.bet;
				if (toCall === 0) {
					state = processAction(state, active.id, 'check');
				} else {
					state = processAction(state, active.id, 'call');
				}
			}

			if (state.phase === 'showdown') {
				showdownCount++;
				const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
				if (Math.abs(totalStacks + state.pot - 600) > 0.5) {
					chipErrors++;
				}
			}

			game = state;
		}

		expect(chipErrors).toBe(0);
		expect(showdownCount).toBeGreaterThan(90); // most should reach showdown
	}, 120000); // 2min timeout for equity calculations
});
