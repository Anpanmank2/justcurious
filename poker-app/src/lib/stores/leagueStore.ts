// ========================================
// League Store — Svelte store wrapper for CPU100人リーグ
// Bridges world/league + world/background to UI
// ========================================

import { writable, derived, get } from 'svelte/store';
import {
	createLeagueState,
	loadLeagueState,
	saveLeagueState,
	clearLeagueState,
	shuffleHeroTable,
	shouldShuffleHeroTable,
	shuffleCpuTablesIfNeeded,
	generateRanking,
	getHeroTablePersonas,
	type LeagueState,
	type LeagueRankingEntry,
	type HeroStatsForRanking,
} from '../world/league';
import { advanceLeague } from '../world/background';
import { leagueConfig } from '../../config/league';

// ========================================
// Core league state store
// ========================================

function initLeagueState(): LeagueState {
	const saved = loadLeagueState();
	return saved ?? createLeagueState();
}

export const leagueState = writable<LeagueState>(initLeagueState());

// Auto-save on every update
leagueState.subscribe((state) => {
	saveLeagueState(state);
});

// ========================================
// Ranking store (derived from league)
// ========================================

export const leagueRanking = writable<LeagueRankingEntry[]>([]);
const previousRankMap = writable<Map<string, number>>(new Map());

/**
 * Called after each hero hand to advance the CPU league and refresh ranking.
 */
export function onHeroHandComplete(heroStats: HeroStatsForRanking): void {
	try {
		leagueState.update((state) => {
			// Deep copy to ensure Svelte detects the change
			const copy: LeagueState = JSON.parse(JSON.stringify(state));

			// 1. Advance CPU league
			const advanced = advanceLeague(copy, leagueConfig.handsPerTablePerAdvance);

			// 2. Track hero table hands
			advanced.heroTableHandsPlayed++;

			// 3. Shuffle hero table if needed
			let result = shouldShuffleHeroTable(advanced) ? shuffleHeroTable(advanced) : advanced;

			// 4. Shuffle CPU tables if needed
			result = shuffleCpuTablesIfNeeded(result);

			console.log(`[League] Advanced: ${leagueConfig.cpuTableCount * leagueConfig.handsPerTablePerAdvance} CPU hands, total=${result.totalHandsPlayed}`);

			return result;
		});
	} catch (err) {
		console.error('[League] advanceLeague failed:', err);
	}

	// 5. Recompute ranking
	try {
		refreshRanking(heroStats);
	} catch (err) {
		console.error('[League] refreshRanking failed:', err);
	}
}

/**
 * Refresh ranking without advancing the league.
 * Used when we just need to recalculate (e.g., on page load).
 */
export function refreshRanking(heroStats: HeroStatsForRanking): void {
	const state = get(leagueState);
	const prevRanks = get(previousRankMap);
	const ranking = generateRanking(state, heroStats, prevRanks);

	// Save current ranks for next delta
	const newRankMap = new Map<string, number>();
	for (const entry of ranking) {
		newRankMap.set(entry.personaId, entry.rank);
	}
	previousRankMap.set(newRankMap);

	leagueRanking.set(ranking);
}

// ========================================
// Hero table persona management
// ========================================

/**
 * Get the Persona objects for the current hero table CPU opponents.
 */
export function getHeroTableCpuPersonas() {
	const state = get(leagueState);
	return getHeroTablePersonas(state);
}

/**
 * Get hero table CPU IDs.
 */
export function getHeroTableCpuIds(): string[] {
	const state = get(leagueState);
	return state.heroTableCpuIds;
}

// ========================================
// League stats (for lobby display)
// ========================================

export const leagueStats = derived(leagueState, ($state) => ({
	onlinePlayers: leagueConfig.totalCpuPlayers + 1,
	activeTables: leagueConfig.cpuTableCount + 1,
	totalHandsPlayed: $state.totalHandsPlayed,
}));

// ========================================
// Reset
// ========================================

/**
 * Reset the entire league (CPU stats go to zero).
 * Hero stats are NOT affected (stored separately).
 */
export function resetLeague(): void {
	clearLeagueState();
	const fresh = createLeagueState();
	leagueState.set(fresh);
	leagueRanking.set([]);
	previousRankMap.set(new Map());
}
