/**
 * Persona-based AI Decision Engine
 * Replaces the simple makeAIDecision() with a GTO-baseline + persona-bias system.
 *
 * Decision flow (requirements_definition.md section 5-4):
 * 1. Situation classify (street, position, pot type, board class)
 * 2. Hand bucketize (V1/V2/B1/B2/X)
 * 3. Apply persona bias (fidelity, exploit trigger, heuristic)
 * 4. Choose action (fold/call/raise/check + bet size)
 */

import type { Card } from './deck';
import { evaluateHand, HandRank } from './evaluator';
import { preflopEquity } from './equity';
import { gameConfig } from '../../config/game';
import {
	RFI_BASELINE,
	OPEN_SIZE,
	THREE_BET_SIZE,
	FOUR_BET_SIZE,
	BB_DEFEND_BASELINE,
	CBET_FREQUENCY_BASELINE,
	BET_SIZING,
	ABNORMAL_THRESHOLDS,
	type BoardTextureClass,
	type HandBucket,
	type PotType,
} from '../../config/gto';
import type { Persona, PostflopProfile, PreflopProfile, TargetStats } from '../../types/persona';
import type { PlayerAction } from './game';

// Re-export for convenience
export type { Persona } from '../../types/persona';

// ========================================
// Types used by the AI engine
// ========================================

interface AIContext {
	street: 'preflop' | 'flop' | 'turn' | 'river';
	position: string;
	isIp: boolean;
	potType: PotType;
	boardClass: BoardTextureClass | null;
	handStrength: number;        // 0-1 raw hand strength
	handBucket: HandBucket;
	toCall: number;
	pot: number;
	currentBet: number;
	playerBet: number;
	playerStack: number;
	bigBlind: number;
	numRaisesThisStreet: number;
	board: Card[];
	holeCards: Card[];
}

interface AIDecision {
	action: PlayerAction;
	amount?: number;
}

// ========================================
// Board Texture Classification
// ========================================

function classifyBoardTexture(board: Card[]): BoardTextureClass {
	if (board.length < 3) return 'high_card_dry';

	const flop = board.slice(0, 3);
	const ranks = flop.map((c) => rankValue(c.rank));
	const suits = flop.map((c) => c.suit);

	// Monotone: all same suit
	if (suits[0] === suits[1] && suits[1] === suits[2]) return 'monotone';

	// Paired: two or more same rank
	if (ranks[0] === ranks[1] || ranks[1] === ranks[2] || ranks[0] === ranks[2]) return 'paired';

	// Count flush draws (two-tone)
	const suitCounts = new Map<string, number>();
	for (const s of suits) suitCounts.set(s, (suitCounts.get(s) ?? 0) + 1);
	const isTwoTone = [...suitCounts.values()].some((v) => v === 2);

	// Connectivity: check gaps
	const sorted = [...ranks].sort((a, b) => a - b);
	const maxGap = Math.max(sorted[1] - sorted[0], sorted[2] - sorted[1]);
	const spread = sorted[2] - sorted[0];
	const isConnected = spread <= 4;

	// High card dry: highest card >= J, spread > 4, not two-tone
	const highCard = Math.max(...ranks);
	if (highCard >= 11 && !isTwoTone && !isConnected) return 'high_card_dry';

	// Highly connected wet: spread <= 4 and two-tone
	if (isConnected && isTwoTone) return 'highly_connected_wet';

	// Two-tone dynamic
	if (isTwoTone) return 'two_tone_dynamic';

	// Low/mid dry
	if (highCard <= 10) return 'low_mid_dry';

	// Default: high card dry
	return 'high_card_dry';
}

function rankValue(rank: string): number {
	const values: Record<string, number> = {
		'2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7,
		'8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14,
	};
	return values[rank] ?? 0;
}

// ========================================
// Hand Bucket Classification
// ========================================

function classifyHandBucket(handStrength: number, street: string, hasDraws: boolean): HandBucket {
	if (street === 'preflop') {
		if (handStrength >= 0.75) return 'V1';
		if (handStrength >= 0.55) return 'V2';
		if (handStrength >= 0.40) return 'B1';
		if (handStrength >= 0.25) return 'B2';
		return 'X';
	}

	// Postflop: use hand rank + draw potential
	if (handStrength >= 0.80) return 'V1';  // strong value (two pair+, overpair)
	if (handStrength >= 0.60) return 'V2';  // thin value (top pair good kicker, etc.)
	if (handStrength >= 0.40 && hasDraws) return 'B1';  // high-equity semibluff
	if (handStrength < 0.35 && hasDraws) return 'B2';   // low-showdown denial bluff
	if (handStrength >= 0.40) return 'V2';               // decent made hand
	return 'X';  // check bucket
}

function hasFlushOrStraightDraw(holeCards: Card[], board: Card[]): boolean {
	if (board.length < 3) return false;
	const allCards = [...holeCards, ...board];

	// Flush draw: 4 of same suit
	const suitCounts = new Map<string, number>();
	for (const c of allCards) suitCounts.set(c.suit, (suitCounts.get(c.suit) ?? 0) + 1);
	if ([...suitCounts.values()].some((v) => v >= 4)) return true;

	// Straight draw (simplified): check for 4 consecutive or open-ended
	const ranks = [...new Set(allCards.map((c) => rankValue(c.rank)))].sort((a, b) => a - b);
	for (let i = 0; i < ranks.length - 3; i++) {
		if (ranks[i + 3] - ranks[i] <= 4) return true;
	}

	return false;
}

// ========================================
// Determine pot type from action history
// ========================================

function determinePotType(numRaisesPreflop: number): PotType {
	if (numRaisesPreflop >= 3) return '4bet_pot';
	if (numRaisesPreflop >= 2) return '3bet_pot';
	return 'srp';
}

// ========================================
// Persona-based decision adjustments
// ========================================

function applyPreflopFidelity(baseAction: number, fidelity: number): number {
	// Higher fidelity = less deviation from GTO baseline
	// fidelity 0.985 = almost no deviation
	// fidelity 0.40 = large deviation (noisy)
	const noise = (1 - fidelity) * (Math.random() * 2 - 1) * 0.3;
	return baseAction + noise;
}

function getPreflopRaiseRate(position: string, profile: PreflopProfile): number {
	const baseline = RFI_BASELINE[position] ?? 0.20;
	return baseline * profile.rfi_multiplier_vs_baseline;
}

function getThreeBetRate(profile: PreflopProfile, baseRate: number): number {
	return Math.max(0, baseRate + profile.three_bet_aggression_bias * 0.1);
}

function getBbDefendRate(openerPosition: string, profile: PreflopProfile): number {
	const range = BB_DEFEND_BASELINE[openerPosition];
	if (!range) return 0.40;
	const mid = (range.min + range.max) / 2;
	return Math.max(0, Math.min(1, mid + profile.bb_defend_bias));
}

function getCbetRate(boardClass: BoardTextureClass, profile: PostflopProfile): number {
	const range = CBET_FREQUENCY_BASELINE[boardClass];
	const mid = (range.min + range.max) / 2;
	const isDry = boardClass === 'high_card_dry' || boardClass === 'low_mid_dry' || boardClass === 'paired';
	const bias = isDry ? profile.cbet_bias_dry : profile.cbet_bias_wet;
	return Math.max(0, Math.min(1, mid + bias));
}

function selectBetSize(
	potType: PotType,
	bucket: HandBucket,
	sizePreference: string,
	pot: number,
	stack: number,
	bigBlind: number,
): number {
	const sizing = BET_SIZING[potType];

	let sizes: number[];
	switch (sizePreference) {
		case 'small_heavy':
			// Prefer small sizes
			sizes = bucket === 'V1' ? sizing.medium : sizing.small;
			break;
		case 'large_polar':
			// Prefer large/overbet for value, small for bluffs
			if (bucket === 'V1' || bucket === 'V2') {
				sizes = sizing.large;
			} else {
				sizes = sizing.small;
			}
			break;
		case 'balanced':
			sizes = sizing.medium;
			break;
		default:
			sizes = sizing.medium;
	}

	if (sizes.length === 0) sizes = sizing.medium;

	// Pick a size from the array
	const pctOfPot = sizes[Math.floor(Math.random() * sizes.length)];
	const betAmount = pot * pctOfPot;

	// Clamp to at least 1bb and at most stack
	return Math.max(bigBlind, Math.min(betAmount, stack));
}

// ========================================
// Main Persona-based AI Decision
// ========================================

export function makePersonaDecision(
	persona: Persona,
	street: 'preflop' | 'flop' | 'turn' | 'river',
	position: string,
	holeCards: Card[],
	board: Card[],
	pot: number,
	currentBet: number,
	playerBet: number,
	playerStack: number,
	bigBlind: number,
	numRaisesThisStreet: number,
	openerPosition?: string,
): AIDecision {
	const toCall = currentBet - playerBet;
	const potType = determinePotType(numRaisesThisStreet);

	// 1. Hand strength estimation
	let handStrength = 0.5;
	if (holeCards.length === 2) {
		handStrength = preflopEquity(holeCards[0], holeCards[1]);
	}
	if (board.length >= 3) {
		const hand = evaluateHand([...holeCards, ...board]);
		handStrength = 0.3 + (hand.rank / 9) * 0.7;
	}

	// Apply fidelity noise
	handStrength = applyPreflopFidelity(handStrength, persona.solver_fidelity_preflop);

	// 2. Board classification
	const boardClass = board.length >= 3 ? classifyBoardTexture(board) : null;

	// 3. Hand bucket
	const draws = hasFlushOrStraightDraw(holeCards, board);
	const bucket = classifyHandBucket(handStrength, street, draws);

	// 4. Decision by street
	if (street === 'preflop') {
		return decidePreflopAction(persona, position, handStrength, bucket, toCall, pot, currentBet, playerBet, playerStack, bigBlind, numRaisesThisStreet, openerPosition);
	} else {
		return decidePostflopAction(persona, position, handStrength, bucket, boardClass!, toCall, pot, currentBet, playerBet, playerStack, bigBlind, potType, draws);
	}
}

// ========================================
// Preflop Decision Logic
// ========================================

function decidePreflopAction(
	persona: Persona,
	position: string,
	handStrength: number,
	bucket: HandBucket,
	toCall: number,
	pot: number,
	currentBet: number,
	playerBet: number,
	playerStack: number,
	bigBlind: number,
	numRaises: number,
	openerPosition?: string,
): AIDecision {
	const profile = persona.preflop_profile;
	const targetStats = persona.target_stats;

	// No bet to call (first to act or checked to)
	if (toCall === 0) {
		// RFI opportunity
		const rfiRate = getPreflopRaiseRate(position, profile);
		const roll = Math.random();

		if (roll < rfiRate) {
			// Open raise
			const openSize = (OPEN_SIZE[position] ?? 2.5) * bigBlind;
			const raiseAmt = Math.min(openSize + playerBet, playerStack + playerBet);
			return { action: 'raise', amount: raiseAmt };
		}

		// SB limp option for mixed strategies
		if (position === 'SB' && persona.sb_strategy_style === 'mixed_limp_raise') {
			// Limp with weaker hands in SB
			if (handStrength > 0.25) {
				return { action: 'call' };  // limp
			}
		}

		return { action: 'check' };
	}

	// Facing a raise
	if (numRaises >= 1) {
		// 3-bet decision
		const base3betRate = targetStats.three_bet_pct / 100;
		const adjusted3betRate = getThreeBetRate(profile, base3betRate);

		// V1 always 3-bets for aggressive personas (3bet% >= 5%),
		// but passive stations (low 3bet%) only 3-bet V1 proportionally
		const v1ThreeBetChance = base3betRate < 0.05 ? adjusted3betRate * 3 : 1.0;
		if ((bucket === 'V1' && Math.random() < v1ThreeBetChance) || (bucket === 'V2' && Math.random() < adjusted3betRate)) {
			// 3-bet
			const isIp = isInPosition(position, openerPosition);
			let threeBetSize: number;
			if (position === 'SB' && openerPosition === 'BTN') {
				threeBetSize = THREE_BET_SIZE.sb_vs_btn;
			} else if (isIp) {
				threeBetSize = THREE_BET_SIZE.ip;
			} else {
				threeBetSize = THREE_BET_SIZE.oop;
			}

			if (numRaises >= 2) {
				// 4-bet or jam
				if (bucket === 'V1') {
					const fourBetAmt = Math.min(FOUR_BET_SIZE * bigBlind, playerStack + playerBet);
					return { action: 'raise', amount: fourBetAmt };
				}
				// Fold medium hands vs 4-bet
				if (handStrength < 0.65) return { action: 'fold' };
				return { action: 'call' };
			}

			const raiseAmt = Math.min(threeBetSize * bigBlind, playerStack + playerBet);
			return { action: 'raise', amount: raiseAmt };
		}

		// BB defend
		if (position === 'BB' && openerPosition) {
			const defendRate = getBbDefendRate(openerPosition, profile);
			if (Math.random() < defendRate && handStrength > 0.20) {
				return { action: 'call' };
			}
		}

		// Cold call decision
		const ccPermissiveness = coldCallFactor(profile.cold_call_permissiveness);
		if (handStrength > 0.35 * (1 - ccPermissiveness) + 0.25) {
			// Pot odds check
			const potOdds = toCall / (pot + toCall);
			if (handStrength > potOdds * 1.2) {
				return { action: 'call' };
			}
		}

		// Target fold rate alignment
		const foldThreshold = 1 - (targetStats.VPIP / 100);
		if (handStrength < foldThreshold) {
			return { action: 'fold' };
		}

		// Default: call marginal, fold weak
		if (handStrength > 0.35) {
			return { action: 'call' };
		}

		return { action: 'fold' };
	}

	// Default fallback
	return { action: 'fold' };
}

function isInPosition(myPosition: string, openerPosition?: string): boolean {
	const order = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
	if (!openerPosition) return false;
	const myIdx = order.indexOf(myPosition);
	const theirIdx = order.indexOf(openerPosition);
	// BTN is most in position; SB/BB are special (OOP postflop)
	if (myPosition === 'SB' || myPosition === 'BB') return false;
	return myIdx > theirIdx;
}

function coldCallFactor(permissiveness: string): number {
	switch (permissiveness) {
		case 'high': return 0.7;
		case 'medium': return 0.5;
		case 'low': return 0.2;
		default: return 0.5;
	}
}

// ========================================
// Postflop Decision Logic
// ========================================

function decidePostflopAction(
	persona: Persona,
	position: string,
	handStrength: number,
	bucket: HandBucket,
	boardClass: BoardTextureClass,
	toCall: number,
	pot: number,
	currentBet: number,
	playerBet: number,
	playerStack: number,
	bigBlind: number,
	potType: PotType,
	hasDraws: boolean,
): AIDecision {
	const profile = persona.postflop_profile;
	const targetStats = persona.target_stats;
	const street = getStreetFromBoard(persona, toCall, pot);

	// EV loss simulation: lower fidelity = more suboptimal plays
	const evLoss = persona.postflop_avg_ev_loss_bb100;
	const postflopNoise = evLoss * (Math.random() * 2 - 1) * 0.15;
	const effectiveStrength = Math.max(0, Math.min(1, handStrength + postflopNoise));

	// No bet to call: check or bet
	if (toCall === 0) {
		return decideCheckOrBet(persona, effectiveStrength, bucket, boardClass, pot, playerStack, bigBlind, potType, hasDraws);
	}

	// Facing a bet: fold, call, or raise
	return decideFacingBet(persona, effectiveStrength, bucket, boardClass, toCall, pot, currentBet, playerBet, playerStack, bigBlind, potType, hasDraws);
}

function decideCheckOrBet(
	persona: Persona,
	strength: number,
	bucket: HandBucket,
	boardClass: BoardTextureClass,
	pot: number,
	stack: number,
	bigBlind: number,
	potType: PotType,
	hasDraws: boolean,
): AIDecision {
	const profile = persona.postflop_profile;
	const cbetRate = getCbetRate(boardClass, profile);

	// Check-raise consideration
	if (bucket === 'V1' && Math.random() < (0.10 + profile.xr_bias)) {
		// Trap with strong hands sometimes
		return { action: 'check' };
	}

	// Betting decision based on c-bet frequency and hand bucket
	const shouldBet = (() => {
		switch (bucket) {
			case 'V1': return true;  // Always bet strong value
			case 'V2': return Math.random() < cbetRate;
			case 'B1': return Math.random() < cbetRate * 0.9;  // Semibluff
			case 'B2': return Math.random() < cbetRate * 0.5;  // Denial bluff less often
			case 'X': return false;
			default: return false;
		}
	})();

	if (shouldBet) {
		// Turn barrel bias
		const turnBias = profile.turn_barrel_bias;
		// River bluff bias
		const riverBias = profile.river_bluff_bias;

		const betSize = selectBetSize(potType, bucket, profile.size_preference, pot, stack, bigBlind);
		const betAmt = Math.min(betSize + 0, stack);  // playerBet is 0 in this branch

		if (betAmt <= 0) return { action: 'check' };
		return { action: 'raise', amount: betAmt };
	}

	return { action: 'check' };
}

function decideFacingBet(
	persona: Persona,
	strength: number,
	bucket: HandBucket,
	boardClass: BoardTextureClass,
	toCall: number,
	pot: number,
	currentBet: number,
	playerBet: number,
	playerStack: number,
	bigBlind: number,
	potType: PotType,
	hasDraws: boolean,
): AIDecision {
	const profile = persona.postflop_profile;
	const targetStats = persona.target_stats;
	const potOdds = toCall / (pot + toCall);

	// Strong value: raise
	if (bucket === 'V1') {
		// Check-raise line
		if (Math.random() < (0.30 + profile.xr_bias)) {
			const raiseSize = selectBetSize(potType, bucket, profile.size_preference, pot + toCall, playerStack - toCall, bigBlind);
			const raiseAmt = Math.min(currentBet + raiseSize, playerStack + playerBet);
			return { action: 'raise', amount: raiseAmt };
		}
		return { action: 'call' };
	}

	// Thin value / protection: mostly call
	if (bucket === 'V2') {
		if (strength > potOdds + 0.05) {
			return { action: 'call' };
		}
		// Sometimes fold thin value if facing large bet
		const foldChance = toCall / pot > 0.8 ? 0.3 : 0.1;
		if (Math.random() < foldChance) return { action: 'fold' };
		return { action: 'call' };
	}

	// Semibluff: raise sometimes, call with odds
	if (bucket === 'B1') {
		if (Math.random() < 0.20 + profile.xr_bias) {
			const raiseSize = selectBetSize(potType, bucket, profile.size_preference, pot + toCall, playerStack - toCall, bigBlind);
			const raiseAmt = Math.min(currentBet + raiseSize, playerStack + playerBet);
			return { action: 'raise', amount: raiseAmt };
		}
		if (strength > potOdds) {
			return { action: 'call' };
		}
		return { action: 'fold' };
	}

	// Low showdown bluff: fold most of the time
	if (bucket === 'B2') {
		// Bluff raise occasionally
		if (Math.random() < 0.08 + profile.river_bluff_bias * 0.5) {
			const raiseSize = selectBetSize(potType, bucket, profile.size_preference, pot + toCall, playerStack - toCall, bigBlind);
			const raiseAmt = Math.min(currentBet + raiseSize, playerStack + playerBet);
			return { action: 'raise', amount: raiseAmt };
		}
		if (hasDraws && strength > potOdds) {
			return { action: 'call' };
		}
		return { action: 'fold' };
	}

	// X bucket: fold
	// Align with target fold rates
	const foldRate = targetStats.fold_to_flop_bet / 100;
	if (Math.random() < foldRate) {
		return { action: 'fold' };
	}

	// Pot odds check for marginal defense
	if (strength > potOdds) {
		return { action: 'call' };
	}

	return { action: 'fold' };
}

function getStreetFromBoard(persona: Persona, toCall: number, pot: number): string {
	// This is used for target stat alignment
	// We use the persona's target fold rates to calibrate decisions
	return 'flop';  // simplified; actual street comes from context
}
