/**
 * Persona Loader & Manager
 * Loads persona data from index.json and provides selection utilities
 */

import type { Persona, PersonaTier } from '../../types/persona';
import personaData from '../../data/personas/index.json';
import qa21Ids from '../../data/personas/qa21_representatives.json';

// Cast the imported JSON to typed array
const ALL_PERSONAS: Persona[] = personaData as Persona[];
const QA21_IDS: string[] = qa21Ids as string[];

/** Get all 100 personas */
export function getAllPersonas(): Persona[] {
	return ALL_PERSONAS;
}

/** Get the 21 QA representative personas */
export function getQA21Personas(): Persona[] {
	return ALL_PERSONAS.filter((p) => QA21_IDS.includes(p.id));
}

/** Get a persona by ID */
export function getPersonaById(id: string): Persona | undefined {
	return ALL_PERSONAS.find((p) => p.id === id);
}

/** Get personas by tier */
export function getPersonasByTier(tier: PersonaTier): Persona[] {
	return ALL_PERSONAS.filter((p) => p.tier === tier);
}

/** Get personas by cluster code */
export function getPersonasByCluster(clusterCode: string): Persona[] {
	return ALL_PERSONAS.filter((p) => p.cluster_code === clusterCode);
}

/**
 * Select N random personas from QA21 representatives with tier distribution control.
 * Default mix: Advanced 1 / Intermediate 2-3 / Beginner 1-2
 */
export function selectTablePersonas(
	count: number = 5,
	tierMix?: { advanced: number; intermediate: number; beginner: number }
): Persona[] {
	const qa21 = getQA21Personas();
	const mix = tierMix ?? getDefaultTierMix(count);

	const advancedPool = qa21.filter((p) => p.tier === 'Advanced');
	const intermediatePool = qa21.filter((p) => p.tier === 'Intermediate');
	const beginnerPool = qa21.filter((p) => p.tier === 'Beginner');

	const selected: Persona[] = [
		...pickRandom(advancedPool, mix.advanced),
		...pickRandom(intermediatePool, mix.intermediate),
		...pickRandom(beginnerPool, mix.beginner),
	];

	// If we need more or fewer due to rounding, adjust from intermediate pool
	while (selected.length < count) {
		const remaining = intermediatePool.filter((p) => !selected.includes(p));
		if (remaining.length === 0) break;
		selected.push(remaining[Math.floor(Math.random() * remaining.length)]);
	}

	return selected.slice(0, count);
}

function getDefaultTierMix(count: number): { advanced: number; intermediate: number; beginner: number } {
	if (count <= 3) return { advanced: 1, intermediate: 1, beginner: 1 };
	if (count === 4) return { advanced: 1, intermediate: 2, beginner: 1 };
	// Default for 5 players: A1 / I2-3 / B1-2
	return { advanced: 1, intermediate: 3, beginner: 1 };
}

function pickRandom<T>(arr: T[], count: number): T[] {
	const shuffled = [...arr].sort(() => Math.random() - 0.5);
	return shuffled.slice(0, count);
}
