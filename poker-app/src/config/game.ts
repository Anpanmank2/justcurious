import type { GameConfig } from '../types/game';
import { TABLE_POSITIONS } from '../types/player';

export const gameConfig = {
	rules: {
		format: '6-max',
		maxSeats: 6,
		defaultStackBb: 100,
		resetStackEachHand: true,
		displayPrecisionDp: 1,
		showdownChipUnitBb: 0.5,
		blinds: {
			smallBlind: 0.5,
			bigBlind: 1,
			unitLabel: 'bb',
			displayLabel: '0.5/1 bb',
		},
		positions: TABLE_POSITIONS,
	},
	raise: {
		stepBb: 0.5,
		minOpenBb: 2,
		presetPotRatios: [0.33, 0.5, 0.75, 1],
		includeAllInPreset: true,
		// OD-08: 3-pattern betting presets
		preflopOpenSizes: [2, 2.3, 2.5, 3, 4, 5],         // bb amounts for preflop open
		postflopBetPcts: [33, 50, 75, 100, 125, 200],      // pot % for postflop bet
		raiseMultipliers: [2, 2.5, 3, 4],                   // multiplier of facing bet for raise
	},
	timings: {
		aiDelayMinMs: 350,
		aiDelayMaxMs: 900,
		showdownDisplayMs: 3500,
		betweenHandsDelayMs: 300,
		actionPopupMs: 2800,
		turnTimerMs: 20000,
	},
	equity: {
		preflopApproximationModel: 'Chen formula',
		postflopIterations: 500,
		allInIterations: 2000,
		analyticsIterations: 5000,
	},
	ai: {
		namePool: [
			'Shark_99',
			'NitKing',
			'BluffMstr',
			'ValueBet',
			'RiverRat',
			'SetMiner',
			'AggPro',
			'C_Bet77',
			'FishEater',
			'DrawKing',
			'TightAgg',
			'OverBet',
			'ChkRaise',
			'BarrelK',
			'NutFlush',
			'PotOdds',
			'GTO_Pro',
			'Exploit',
			'Station3',
			'GrinderX',
		],
		vpipRange: {
			min: 15,
			max: 45,
		},
		pfrRange: {
			min: 10,
			max: 35,
		},
		startingHandsPlayedRange: {
			min: 500,
			max: 10000,
		},
		startingWinRateRange: {
			min: -20,
			max: 20,
		},
		postflopNoiseRange: {
			min: -0.15,
			max: 0.15,
		},
		strongRaiseThreshold: 0.7,
		weakFoldThreshold: 0.35,
	},
	ranking: {
		minimumHands: 50,
	},
	labels: {
		tableSize: '6-Max',
		formatSummary: '6-Max Fast Fold / 100bb',
	},
} as const satisfies GameConfig;
