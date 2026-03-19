// ========================================
// League State Management
// CPU100人リーグの状態定義と初期化
// ========================================

import type { Persona } from '../../types/persona';
import { getAllPersonas } from '../engine/personas';
import { leagueConfig } from '../../config/league';

// ========================================
// Types
// ========================================

export interface CPUPlayerStats {
	personaId: string;
	displayName: string;
	tier: string;
	clusterCode: string;
	handsPlayed: number;
	totalProfitBB: number;
	vpipCount: number;
	pfrCount: number;
}

export interface LeagueTable {
	tableId: string;
	playerIds: string[];       // 6 persona IDs per table
	handsPlayed: number;
}

export interface LeagueState {
	tables: LeagueTable[];                      // 16 CPU-only tables
	playerStats: Record<string, CPUPlayerStats>; // 100 CPU players' stats (keyed by persona ID)
	totalHandsPlayed: number;
	lastUpdatedAt: number;
	heroTableCpuIds: string[];                  // 5 CPUs currently at hero's table
	heroTableHandsPlayed: number;               // for shuffle tracking
}

// ========================================
// Initialization
// ========================================

/** Create a fresh league state with all 100 personas */
export function createLeagueState(): LeagueState {
	const allPersonas = getAllPersonas();

	// Initialize all player stats to zero
	const playerStats: Record<string, CPUPlayerStats> = {};
	for (const p of allPersonas) {
		playerStats[p.id] = {
			personaId: p.id,
			displayName: p.display_name,
			tier: p.tier,
			clusterCode: p.cluster_code,
			handsPlayed: 0,
			totalProfitBB: 0,
			vpipCount: 0,
			pfrCount: 0,
		};
	}

	// Shuffle all 100 personas
	const shuffled = shuffleArray([...allPersonas]);

	// First 5 go to hero table
	const heroTableCpuIds = shuffled.slice(0, leagueConfig.heroTableCpuCount).map(p => p.id);

	// Remaining 95 → 16 tables of 6 (96 seats, but we have 95 → last table has 5)
	const remaining = shuffled.slice(leagueConfig.heroTableCpuCount);
	const tables: LeagueTable[] = [];
	for (let i = 0; i < leagueConfig.cpuTableCount; i++) {
		const start = i * leagueConfig.playersPerTable;
		const end = start + leagueConfig.playersPerTable;
		const tablePlayers = remaining.slice(start, end).map(p => p.id);
		// If not enough players for a full table, pad with random from remaining pool
		while (tablePlayers.length < leagueConfig.playersPerTable) {
			const donor = remaining[Math.floor(Math.random() * remaining.length)];
			if (!tablePlayers.includes(donor.id)) {
				tablePlayers.push(donor.id);
			}
		}
		tables.push({
			tableId: `cpu_table_${i + 1}`,
			playerIds: tablePlayers,
			handsPlayed: 0,
		});
	}

	return {
		tables,
		playerStats,
		totalHandsPlayed: 0,
		lastUpdatedAt: Date.now(),
		heroTableCpuIds,
		heroTableHandsPlayed: 0,
	};
}

// ========================================
// Hero table management
// ========================================

/** Select 5 new CPU opponents for the hero table from the full pool */
export function shuffleHeroTable(state: LeagueState): LeagueState {
	const allIds = Object.keys(state.playerStats);
	const shuffled = shuffleArray(allIds);
	const newCpuIds = shuffled.slice(0, leagueConfig.heroTableCpuCount);

	return {
		...state,
		heroTableCpuIds: newCpuIds,
		heroTableHandsPlayed: 0,
	};
}

/** Check if hero table needs reshuffling */
export function shouldShuffleHeroTable(state: LeagueState): boolean {
	return state.heroTableHandsPlayed > 0 &&
		state.heroTableHandsPlayed % leagueConfig.shuffleEveryNHands === 0;
}

/** Get Persona objects for current hero table CPUs */
export function getHeroTablePersonas(state: LeagueState): Persona[] {
	const allPersonas = getAllPersonas();
	return state.heroTableCpuIds
		.map(id => allPersonas.find(p => p.id === id))
		.filter((p): p is Persona => p !== undefined);
}

// ========================================
// CPU table shuffling
// ========================================

/** Re-seat CPU tables that have hit the shuffle threshold */
export function shuffleCpuTablesIfNeeded(state: LeagueState): LeagueState {
	let needsShuffle = false;
	for (const table of state.tables) {
		if (table.handsPlayed > 0 && table.handsPlayed % leagueConfig.shuffleEveryNHands === 0) {
			needsShuffle = true;
			break;
		}
	}

	if (!needsShuffle) return state;

	// Collect all CPU IDs not at hero table
	const heroSet = new Set(state.heroTableCpuIds);
	const cpuPoolIds = Object.keys(state.playerStats).filter(id => !heroSet.has(id));
	const shuffled = shuffleArray(cpuPoolIds);

	const newTables: LeagueTable[] = [];
	for (let i = 0; i < leagueConfig.cpuTableCount; i++) {
		const start = i * leagueConfig.playersPerTable;
		const end = start + leagueConfig.playersPerTable;
		const tablePlayers = shuffled.slice(start, end);
		// If not enough players, pad with wraparound
		while (tablePlayers.length < leagueConfig.playersPerTable) {
			tablePlayers.push(shuffled[tablePlayers.length % shuffled.length]);
		}
		newTables.push({
			tableId: `cpu_table_${i + 1}`,
			playerIds: tablePlayers,
			handsPlayed: 0,
		});
	}

	return { ...state, tables: newTables };
}

// ========================================
// Ranking generation
// ========================================

export interface LeagueRankingEntry {
	personaId: string;
	displayName: string;
	isHero: boolean;
	tier: string;
	clusterCode: string;
	handsPlayed: number;
	totalProfitBB: number;
	bbPer100: number;
	vpip: number;
	pfr: number;
	rank: number;
	rankChange: number;
}

export interface HeroStatsForRanking {
	totalHands: number;
	totalProfitBB: number;
	vpip: number;
	pfr: number;
}

/** Generate combined ranking of hero + all 100 CPU players */
export function generateRanking(
	state: LeagueState,
	heroStats: HeroStatsForRanking,
	previousRanks?: Map<string, number>,
): LeagueRankingEntry[] {
	const entries: LeagueRankingEntry[] = [];

	// Hero entry
	const heroBbPer100 = heroStats.totalHands > 0
		? Math.round((heroStats.totalProfitBB / heroStats.totalHands) * 100 * 10) / 10
		: 0;

	entries.push({
		personaId: 'hero',
		displayName: 'You',
		isHero: true,
		tier: '',
		clusterCode: '',
		handsPlayed: heroStats.totalHands,
		totalProfitBB: Math.round(heroStats.totalProfitBB * 10) / 10,
		bbPer100: heroBbPer100,
		vpip: heroStats.vpip,
		pfr: heroStats.pfr,
		rank: 0,
		rankChange: 0,
	});

	// CPU entries
	for (const stats of Object.values(state.playerStats)) {
		const bbPer100 = stats.handsPlayed > 0
			? Math.round((stats.totalProfitBB / stats.handsPlayed) * 100 * 10) / 10
			: 0;
		const vpip = stats.handsPlayed > 0
			? Math.round((stats.vpipCount / stats.handsPlayed) * 100 * 10) / 10
			: 0;
		const pfr = stats.handsPlayed > 0
			? Math.round((stats.pfrCount / stats.handsPlayed) * 100 * 10) / 10
			: 0;

		entries.push({
			personaId: stats.personaId,
			displayName: stats.displayName,
			isHero: false,
			tier: stats.tier,
			clusterCode: stats.clusterCode,
			handsPlayed: stats.handsPlayed,
			totalProfitBB: Math.round(stats.totalProfitBB * 10) / 10,
			bbPer100,
			vpip,
			pfr,
			rank: 0,
			rankChange: 0,
		});
	}

	// Sort by bb/100 descending
	entries.sort((a, b) => b.bbPer100 - a.bbPer100);

	// Assign ranks and calculate change
	for (let i = 0; i < entries.length; i++) {
		entries[i].rank = i + 1;
		if (previousRanks) {
			const prev = previousRanks.get(entries[i].personaId);
			entries[i].rankChange = prev !== undefined ? prev - (i + 1) : 0;
		}
	}

	return entries;
}

// ========================================
// localStorage persistence
// ========================================

export function saveLeagueState(state: LeagueState): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(leagueConfig.storageKey, JSON.stringify(state));
	} catch { /* storage full or unavailable */ }
}

export function loadLeagueState(): LeagueState | null {
	if (typeof window === 'undefined') return null;
	try {
		const raw = localStorage.getItem(leagueConfig.storageKey);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as LeagueState;
		// Validate basic structure
		if (parsed.tables && parsed.playerStats && typeof parsed.totalHandsPlayed === 'number') {
			return parsed;
		}
	} catch { /* ignore corrupted data */ }
	return null;
}

export function clearLeagueState(): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.removeItem(leagueConfig.storageKey);
	} catch { /* ignore */ }
}

// ========================================
// Utility
// ========================================

function shuffleArray<T>(arr: T[]): T[] {
	const a = [...arr];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}
