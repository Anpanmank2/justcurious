// ========================================
// Poker Hand Evaluator
// 7-card Texas Hold'em hand ranking
// ========================================

import type { Card, Rank, Suit } from './deck';

export enum HandRank {
	HighCard = 0,
	Pair = 1,
	TwoPair = 2,
	ThreeOfAKind = 3,
	Straight = 4,
	Flush = 5,
	FullHouse = 6,
	FourOfAKind = 7,
	StraightFlush = 8,
	RoyalFlush = 9,
}

export const HAND_NAMES: Record<HandRank, string> = {
	[HandRank.HighCard]: 'High Card',
	[HandRank.Pair]: 'Pair',
	[HandRank.TwoPair]: 'Two Pair',
	[HandRank.ThreeOfAKind]: 'Three of a Kind',
	[HandRank.Straight]: 'Straight',
	[HandRank.Flush]: 'Flush',
	[HandRank.FullHouse]: 'Full House',
	[HandRank.FourOfAKind]: 'Four of a Kind',
	[HandRank.StraightFlush]: 'Straight Flush',
	[HandRank.RoyalFlush]: 'Royal Flush',
};

export interface EvaluatedHand {
	rank: HandRank;
	name: string;
	/** Higher = stronger hand. Used for comparison. */
	score: number;
	/** The 5 cards that make the best hand */
	bestCards: Card[];
}

const RANK_VALUE: Record<Rank, number> = {
	'2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
	'9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14,
};

function rankVal(r: Rank): number {
	return RANK_VALUE[r];
}

/** Generate all C(n, 5) combinations */
function combinations5(cards: Card[]): Card[][] {
	const result: Card[][] = [];
	const n = cards.length;
	for (let i = 0; i < n - 4; i++)
		for (let j = i + 1; j < n - 3; j++)
			for (let k = j + 1; k < n - 2; k++)
				for (let l = k + 1; l < n - 1; l++)
					for (let m = l + 1; m < n; m++)
						result.push([cards[i], cards[j], cards[k], cards[l], cards[m]]);
	return result;
}

/** Evaluate a 5-card hand */
function evaluate5(cards: Card[]): { rank: HandRank; score: number } {
	const vals = cards.map((c) => rankVal(c.rank)).sort((a, b) => b - a);
	const suits = cards.map((c) => c.suit);

	const isFlush = suits.every((s) => s === suits[0]);

	// Check straight
	let isStraight = false;
	let straightHigh = 0;

	// Normal straight
	if (vals[0] - vals[4] === 4 && new Set(vals).size === 5) {
		isStraight = true;
		straightHigh = vals[0];
	}
	// Ace-low straight (A-2-3-4-5)
	if (vals[0] === 14 && vals[1] === 5 && vals[2] === 4 && vals[3] === 3 && vals[4] === 2) {
		isStraight = true;
		straightHigh = 5; // 5-high straight
	}

	// Count ranks
	const counts = new Map<number, number>();
	for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
	const countArr = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);

	let rank: HandRank;
	let tiebreaker: number[];

	if (isStraight && isFlush) {
		rank = straightHigh === 14 ? HandRank.RoyalFlush : HandRank.StraightFlush;
		tiebreaker = [straightHigh];
	} else if (countArr[0][1] === 4) {
		rank = HandRank.FourOfAKind;
		tiebreaker = [countArr[0][0], countArr[1][0]];
	} else if (countArr[0][1] === 3 && countArr[1][1] === 2) {
		rank = HandRank.FullHouse;
		tiebreaker = [countArr[0][0], countArr[1][0]];
	} else if (isFlush) {
		rank = HandRank.Flush;
		tiebreaker = vals;
	} else if (isStraight) {
		rank = HandRank.Straight;
		tiebreaker = [straightHigh];
	} else if (countArr[0][1] === 3) {
		rank = HandRank.ThreeOfAKind;
		tiebreaker = [countArr[0][0], ...countArr.slice(1).map((c) => c[0])];
	} else if (countArr[0][1] === 2 && countArr[1][1] === 2) {
		rank = HandRank.TwoPair;
		const pairs = [countArr[0][0], countArr[1][0]].sort((a, b) => b - a);
		tiebreaker = [...pairs, countArr[2][0]];
	} else if (countArr[0][1] === 2) {
		rank = HandRank.Pair;
		tiebreaker = [countArr[0][0], ...countArr.slice(1).map((c) => c[0])];
	} else {
		rank = HandRank.HighCard;
		tiebreaker = vals;
	}

	// Encode score as pure integer: rank * 15^5 + tiebreakers
	// Max value: 9 * 759375 + 14*50625 + 14*3375 + 14*225 + 14*15 + 14 = ~7.6M (safe in 32-bit)
	let score = rank * 759375; // 15^5 = 759375
	for (let i = 0; i < tiebreaker.length; i++) {
		score += tiebreaker[i] * (15 ** (4 - i));
	}

	return { rank, score };
}

/** Evaluate the best 5-card hand from 5-7 cards */
export function evaluateHand(cards: Card[]): EvaluatedHand {
	if (cards.length < 5) throw new Error(`Need at least 5 cards, got ${cards.length}`);

	if (cards.length === 5) {
		const result = evaluate5(cards);
		return {
			rank: result.rank,
			name: HAND_NAMES[result.rank],
			score: result.score,
			bestCards: cards,
		};
	}

	const combos = combinations5(cards);
	let best: { rank: HandRank; score: number } = { rank: HandRank.HighCard, score: -1 };
	let bestCards: Card[] = combos[0];

	for (const combo of combos) {
		const result = evaluate5(combo);
		if (result.score > best.score) {
			best = result;
			bestCards = combo;
		}
	}

	return {
		rank: best.rank,
		name: HAND_NAMES[best.rank],
		score: best.score,
		bestCards,
	};
}

/** Compare two evaluated hands. Returns >0 if a wins, <0 if b wins, 0 for tie. */
export function compareHands(a: EvaluatedHand, b: EvaluatedHand): number {
	return a.score - b.score;
}
