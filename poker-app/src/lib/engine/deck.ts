// ========================================
// Deck & Card Management
// ========================================

export const SUITS = ['s', 'h', 'd', 'c'] as const; // spade, heart, diamond, club
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const;

export type Suit = (typeof SUITS)[number];
export type Rank = (typeof RANKS)[number];

export interface Card {
	rank: Rank;
	suit: Suit;
}

export function cardId(card: Card): string {
	return `${card.rank}${card.suit}`;
}

export function parseCard(id: string): Card {
	return { rank: id[0] as Rank, suit: id[1] as Suit };
}

/** Full 52-card deck */
export function createDeck(): Card[] {
	const deck: Card[] = [];
	for (const suit of SUITS) {
		for (const rank of RANKS) {
			deck.push({ rank, suit });
		}
	}
	return deck;
}

/** Fisher-Yates shuffle */
export function shuffle<T>(arr: T[]): T[] {
	const a = [...arr];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

/** Mutable deck that tracks dealt cards */
export class Shoe {
	private cards: Card[];
	private idx: number;

	constructor() {
		this.cards = shuffle(createDeck());
		this.idx = 0;
	}

	deal(count: number = 1): Card[] {
		const dealt: Card[] = [];
		for (let i = 0; i < count; i++) {
			if (this.idx >= this.cards.length) throw new Error('Deck exhausted');
			dealt.push(this.cards[this.idx++]);
		}
		return dealt;
	}

	dealOne(): Card {
		return this.deal(1)[0];
	}

	/** Burn a card (discard without showing) */
	burn(): void {
		this.idx++;
	}

	reset(): void {
		this.cards = shuffle(createDeck());
		this.idx = 0;
	}

	remaining(): number {
		return this.cards.length - this.idx;
	}
}
