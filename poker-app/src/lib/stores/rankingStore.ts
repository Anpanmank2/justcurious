// ========================================
// Ranking Store — live ranking from session + AI cumulative data
// Replaces mock-based ranking in game.ts
// ========================================

import { writable, derived } from 'svelte/store';
import type { GameState } from '$lib/engine/game';
import type { PlayerRankingEntry, AiCumulativeStats, RankingTab, RankingSortKey } from '../../types/ranking';
import { gameConfig } from '../../config/game';

// ========================================
// AI Cumulative Stats — localStorage persistence
// ========================================
const AI_STATS_KEY = 'tenfour_ai_stats';

function loadAiStats(): Map<string, AiCumulativeStats> {
	if (typeof window === 'undefined') return new Map();
	try {
		const raw = localStorage.getItem(AI_STATS_KEY);
		if (!raw) return new Map();
		const arr: AiCumulativeStats[] = JSON.parse(raw);
		const map = new Map<string, AiCumulativeStats>();
		for (const s of arr) {
			map.set(s.playerId, s);
		}
		return map;
	} catch { /* ignore corrupted data */ }
	return new Map();
}

function saveAiStats(stats: Map<string, AiCumulativeStats>): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(AI_STATS_KEY, JSON.stringify([...stats.values()]));
	} catch { /* storage full or unavailable */ }
}

export const aiCumulativeStats = writable<Map<string, AiCumulativeStats>>(loadAiStats());
aiCumulativeStats.subscribe(saveAiStats);

export function clearAiStats(): void {
	aiCumulativeStats.set(new Map());
}

// ========================================
// Record AI results after each hand
// ========================================

export function recordAiHandResults(state: GameState): void {
	aiCumulativeStats.update((statsMap) => {
		const updated = new Map(statsMap);

		for (const seat of state.seats) {
			if (!seat || seat.isHero) continue;

			const existing = updated.get(seat.id) ?? {
				playerId: seat.id,
				displayName: seat.name,
				totalHands: 0,
				totalProfitBB: 0,
				vpipCount: 0,
				pfrCount: 0,
				showdownReached: 0,
				showdownWon: 0,
				betRaiseCount: 0,
				callCount: 0,
			};

			// Calculate this hand's profit for the AI
			const aiResult = state.lastResults.find((r) => r.winnerId === seat.id);
			const amountWon = aiResult?.amount ?? 0;
			const handProfit = amountWon - seat.totalBet;

			// Detect VPIP and PFR from events
			const aiEvents = state.events.filter((e) => e.playerId === seat.id);
			const wasVpip = aiEvents.some(
				(e) => e.type === 'action' && (e.action === 'call' || e.action === 'raise' || e.action === 'allin'),
			);
			const wasPfr = aiEvents.some(
				(e) => e.type === 'action' && (e.action === 'raise' || e.action === 'allin'),
			);

			// Detect bet/raise and call counts
			let betRaiseCount = 0;
			let callCount = 0;
			for (const e of aiEvents) {
				if (e.type === 'action') {
					if (e.action === 'raise' || e.action === 'allin') betRaiseCount++;
					if (e.action === 'call') callCount++;
				}
			}

			// Showdown detection: if phase is showdown and AI hasn't folded
			const reachedShowdown = state.phase === 'showdown' && !seat.folded ? 1 : 0;
			const wonShowdown = reachedShowdown && amountWon > 0 ? 1 : 0;

			updated.set(seat.id, {
				playerId: seat.id,
				displayName: seat.name,
				totalHands: existing.totalHands + 1,
				totalProfitBB: existing.totalProfitBB + handProfit,
				vpipCount: existing.vpipCount + (wasVpip ? 1 : 0),
				pfrCount: existing.pfrCount + (wasPfr ? 1 : 0),
				showdownReached: existing.showdownReached + reachedShowdown,
				showdownWon: existing.showdownWon + wonShowdown,
				betRaiseCount: existing.betRaiseCount + betRaiseCount,
				callCount: existing.callCount + callCount,
			});
		}

		return updated;
	});
}

// ========================================
// Ranking Store — computed from session + AI data
// ========================================

export const rankingEntries = writable<PlayerRankingEntry[]>([]);
export const previousRanks = writable<Map<string, number>>(new Map());

// ========================================
// Ranking Computation
// ========================================

interface HeroStats {
	totalHands: number;
	totalProfitBB: number;
	vpip: number;
	pfr: number;
}

export function computeRanking(heroStats: HeroStats, aiStats: Map<string, AiCumulativeStats>): void {
	// Save previous ranks for change calculation
	let prevRanks = new Map<string, number>();
	rankingEntries.subscribe((entries) => {
		for (const e of entries) {
			prevRanks.set(e.playerId, e.rankPosition);
		}
	})();
	previousRanks.set(prevRanks);

	const now = new Date().toISOString();
	const entries: PlayerRankingEntry[] = [];

	// Hero entry
	const heroBbPer100 = heroStats.totalHands > 0
		? Math.round((heroStats.totalProfitBB / heroStats.totalHands) * 100 * 10) / 10
		: 0;

	entries.push({
		playerId: 'hero',
		displayName: 'You',
		isHero: true,
		totalHands: heroStats.totalHands,
		totalProfitBB: Math.round(heroStats.totalProfitBB * 10) / 10,
		bbPer100: heroBbPer100,
		vpip: heroStats.vpip,
		pfr: heroStats.pfr,
		aggressionFactor: 0,
		wtsd: 0,
		wsd: 0,
		lastPlayedAt: now,
		rankPosition: 0,
		rankChange: 0,
	});

	// AI entries
	for (const [, ai] of aiStats) {
		const bbPer100 = ai.totalHands > 0
			? Math.round((ai.totalProfitBB / ai.totalHands) * 100 * 10) / 10
			: 0;
		const vpip = ai.totalHands > 0
			? Math.round((ai.vpipCount / ai.totalHands) * 100 * 10) / 10
			: 0;
		const pfr = ai.totalHands > 0
			? Math.round((ai.pfrCount / ai.totalHands) * 100 * 10) / 10
			: 0;
		const aggressionFactor = ai.callCount > 0
			? Math.round((ai.betRaiseCount / ai.callCount) * 10) / 10
			: 0;
		const wtsd = ai.totalHands > 0
			? Math.round((ai.showdownReached / ai.totalHands) * 100 * 10) / 10
			: 0;
		const wsd = ai.showdownReached > 0
			? Math.round((ai.showdownWon / ai.showdownReached) * 100 * 10) / 10
			: 0;

		entries.push({
			playerId: ai.playerId,
			displayName: ai.displayName,
			isHero: false,
			totalHands: ai.totalHands,
			totalProfitBB: Math.round(ai.totalProfitBB * 10) / 10,
			bbPer100,
			vpip,
			pfr,
			aggressionFactor,
			wtsd,
			wsd,
			lastPlayedAt: now,
			rankPosition: 0,
			rankChange: 0,
		});
	}

	// Sort by bb/100 descending
	entries.sort((a, b) => b.bbPer100 - a.bbPer100);

	// Assign positions and calculate change
	for (let i = 0; i < entries.length; i++) {
		const prevRank = prevRanks.get(entries[i].playerId);
		const change = prevRank !== undefined ? prevRank - (i + 1) : 0;
		(entries[i] as { rankPosition: number }).rankPosition = i + 1;
		(entries[i] as { rankChange: number }).rankChange = change;
	}

	rankingEntries.set(entries);
}

// ========================================
// Sorted / filtered derived stores
// ========================================

export const activeTab = writable<RankingTab>('all');
export const activeSortKey = writable<RankingSortKey>('bbPer100');
export const activeSortAsc = writable(false);

export const sortedRankingEntries = derived(
	[rankingEntries, activeSortKey, activeSortAsc],
	([$entries, $sortKey, $asc]) => {
		const sorted = [...$entries];
		sorted.sort((a, b) => {
			const av = a[$sortKey];
			const bv = b[$sortKey];
			return $asc ? av - bv : bv - av;
		});
		// Re-assign positions based on bb/100 (rank is always by bb/100)
		return sorted;
	},
);
