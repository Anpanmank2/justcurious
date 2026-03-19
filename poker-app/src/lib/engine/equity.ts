// ========================================
// Equity Calculator (Monte Carlo)
// Calculates win probability for each player
// ========================================

import type { Card } from './deck';
import { SUITS, RANKS, cardId } from './deck';
import { evaluateHand, compareHands } from './evaluator';

export interface EquityResult {
	/** Win probability 0-1 */
	equity: number;
	/** Win + tie probability */
	equityWithTies: number;
	/** Win count */
	wins: number;
	/** Tie count */
	ties: number;
	/** Total simulations */
	total: number;
}

/** Build remaining deck excluding known cards */
function buildRemainingDeck(exclude: Card[]): Card[] {
	const excludeSet = new Set(exclude.map(cardId));
	const remaining: Card[] = [];
	for (const suit of SUITS) {
		for (const rank of RANKS) {
			if (!excludeSet.has(`${rank}${suit}`)) {
				remaining.push({ rank, suit });
			}
		}
	}
	return remaining;
}

/** Fisher-Yates partial shuffle — only shuffles first `count` elements */
function partialShuffle(arr: Card[], count: number): void {
	for (let i = 0; i < count && i < arr.length; i++) {
		const j = i + Math.floor(Math.random() * (arr.length - i));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
}

/**
 * Monte Carlo equity calculation
 * @param holeCards Array of player hole cards (each player has 2 cards)
 * @param board Community cards (0-5)
 * @param iterations Number of Monte Carlo simulations
 */
export function calculateEquity(
	holeCards: Card[][],
	board: Card[],
	iterations: number = 5000
): EquityResult[] {
	const numPlayers = holeCards.length;
	const results: EquityResult[] = holeCards.map(() => ({
		equity: 0,
		equityWithTies: 0,
		wins: 0,
		ties: 0,
		total: iterations,
	}));

	// Collect all known cards
	const known: Card[] = [...board];
	for (const h of holeCards) known.push(...h);

	const remaining = buildRemainingDeck(known);
	const cardsNeeded = 5 - board.length;

	for (let i = 0; i < iterations; i++) {
		// Randomly complete the board
		partialShuffle(remaining, cardsNeeded);
		const simBoard = [...board, ...remaining.slice(0, cardsNeeded)];

		// Evaluate each player's hand
		const evaluated = holeCards.map((hole) => evaluateHand([...hole, ...simBoard]));

		// Find winner(s)
		let bestScore = -1;
		for (const e of evaluated) {
			if (e.score > bestScore) bestScore = e.score;
		}

		const winners = evaluated.filter((e) => e.score === bestScore);
		const isTie = winners.length > 1;

		for (let p = 0; p < numPlayers; p++) {
			if (evaluated[p].score === bestScore) {
				if (isTie) {
					results[p].ties++;
				} else {
					results[p].wins++;
				}
			}
		}
	}

	// Calculate probabilities
	for (const r of results) {
		r.equity = r.wins / r.total;
		r.equityWithTies = (r.wins + r.ties / 2) / r.total;
	}

	return results;
}

// ========================================
// Pre-flop hand strength lookup (Chen formula approximation)
// Faster than Monte Carlo for pre-flop display
// ========================================

const RANK_STRENGTH: Record<string, number> = {
	'A': 10, 'K': 8, 'Q': 7, 'J': 6, 'T': 5,
	'9': 4.5, '8': 4, '7': 3.5, '6': 3, '5': 2.5,
	'4': 2, '3': 1.5, '2': 1,
};

/**
 * Chen formula for pre-flop hand strength
 * Returns a score roughly 0-20 (higher = stronger)
 */
export function chenFormula(card1: Card, card2: Card): number {
	const r1 = RANK_STRENGTH[card1.rank];
	const r2 = RANK_STRENGTH[card2.rank];
	const high = Math.max(r1, r2);
	const low = Math.min(r1, r2);

	let score = high;

	// Pair bonus
	if (card1.rank === card2.rank) {
		score = Math.max(high * 2, 5);
		return Math.ceil(score);
	}

	// Suited bonus
	if (card1.suit === card2.suit) score += 2;

	// Gap penalty — use ordinal rank positions (not RANK_STRENGTH values)
	const RANK_ORDINAL: Record<string, number> = {
		'2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
		'9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14,
	};
	const gap = Math.abs(RANK_ORDINAL[card1.rank] - RANK_ORDINAL[card2.rank]) - 1;
	if (gap === 0) {
		// Connectors: +1
		score += 1;
	} else if (gap === 1) {
		score -= 1;
	} else if (gap === 2) {
		score -= 2;
	} else if (gap === 3) {
		score -= 4;
	} else if (gap >= 4) {
		score -= 5;
	}

	return Math.max(Math.ceil(score), 0);
}

/**
 * Approximate pre-flop equity against a random hand
 * Based on Chen formula mapped to approximate equity %
 */
export function preflopEquity(card1: Card, card2: Card): number {
	const chen = chenFormula(card1, card2);
	// Rough mapping: Chen 0 -> ~30%, Chen 20 -> ~85%
	const equity = 0.30 + (chen / 20) * 0.55;
	return Math.min(Math.max(equity, 0.15), 0.90);
}
