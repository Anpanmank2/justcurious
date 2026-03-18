export interface PlayerRankingEntry {
	readonly playerId: string;
	readonly displayName: string;
	readonly isHero: boolean;

	// Core metrics
	readonly totalHands: number;
	readonly totalProfitBB: number;
	readonly bbPer100: number;

	// Auxiliary metrics
	readonly vpip: number;
	readonly pfr: number;
	readonly aggressionFactor: number;
	readonly wtsd: number;
	readonly wsd: number;

	// Meta
	readonly lastPlayedAt: string;
	readonly rankPosition: number;
	readonly rankChange: number;
}

export interface RankingState {
	readonly entries: PlayerRankingEntry[];
	readonly lastUpdatedAt: string;
	readonly minimumHands: number;
}

export type RankingTab = 'all' | 'recent100' | 'session';

export type RankingSortKey = 'bbPer100' | 'totalHands' | 'vpip' | 'pfr';

export interface AiCumulativeStats {
	readonly playerId: string;
	readonly displayName: string;
	readonly totalHands: number;
	readonly totalProfitBB: number;
	readonly vpipCount: number;
	readonly pfrCount: number;
	readonly showdownReached: number;
	readonly showdownWon: number;
	readonly betRaiseCount: number;
	readonly callCount: number;
}
