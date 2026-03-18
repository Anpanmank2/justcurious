import type { Card } from '../lib/engine/deck';

export const TABLE_POSITIONS = ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'] as const;
export type TablePosition = (typeof TABLE_POSITIONS)[number];

export const PLAYER_ACTIONS = ['fold', 'check', 'call', 'raise', 'allin'] as const;
export type PlayerAction = (typeof PLAYER_ACTIONS)[number];

export type HeroPlayerId = 'hero';
export type AiPlayerId = `ai_${number}`;
export type LegacyBotPlayerId = `bot_${number}`;
export type PlayerId = HeroPlayerId | AiPlayerId | LegacyBotPlayerId | string;

export interface PlayerHudStats {
	readonly vpip: number;
	readonly pfr: number;
	readonly handsPlayed: number;
	readonly winRate: number;
}

export interface SeatPlayerSnapshot extends PlayerHudStats {
	readonly id: PlayerId;
	readonly name: string;
	readonly stack: number;
	readonly holeCards: readonly Card[];
	readonly bet: number;
	readonly totalBet: number;
	readonly folded: boolean;
	readonly allIn: boolean;
	readonly isHero: boolean;
	readonly seatIndex: number;
	readonly position: TablePosition;
	readonly lastAction?: PlayerAction;
}

export interface RankingEntrySnapshot {
	readonly rank: number;
	readonly name: string;
	readonly winRate: number;
	readonly hands: number;
	readonly profit: number;
}

export interface PlayerAvatarMap {
	readonly [playerId: string]: string;
}

export interface StackDisplayThresholds {
	readonly warningBb: number;
	readonly criticalBb: number;
}
