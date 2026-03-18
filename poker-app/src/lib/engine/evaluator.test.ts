import { describe, it, expect } from 'vitest';
import { evaluateHand, compareHands, HandRank } from './evaluator';
import type { Card } from './deck';

function c(rank: string, suit: string): Card {
	return { rank: rank as Card['rank'], suit: suit as Card['suit'] };
}

describe('evaluateHand — 5-card hands', () => {
	it('detects Royal Flush', () => {
		const hand = evaluateHand([c('A','s'), c('K','s'), c('Q','s'), c('J','s'), c('T','s')]);
		expect(hand.rank).toBe(HandRank.RoyalFlush);
	});

	it('detects Straight Flush (not royal)', () => {
		const hand = evaluateHand([c('9','h'), c('8','h'), c('7','h'), c('6','h'), c('5','h')]);
		expect(hand.rank).toBe(HandRank.StraightFlush);
	});

	it('detects Four of a Kind', () => {
		const hand = evaluateHand([c('K','s'), c('K','h'), c('K','d'), c('K','c'), c('3','s')]);
		expect(hand.rank).toBe(HandRank.FourOfAKind);
	});

	it('detects Full House', () => {
		const hand = evaluateHand([c('J','s'), c('J','h'), c('J','d'), c('5','c'), c('5','s')]);
		expect(hand.rank).toBe(HandRank.FullHouse);
	});

	it('detects Flush', () => {
		const hand = evaluateHand([c('A','d'), c('T','d'), c('7','d'), c('4','d'), c('2','d')]);
		expect(hand.rank).toBe(HandRank.Flush);
	});

	it('detects Straight', () => {
		const hand = evaluateHand([c('9','s'), c('8','h'), c('7','d'), c('6','c'), c('5','s')]);
		expect(hand.rank).toBe(HandRank.Straight);
	});

	it('detects Ace-low straight (wheel)', () => {
		const hand = evaluateHand([c('A','s'), c('2','h'), c('3','d'), c('4','c'), c('5','s')]);
		expect(hand.rank).toBe(HandRank.Straight);
		// 5-high straight, should lose to 6-high straight
		const sixHigh = evaluateHand([c('6','s'), c('2','h'), c('3','d'), c('4','c'), c('5','h')]);
		expect(compareHands(sixHigh, hand)).toBeGreaterThan(0);
	});

	it('detects Three of a Kind', () => {
		const hand = evaluateHand([c('8','s'), c('8','h'), c('8','d'), c('K','c'), c('3','s')]);
		expect(hand.rank).toBe(HandRank.ThreeOfAKind);
	});

	it('detects Two Pair', () => {
		const hand = evaluateHand([c('Q','s'), c('Q','h'), c('7','d'), c('7','c'), c('2','s')]);
		expect(hand.rank).toBe(HandRank.TwoPair);
	});

	it('detects Pair', () => {
		const hand = evaluateHand([c('A','s'), c('A','h'), c('9','d'), c('5','c'), c('2','s')]);
		expect(hand.rank).toBe(HandRank.Pair);
	});

	it('detects High Card', () => {
		const hand = evaluateHand([c('A','s'), c('K','h'), c('9','d'), c('5','c'), c('2','s')]);
		expect(hand.rank).toBe(HandRank.HighCard);
	});
});

describe('evaluateHand — 7-card best-5 selection', () => {
	it('finds flush from 7 cards with mixed suits', () => {
		const hand = evaluateHand([
			c('A','h'), c('K','h'), c('9','h'), c('7','h'), c('3','h'),
			c('Q','s'), c('J','d'),
		]);
		expect(hand.rank).toBe(HandRank.Flush);
	});

	it('finds full house over flush when both possible', () => {
		const hand = evaluateHand([
			c('K','s'), c('K','h'), c('K','d'), c('5','s'), c('5','h'),
			c('A','s'), c('2','s'),
		]);
		expect(hand.rank).toBe(HandRank.FullHouse);
	});

	it('finds straight from 7 cards', () => {
		const hand = evaluateHand([
			c('T','s'), c('9','h'), c('8','d'), c('7','c'), c('6','s'),
			c('2','h'), c('2','d'),
		]);
		expect(hand.rank).toBe(HandRank.Straight);
	});
});

describe('compareHands — kicker and tiebreaker', () => {
	it('higher pair beats lower pair', () => {
		const aces = evaluateHand([c('A','s'), c('A','h'), c('9','d'), c('5','c'), c('2','s')]);
		const kings = evaluateHand([c('K','s'), c('K','h'), c('Q','d'), c('J','c'), c('T','s')]);
		expect(compareHands(aces, kings)).toBeGreaterThan(0);
	});

	it('same pair, higher kicker wins', () => {
		const aceKicker = evaluateHand([c('Q','s'), c('Q','h'), c('A','d'), c('5','c'), c('2','s')]);
		const kingKicker = evaluateHand([c('Q','d'), c('Q','c'), c('K','d'), c('5','h'), c('2','h')]);
		expect(compareHands(aceKicker, kingKicker)).toBeGreaterThan(0);
	});

	it('identical hands tie (score === 0)', () => {
		const a = evaluateHand([c('A','s'), c('K','s'), c('Q','s'), c('J','s'), c('9','s')]);
		const b = evaluateHand([c('A','h'), c('K','h'), c('Q','h'), c('J','h'), c('9','h')]);
		// Both are flushes with same values — should tie
		expect(compareHands(a, b)).toBe(0);
	});

	it('two pair tiebreaker: higher top pair wins', () => {
		const acesAndTwos = evaluateHand([c('A','s'), c('A','h'), c('2','d'), c('2','c'), c('5','s')]);
		const kingsAndQueens = evaluateHand([c('K','s'), c('K','h'), c('Q','d'), c('Q','c'), c('5','h')]);
		expect(compareHands(acesAndTwos, kingsAndQueens)).toBeGreaterThan(0);
	});

	it('full house: higher trips wins regardless of pair', () => {
		const jacks = evaluateHand([c('J','s'), c('J','h'), c('J','d'), c('2','c'), c('2','s')]);
		const tens = evaluateHand([c('T','s'), c('T','h'), c('T','d'), c('A','c'), c('A','s')]);
		expect(compareHands(jacks, tens)).toBeGreaterThan(0);
	});

	it('flush tiebreaker by highest card', () => {
		const aceFlush = evaluateHand([c('A','d'), c('T','d'), c('7','d'), c('4','d'), c('2','d')]);
		const kingFlush = evaluateHand([c('K','d'), c('T','d'), c('7','d'), c('4','d'), c('2','d')]);
		// Same suit issue — use different suits
		const kf = evaluateHand([c('K','h'), c('T','h'), c('7','h'), c('4','h'), c('2','h')]);
		expect(compareHands(aceFlush, kf)).toBeGreaterThan(0);
	});

	it('hand rank ordering is correct', () => {
		const highCard = evaluateHand([c('A','s'), c('K','h'), c('9','d'), c('5','c'), c('2','s')]);
		const pair = evaluateHand([c('A','s'), c('A','h'), c('9','d'), c('5','c'), c('2','s')]);
		const twoPair = evaluateHand([c('A','s'), c('A','h'), c('K','d'), c('K','c'), c('2','s')]);
		const trips = evaluateHand([c('A','s'), c('A','h'), c('A','d'), c('5','c'), c('2','s')]);
		const straight = evaluateHand([c('9','s'), c('8','h'), c('7','d'), c('6','c'), c('5','s')]);
		const flush = evaluateHand([c('A','d'), c('T','d'), c('7','d'), c('4','d'), c('2','d')]);
		const fullHouse = evaluateHand([c('A','s'), c('A','h'), c('A','d'), c('K','c'), c('K','s')]);
		const quads = evaluateHand([c('A','s'), c('A','h'), c('A','d'), c('A','c'), c('K','s')]);
		const straightFlush = evaluateHand([c('9','h'), c('8','h'), c('7','h'), c('6','h'), c('5','h')]);
		const royal = evaluateHand([c('A','s'), c('K','s'), c('Q','s'), c('J','s'), c('T','s')]);

		expect(compareHands(pair, highCard)).toBeGreaterThan(0);
		expect(compareHands(twoPair, pair)).toBeGreaterThan(0);
		expect(compareHands(trips, twoPair)).toBeGreaterThan(0);
		expect(compareHands(straight, trips)).toBeGreaterThan(0);
		expect(compareHands(flush, straight)).toBeGreaterThan(0);
		expect(compareHands(fullHouse, flush)).toBeGreaterThan(0);
		expect(compareHands(quads, fullHouse)).toBeGreaterThan(0);
		expect(compareHands(straightFlush, quads)).toBeGreaterThan(0);
		expect(compareHands(royal, straightFlush)).toBeGreaterThan(0);
	});
});

describe('score precision', () => {
	it('differentiates very close hands without floating-point collision', () => {
		// Two flushes with close kickers
		const flushA = evaluateHand([c('A','s'), c('K','s'), c('Q','s'), c('J','s'), c('9','s')]);
		const flushB = evaluateHand([c('A','h'), c('K','h'), c('Q','h'), c('J','h'), c('8','h')]);
		expect(compareHands(flushA, flushB)).toBeGreaterThan(0);
		// Scores should be distinct (not equal due to float rounding)
		expect(flushA.score).not.toBe(flushB.score);
	});

	it('all scores are safe integers', () => {
		// Royal flush is the highest possible score
		const royal = evaluateHand([c('A','s'), c('K','s'), c('Q','s'), c('J','s'), c('T','s')]);
		expect(Number.isSafeInteger(royal.score)).toBe(true);

		// Lowest possible: high card 7-5-4-3-2
		const lowest = evaluateHand([c('7','s'), c('5','h'), c('4','d'), c('3','c'), c('2','s')]);
		expect(Number.isSafeInteger(lowest.score)).toBe(true);
	});
});

describe('evaluateHand — additional edge cases', () => {
	it('Royal Flush beats Straight Flush (K-high)', () => {
		const royal = evaluateHand([c('A','s'), c('K','s'), c('Q','s'), c('J','s'), c('T','s')]);
		const kHighSF = evaluateHand([c('K','h'), c('Q','h'), c('J','h'), c('T','h'), c('9','h')]);
		expect(royal.rank).toBe(HandRank.RoyalFlush);
		expect(kHighSF.rank).toBe(HandRank.StraightFlush);
		expect(compareHands(royal, kHighSF)).toBeGreaterThan(0);
	});

	it('Ace-low straight flush (A-2-3-4-5 suited) is Straight Flush, not Royal', () => {
		const wheelFlush = evaluateHand([c('A','d'), c('2','d'), c('3','d'), c('4','d'), c('5','d')]);
		expect(wheelFlush.rank).toBe(HandRank.StraightFlush);
		// Should lose to a 6-high straight flush
		const sixHighSF = evaluateHand([c('6','c'), c('5','c'), c('4','c'), c('3','c'), c('2','c')]);
		expect(compareHands(sixHighSF, wheelFlush)).toBeGreaterThan(0);
	});

	it('Four of a Kind: higher quads beat lower quads', () => {
		const quadAces = evaluateHand([c('A','s'), c('A','h'), c('A','d'), c('A','c'), c('2','s')]);
		const quadKings = evaluateHand([c('K','s'), c('K','h'), c('K','d'), c('K','c'), c('A','s')]);
		expect(compareHands(quadAces, quadKings)).toBeGreaterThan(0);
	});

	it('Four of a Kind: same quads, higher kicker wins', () => {
		const quadTensAce = evaluateHand([c('T','s'), c('T','h'), c('T','d'), c('T','c'), c('A','s')]);
		const quadTensKing = evaluateHand([c('T','s'), c('T','h'), c('T','d'), c('T','c'), c('K','h')]);
		expect(compareHands(quadTensAce, quadTensKing)).toBeGreaterThan(0);
	});

	it('Full House: same trips, higher pair wins', () => {
		const aaakk = evaluateHand([c('A','s'), c('A','h'), c('A','d'), c('K','c'), c('K','s')]);
		const aaaqq = evaluateHand([c('A','c'), c('A','d'), c('A','h'), c('Q','c'), c('Q','s')]);
		expect(compareHands(aaakk, aaaqq)).toBeGreaterThan(0);
	});

	it('Two Pair: same top pair, higher bottom pair wins', () => {
		const aakkx = evaluateHand([c('A','s'), c('A','h'), c('K','d'), c('K','c'), c('2','s')]);
		const aaqqx = evaluateHand([c('A','d'), c('A','c'), c('Q','d'), c('Q','c'), c('2','h')]);
		expect(compareHands(aakkx, aaqqx)).toBeGreaterThan(0);
	});

	it('Two Pair: same two pairs, higher kicker wins', () => {
		const twoPairAce = evaluateHand([c('K','s'), c('K','h'), c('Q','d'), c('Q','c'), c('A','s')]);
		const twoPairJack = evaluateHand([c('K','d'), c('K','c'), c('Q','s'), c('Q','h'), c('J','s')]);
		expect(compareHands(twoPairAce, twoPairJack)).toBeGreaterThan(0);
	});

	it('Three of a Kind: same trips, kickers determine winner', () => {
		const tripsAK = evaluateHand([c('8','s'), c('8','h'), c('8','d'), c('A','c'), c('K','s')]);
		const tripsAQ = evaluateHand([c('8','c'), c('8','d'), c('8','h'), c('A','s'), c('Q','s')]);
		expect(compareHands(tripsAK, tripsAQ)).toBeGreaterThan(0);
	});

	it('3-way tie on board pair (identical hands)', () => {
		const board = [c('A','s'), c('A','h'), c('K','d'), c('Q','c'), c('J','s')];
		const p1 = evaluateHand([c('2','s'), c('3','s'), ...board]);
		const p2 = evaluateHand([c('2','h'), c('3','h'), ...board]);
		const p3 = evaluateHand([c('2','d'), c('3','d'), ...board]);
		expect(compareHands(p1, p2)).toBe(0);
		expect(compareHands(p2, p3)).toBe(0);
	});

	it('7-card hand picks best 5 (ignores worst 2)', () => {
		// Has pair of Aces with 5 other cards — should be Pair, not High Card
		const hand = evaluateHand([
			c('A','s'), c('A','h'), c('3','d'), c('4','c'), c('5','s'),
			c('7','h'), c('8','d'),
		]);
		expect(hand.rank).toBe(HandRank.Pair);
		expect(hand.bestCards).toHaveLength(5);
	});

	it('throws for fewer than 5 cards', () => {
		expect(() => evaluateHand([c('A','s'), c('K','s'), c('Q','s'), c('J','s')])).toThrow();
	});

	it('high card: second kicker breaks tie', () => {
		const hcAKQ = evaluateHand([c('A','s'), c('K','h'), c('Q','d'), c('5','c'), c('2','s')]);
		const hcAKJ = evaluateHand([c('A','d'), c('K','c'), c('J','d'), c('5','h'), c('2','h')]);
		expect(compareHands(hcAKQ, hcAKJ)).toBeGreaterThan(0);
	});

	it('straight: T-high beats 9-high', () => {
		const tHigh = evaluateHand([c('T','s'), c('9','h'), c('8','d'), c('7','c'), c('6','s')]);
		const nineHigh = evaluateHand([c('9','s'), c('8','h'), c('7','d'), c('6','c'), c('5','s')]);
		expect(compareHands(tHigh, nineHigh)).toBeGreaterThan(0);
	});

	it('broadway straight: A-K-Q-J-T', () => {
		const broadway = evaluateHand([c('A','s'), c('K','h'), c('Q','d'), c('J','c'), c('T','s')]);
		expect(broadway.rank).toBe(HandRank.Straight);
	});
});
