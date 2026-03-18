import type { Card } from '../lib/engine/deck';
import type { PlayerAction, PlayerId, SeatPlayerSnapshot, TablePosition } from './player';

export const GAME_PHASES = [
	'waiting',
	'preflop',
	'flop',
	'turn',
	'river',
	'showdown',
	'finished',
] as const;

export type GamePhase = (typeof GAME_PHASES)[number];
export type TableFormat = '6-max';

export interface BlindStructure {
	readonly smallBlind: number;
	readonly bigBlind: number;
	readonly unitLabel: 'bb';
	readonly displayLabel: string;
}

export interface PotInfo {
	readonly amount: number;
	readonly eligible: readonly PlayerId[];
}

export interface HandResult {
	readonly winnerId: PlayerId;
	readonly winnerName: string;
	readonly amount: number;
	readonly handName: string;
	readonly bestCards: readonly Card[];
	readonly showdownOrder?: number;
}

export type GameEventType =
	| 'deal'
	| 'action'
	| 'community'
	| 'showdown'
	| 'win'
	| 'new_hand'
	| 'fast_fold'
	| 'phase_change';

export interface GameEvent {
	readonly type: GameEventType;
	readonly playerId?: PlayerId;
	readonly action?: PlayerAction;
	readonly amount?: number;
	readonly cards?: readonly Card[];
	readonly phase?: GamePhase;
	readonly results?: readonly HandResult[];
	readonly message?: string;
}

export interface AllInEquitySnapshot {
	readonly playerId: PlayerId;
	readonly playerName: string;
	readonly cards: readonly Card[];
	readonly equity: number;
}

export interface AvailableActionsSnapshot {
	readonly canFold: boolean;
	readonly canCheck: boolean;
	readonly canCall: boolean;
	readonly callAmount: number;
	readonly canRaise: boolean;
	readonly isBet: boolean;
	readonly minRaise: number;
	readonly maxRaise: number;
	readonly canFastFold: boolean;
}

export interface GameStateSnapshot {
	readonly phase: GamePhase;
	readonly handNumber: number;
	readonly btnSeatIndex: number;
	readonly activeIndex: number;
	readonly heroIndex: number;
	readonly seats: readonly (SeatPlayerSnapshot | null)[];
	readonly board: readonly Card[];
	readonly pot: number;
	readonly sidePots: readonly PotInfo[];
	readonly currentBet: number;
	readonly minRaise: number;
	readonly bigBlind: number;
	readonly smallBlind: number;
	readonly lastAggressor: number;
	readonly numActedThisStreet: number;
	readonly heroEquity: number | null;
	readonly equities: readonly (number | null)[];
	readonly allInEquities: readonly AllInEquitySnapshot[];
	readonly allInShowdown: boolean;
	readonly availableActions: AvailableActionsSnapshot;
	readonly fastFoldUsed: boolean;
	readonly events: readonly GameEvent[];
	readonly lastResults: readonly HandResult[];
}

export interface GameRuleConfig {
	readonly format: TableFormat;
	readonly maxSeats: number;
	readonly defaultStackBb: number;
	readonly resetStackEachHand: boolean;
	readonly displayPrecisionDp: number;
	readonly showdownChipUnitBb: number;
	readonly blinds: BlindStructure;
	readonly positions: readonly TablePosition[];
}

export interface RaiseConfig {
	readonly stepBb: number;
	readonly minOpenBb: number;
	readonly presetPotRatios: readonly number[];
	readonly includeAllInPreset: boolean;
	readonly preflopOpenSizes: readonly number[];
	readonly postflopBetPcts: readonly number[];
	readonly raiseMultipliers: readonly number[];
}

export interface TimingConfig {
	readonly aiDelayMinMs: number;
	readonly aiDelayMaxMs: number;
	readonly showdownDisplayMs: number;
	readonly betweenHandsDelayMs: number;
	readonly actionPopupMs: number;
	readonly turnTimerMs: number;
}

export interface EquitySimulationConfig {
	readonly preflopApproximationModel: string;
	readonly postflopIterations: number;
	readonly allInIterations: number;
	readonly analyticsIterations: number;
}

export interface RangeConfig {
	readonly min: number;
	readonly max: number;
}

export interface AiConfig {
	readonly namePool: readonly string[];
	readonly vpipRange: RangeConfig;
	readonly pfrRange: RangeConfig;
	readonly startingHandsPlayedRange: RangeConfig;
	readonly startingWinRateRange: RangeConfig;
	readonly postflopNoiseRange: RangeConfig;
	readonly strongRaiseThreshold: number;
	readonly weakFoldThreshold: number;
}

export interface RankingConfig {
	readonly minimumHands: number;
}

export interface GameConfig {
	readonly rules: GameRuleConfig;
	readonly raise: RaiseConfig;
	readonly timings: TimingConfig;
	readonly equity: EquitySimulationConfig;
	readonly ai: AiConfig;
	readonly ranking: RankingConfig;
	readonly labels: {
		readonly tableSize: string;
		readonly formatSummary: string;
	};
}
