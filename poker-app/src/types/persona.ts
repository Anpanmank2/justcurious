export type PersonaTier = 'Advanced' | 'Intermediate' | 'Beginner';
export type AdaptationLevel = 'none' | 'light' | 'strong';
export type SbStrategyStyle = 'mixed_limp_raise' | 'raise_only' | 'raise_heavy';
export type SizePreference = 'small_heavy' | 'balanced' | 'large_polar' | 'medium_standard';
export type ColdCallPermissiveness = 'low' | 'medium' | 'high';

export interface PreflopTreeMix {
	readonly solver_simplified: number;
	readonly practical: number;
	readonly full_realistic: number;
}

export interface TargetStats {
	readonly VPIP: number;
	readonly PFR: number;
	readonly three_bet_pct: number;
	readonly AF: number;
	readonly WTSD: number;
	readonly fold_to_flop_bet: number;
	readonly fold_to_turn_bet: number;
	readonly fold_to_river_bet: number;
}

export interface PreflopProfile {
	readonly rfi_multiplier_vs_baseline: number;
	readonly cold_call_permissiveness: ColdCallPermissiveness;
	readonly three_bet_aggression_bias: number;
	readonly bb_defend_bias: number;
}

export interface PostflopProfile {
	readonly cbet_bias_dry: number;
	readonly cbet_bias_wet: number;
	readonly xr_bias: number;
	readonly turn_barrel_bias: number;
	readonly river_bluff_bias: number;
	readonly size_preference: SizePreference;
}

export interface Persona {
	readonly id: string;
	readonly display_name: string;
	readonly cluster_code: string;
	readonly cluster_name: string;
	readonly tier: PersonaTier;
	readonly subtype: string;
	readonly summary: string;
	readonly study_maturity: string;
	readonly temperament: string;
	readonly adaptation_level: AdaptationLevel;
	readonly sb_strategy_style: SbStrategyStyle;
	readonly preflop_tree_mix: PreflopTreeMix;
	readonly solver_fidelity_preflop: number;
	readonly postflop_avg_ev_loss_bb100: number;
	readonly target_stats: TargetStats;
	readonly style_notes: readonly string[];
	readonly primary_leaks: readonly string[];
	readonly preflop_profile: PreflopProfile;
	readonly postflop_profile: PostflopProfile;
}
