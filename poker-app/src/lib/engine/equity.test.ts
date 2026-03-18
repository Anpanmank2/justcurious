import { describe, it, expect } from 'vitest';
import { chenFormula, preflopEquity, calculateEquity } from './equity';
import type { Card } from './deck';

function c(rank: string, suit: string): Card {
	return { rank: rank as Card['rank'], suit: suit as Card['suit'] };
}

describe('chenFormula', () => {
	it('pocket aces score highest', () => {
		const aa = chenFormula(c('A','s'), c('A','h'));
		const kk = chenFormula(c('K','s'), c('K','h'));
		expect(aa).toBeGreaterThan(kk);
	});

	it('suited hand scores higher than offsuit', () => {
		const suited = chenFormula(c('A','s'), c('K','s'));
		const offsuit = chenFormula(c('A','s'), c('K','h'));
		expect(suited).toBeGreaterThan(offsuit);
	});

	it('connectors score higher than gapped', () => {
		const connected = chenFormula(c('J','s'), c('T','h'));
		const gapped = chenFormula(c('J','s'), c('8','h'));
		expect(connected).toBeGreaterThan(gapped);
	});

	it('returns non-negative values', () => {
		expect(chenFormula(c('2','s'), c('7','h'))).toBeGreaterThanOrEqual(0);
	});

	it('pairs return at least 5', () => {
		expect(chenFormula(c('2','s'), c('2','h'))).toBeGreaterThanOrEqual(5);
	});
});

describe('preflopEquity', () => {
	it('returns values between 0.15 and 0.90', () => {
		const eq = preflopEquity(c('7','s'), c('2','h'));
		expect(eq).toBeGreaterThanOrEqual(0.15);
		expect(eq).toBeLessThanOrEqual(0.90);

		const eq2 = preflopEquity(c('A','s'), c('A','h'));
		expect(eq2).toBeGreaterThanOrEqual(0.15);
		expect(eq2).toBeLessThanOrEqual(0.90);
	});

	it('aces have higher equity than 72o', () => {
		const aa = preflopEquity(c('A','s'), c('A','h'));
		const worst = preflopEquity(c('7','s'), c('2','h'));
		expect(aa).toBeGreaterThan(worst);
	});
});

describe('calculateEquity — Monte Carlo', () => {
	it('AA vs KK preflop: AA wins ~80% of the time', () => {
		const aa = [c('A','s'), c('A','h')];
		const kk = [c('K','s'), c('K','h')];
		const results = calculateEquity([aa, kk], [], 5000);
		// AA should win roughly 80% (allow 70-90% range for MC variance)
		expect(results[0].equity).toBeGreaterThan(0.70);
		expect(results[0].equity).toBeLessThan(0.90);
	});

	it('equities sum to approximately 1.0', () => {
		const p1 = [c('A','s'), c('K','s')];
		const p2 = [c('Q','h'), c('J','h')];
		const results = calculateEquity([p1, p2], [], 2000);
		const total = results.reduce((sum, r) => sum + r.equityWithTies, 0);
		expect(total).toBeGreaterThan(0.95);
		expect(total).toBeLessThan(1.05);
	});

	it('postflop: made flush beats pair', () => {
		const flush = [c('A','h'), c('K','h')];
		const pair = [c('Q','s'), c('Q','d')];
		const board = [c('2','h'), c('7','h'), c('9','h'), c('T','s'), c('3','d')];
		const results = calculateEquity([flush, pair], board, 1000);
		// Flush is already made — should win nearly 100%
		expect(results[0].equity).toBeGreaterThan(0.90);
	});
});
