// ========================================
// League Configuration — CPU100人リーグ設定
// ========================================

export const leagueConfig = {
	/** Number of CPU players in the league */
	totalCpuPlayers: 100,

	/** Number of CPU-only tables (16 tables × 6 players = 96, + 4 float to hero table) */
	cpuTableCount: 16,

	/** Players per table */
	playersPerTable: 6,

	/** Hands to advance per CPU table when hero completes a hand */
	handsPerTablePerAdvance: 3,

	/** Shuffle (re-seat) tables every N hands per table */
	shuffleEveryNHands: 50,

	/** Hero table CPU count */
	heroTableCpuCount: 5,

	/** localStorage key for league persistence */
	storageKey: 'tenfour_league',

	/** Default stack size for league games (bb) */
	defaultStackBb: 100,
} as const;
