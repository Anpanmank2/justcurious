/**
 * GTO Baseline Configuration
 * Based on requirements_definition.md sections 2-1 through 2-7
 */

import type { TablePosition } from '../types/player';

// ========================================
// 2-1. Position-based RFI baselines
// ========================================

export const RFI_BASELINE: Record<string, number> = {
	UTG: 0.175,
	HJ: 0.215,
	CO: 0.285,
	BTN: 0.475,
	SB: 0.72,  // total continue (raise + limp mix)
};

// ========================================
// Open sizing (from requirements_definition.md section 1)
// ========================================

export const OPEN_SIZE: Record<string, number> = {
	UTG: 2.5,
	HJ: 2.5,
	CO: 2.5,
	BTN: 2.5,
	SB: 3.0,
};

// ========================================
// 3-bet sizing
// ========================================

export const THREE_BET_SIZE = {
	ip: 8.5,
	oop: 10,
	sb_vs_btn: 11,
} as const;

export const FOUR_BET_SIZE = 22;  // bb fixed
// 5-bet: jam

// ========================================
// 2-2. BB Defend baselines (vs position open)
// ========================================

export const BB_DEFEND_BASELINE: Record<string, { min: number; max: number }> = {
	UTG: { min: 0.30, max: 0.36 },
	HJ: { min: 0.36, max: 0.42 },
	CO: { min: 0.42, max: 0.50 },
	BTN: { min: 0.50, max: 0.58 },
};

// ========================================
// 2-5. Board Texture Classification
// ========================================

export type BoardTextureClass = 'high_card_dry' | 'low_mid_dry' | 'two_tone_dynamic' | 'highly_connected_wet' | 'paired' | 'monotone';

// ========================================
// 2-6. Baseline C-bet Frequency by board texture
// ========================================

export const CBET_FREQUENCY_BASELINE: Record<BoardTextureClass, { min: number; max: number }> = {
	high_card_dry:        { min: 0.65, max: 0.90 },
	low_mid_dry:          { min: 0.35, max: 0.60 },
	two_tone_dynamic:     { min: 0.45, max: 0.70 },
	highly_connected_wet: { min: 0.20, max: 0.45 },
	paired:               { min: 0.55, max: 0.80 },
	monotone:             { min: 0.25, max: 0.55 },
};

// ========================================
// 2-4. Bet Sizing Framework
// ========================================

export type PotType = 'srp' | '3bet_pot' | '4bet_pot';

export const BET_SIZING: Record<PotType, { small: number[]; medium: number[]; large: number[]; overbet?: number[] }> = {
	srp: {
		small: [0.25, 0.33],
		medium: [0.50, 0.66],
		large: [1.00],
		overbet: [1.25, 1.50],
	},
	'3bet_pot': {
		small: [0.20, 0.25],
		medium: [0.50, 0.56],
		large: [1.00, 1.20],
	},
	'4bet_pot': {
		small: [0.13, 0.20],
		medium: [0.33, 0.38],
		large: [0.67],  // or jam
	},
};

// ========================================
// 2-3. Hand Bucket Classification
// ========================================

export type HandBucket = 'V1' | 'V2' | 'B1' | 'B2' | 'X';
// V1: strong value
// V2: thin/protection value
// B1: high-equity semibluff
// B2: low-showdown / denial bluff
// X: check bucket

// ========================================
// 2-7. Fold Rate Guardrails by Tier
// ========================================

export interface FoldRateRange {
	readonly flop: { min: number; max: number };
	readonly turn: { min: number; max: number };
	readonly river?: { min: number; max: number };
}

export const FOLD_RATE_GUARDRAILS: Record<string, FoldRateRange> = {
	Advanced: {
		flop: { min: 0.22, max: 0.32 },
		turn: { min: 0.28, max: 0.40 },
		river: { min: 0.38, max: 0.55 },
	},
	Intermediate: {
		flop: { min: 0.20, max: 0.35 },
		turn: { min: 0.28, max: 0.45 },
		river: { min: 0.38, max: 0.58 },
	},
	Beginner_station: {
		flop: { min: 0.12, max: 0.22 },
		turn: { min: 0.18, max: 0.30 },
	},
	Beginner_nit: {
		flop: { min: 0.30, max: 0.45 },
		turn: { min: 0.40, max: 0.55 },
	},
};

// ========================================
// Abnormal Thresholds (section 6-4)
// ========================================

export const ABNORMAL_THRESHOLDS = {
	minOverallPfrAvg: 0.14,
	minOverallFlopFoldAvg: 0.18,
	minBbVsBtnContinue: 0.40,
} as const;
