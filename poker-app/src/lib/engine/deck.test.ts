import { describe, it, expect } from 'vitest';
import { createDeck, shuffle, Shoe, cardId, parseCard, SUITS, RANKS } from './deck';

describe('createDeck', () => {
	it('produces 52 unique cards', () => {
		const deck = createDeck();
		expect(deck).toHaveLength(52);
		const ids = new Set(deck.map(cardId));
		expect(ids.size).toBe(52);
	});

	it('contains all 4 suits and 13 ranks', () => {
		const deck = createDeck();
		const suits = new Set(deck.map((c) => c.suit));
		const ranks = new Set(deck.map((c) => c.rank));
		expect(suits.size).toBe(4);
		expect(ranks.size).toBe(13);
	});
});

describe('shuffle', () => {
	it('preserves all elements', () => {
		const deck = createDeck();
		const shuffled = shuffle(deck);
		expect(shuffled).toHaveLength(52);
		const ids = new Set(shuffled.map(cardId));
		expect(ids.size).toBe(52);
	});

	it('does not mutate the original array', () => {
		const arr = [1, 2, 3, 4, 5];
		const copy = [...arr];
		shuffle(arr);
		expect(arr).toEqual(copy);
	});
});

describe('parseCard / cardId', () => {
	it('round-trips correctly', () => {
		expect(cardId(parseCard('As'))).toBe('As');
		expect(cardId(parseCard('Th'))).toBe('Th');
		expect(cardId(parseCard('2c'))).toBe('2c');
	});
});

describe('Shoe', () => {
	it('deals unique cards', () => {
		const shoe = new Shoe();
		const dealt = shoe.deal(10);
		expect(dealt).toHaveLength(10);
		const ids = new Set(dealt.map(cardId));
		expect(ids.size).toBe(10);
	});

	it('tracks remaining count correctly', () => {
		const shoe = new Shoe();
		expect(shoe.remaining()).toBe(52);
		shoe.deal(5);
		expect(shoe.remaining()).toBe(47);
		shoe.burn();
		expect(shoe.remaining()).toBe(46);
	});

	it('throws when deck is exhausted', () => {
		const shoe = new Shoe();
		shoe.deal(52);
		expect(() => shoe.deal(1)).toThrow('Deck exhausted');
	});

	it('reset produces a fresh 52-card deck', () => {
		const shoe = new Shoe();
		shoe.deal(30);
		shoe.reset();
		expect(shoe.remaining()).toBe(52);
		const all = shoe.deal(52);
		const ids = new Set(all.map(cardId));
		expect(ids.size).toBe(52);
	});

	it('dealOne returns a single card', () => {
		const shoe = new Shoe();
		const card = shoe.dealOne();
		expect(card).toHaveProperty('rank');
		expect(card).toHaveProperty('suit');
		expect(shoe.remaining()).toBe(51);
	});

	it('burn reduces remaining but does not return a card', () => {
		const shoe = new Shoe();
		const before = shoe.remaining();
		shoe.burn();
		expect(shoe.remaining()).toBe(before - 1);
	});

	it('deal + burn accounting: total equals 52', () => {
		const shoe = new Shoe();
		shoe.burn(); // 1 burned
		shoe.deal(3); // flop
		shoe.burn(); // 1 burned
		shoe.deal(1); // turn
		shoe.burn(); // 1 burned
		shoe.deal(1); // river
		// 3 burns + 5 community = 8 cards used
		expect(shoe.remaining()).toBe(52 - 8);
	});

	it('all 52 dealt cards are unique', () => {
		const shoe = new Shoe();
		const all = shoe.deal(52);
		const ids = new Set(all.map(cardId));
		expect(ids.size).toBe(52);
	});
});
