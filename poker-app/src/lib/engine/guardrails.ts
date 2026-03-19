/**
 * Fold Rate Guardrails
 * Monitors AI behavior and logs warnings when aggregate stats
 * fall outside expected ranges (requirements_definition.md section 6-4).
 */

import { FOLD_RATE_GUARDRAILS, ABNORMAL_THRESHOLDS } from '../../config/gto';
import type { Persona, PersonaTier } from '../../types/persona';

export interface GuardrailCheckResult {
	passed: boolean;
	warnings: string[];
}

/**
 * Check overall PFR average across a set of personas.
 * Warning if < 14%
 */
export function checkOverallPfrAvg(pfrValues: number[]): GuardrailCheckResult {
	if (pfrValues.length === 0) return { passed: true, warnings: [] };

	const avg = pfrValues.reduce((a, b) => a + b, 0) / pfrValues.length;
	const threshold = ABNORMAL_THRESHOLDS.minOverallPfrAvg * 100;

	if (avg < threshold) {
		return {
			passed: false,
			warnings: [`[GUARDRAIL] Overall PFR average ${avg.toFixed(1)}% is below minimum ${threshold}%`],
		};
	}
	return { passed: true, warnings: [] };
}

/**
 * Check overall flop fold average.
 * Warning if < 18%
 */
export function checkOverallFlopFoldAvg(flopFoldValues: number[]): GuardrailCheckResult {
	if (flopFoldValues.length === 0) return { passed: true, warnings: [] };

	const avg = flopFoldValues.reduce((a, b) => a + b, 0) / flopFoldValues.length;
	const threshold = ABNORMAL_THRESHOLDS.minOverallFlopFoldAvg * 100;

	if (avg < threshold) {
		return {
			passed: false,
			warnings: [`[GUARDRAIL] Overall flop fold average ${avg.toFixed(1)}% is below minimum ${threshold}%`],
		};
	}
	return { passed: true, warnings: [] };
}

/**
 * Check fold rates for a specific tier are within expected ranges.
 */
export function checkTierFoldRates(
	tier: PersonaTier,
	clusterCode: string,
	actualFlop: number,
	actualTurn: number,
	actualRiver?: number,
): GuardrailCheckResult {
	const warnings: string[] = [];

	// Determine which guardrail to use
	let guardrailKey = tier as string;
	if (tier === 'Beginner') {
		// C1 = station, C4 = nit
		if (clusterCode === 'C1') guardrailKey = 'Beginner_station';
		else if (clusterCode === 'C4') guardrailKey = 'Beginner_nit';
		else guardrailKey = 'Beginner_station';  // default for C2, C3
	}

	const guardrail = FOLD_RATE_GUARDRAILS[guardrailKey];
	if (!guardrail) return { passed: true, warnings: [] };

	const flopPct = actualFlop / 100;
	if (flopPct < guardrail.flop.min || flopPct > guardrail.flop.max) {
		warnings.push(
			`[GUARDRAIL] ${tier}/${clusterCode} flop fold ${actualFlop.toFixed(1)}% outside range [${(guardrail.flop.min * 100).toFixed(0)}-${(guardrail.flop.max * 100).toFixed(0)}%]`
		);
	}

	const turnPct = actualTurn / 100;
	if (turnPct < guardrail.turn.min || turnPct > guardrail.turn.max) {
		warnings.push(
			`[GUARDRAIL] ${tier}/${clusterCode} turn fold ${actualTurn.toFixed(1)}% outside range [${(guardrail.turn.min * 100).toFixed(0)}-${(guardrail.turn.max * 100).toFixed(0)}%]`
		);
	}

	if (actualRiver !== undefined && guardrail.river) {
		const riverPct = actualRiver / 100;
		if (riverPct < guardrail.river.min || riverPct > guardrail.river.max) {
			warnings.push(
				`[GUARDRAIL] ${tier}/${clusterCode} river fold ${actualRiver.toFixed(1)}% outside range [${(guardrail.river.min * 100).toFixed(0)}-${(guardrail.river.max * 100).toFixed(0)}%]`
			);
		}
	}

	return {
		passed: warnings.length === 0,
		warnings,
	};
}

/**
 * Run all guardrail checks on a set of personas with their observed stats.
 * Returns combined result.
 */
export function runAllGuardrailChecks(
	personas: Persona[],
): GuardrailCheckResult {
	const allWarnings: string[] = [];

	// Check overall PFR average from target stats
	const pfrValues = personas.map((p) => p.target_stats.PFR);
	const pfrCheck = checkOverallPfrAvg(pfrValues);
	allWarnings.push(...pfrCheck.warnings);

	// Check overall flop fold average from target stats
	const flopFoldValues = personas.map((p) => p.target_stats.fold_to_flop_bet);
	const flopFoldCheck = checkOverallFlopFoldAvg(flopFoldValues);
	allWarnings.push(...flopFoldCheck.warnings);

	// Check per-tier fold rates from target stats
	for (const persona of personas) {
		const tierCheck = checkTierFoldRates(
			persona.tier,
			persona.cluster_code,
			persona.target_stats.fold_to_flop_bet,
			persona.target_stats.fold_to_turn_bet,
			persona.target_stats.fold_to_river_bet,
		);
		allWarnings.push(...tierCheck.warnings);
	}

	// Log warnings to console
	for (const w of allWarnings) {
		console.warn(w);
	}

	return {
		passed: allWarnings.length === 0,
		warnings: allWarnings,
	};
}
