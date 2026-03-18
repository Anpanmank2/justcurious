import type {
	AppConstants,
	AppMetadata,
	LobbyStatsSample,
	MinHandsOption,
	NavigationItem,
	RankingTabOption,
	RecentWinnerSample,
} from '../types/ui';
import type { PlayerAvatarMap } from '../types/player';

export const APP_METADATA = {
	appName: 'Fast Fold Poker',
	shortName: 'Fast Fold',
	releaseStage: 'BETA',
} as const satisfies AppMetadata;

export const APP_CONSTANTS = {
	estimatedEvFactor: 0.8,
	graphSamplingIntervalHands: 5,
	maxActionLogEntries: 20,
	visibleActionLogEntries: 5,
	podiumSize: 3,
} as const satisfies AppConstants;

export const NAV_ITEMS = [
	{ href: '/', label: 'LOBBY', icon: '🏠' },
	{ href: '/table', label: 'PLAY', icon: '♠' },
	{ href: '/ranking', label: 'RANKING', icon: '🏆' },
	{ href: '/stats', label: 'STATS', icon: '📊' },
] as const satisfies readonly NavigationItem[];

export const PLAYER_AVATAR_TOKENS = {
	hero: '😎',
	bot_0: '🤖',
	bot_1: '🦊',
	bot_2: '🐺',
	bot_3: '🦁',
	bot_4: '🐻',
} as const satisfies PlayerAvatarMap;

export const LOBBY_STATS_SAMPLE = {
	onlinePlayers: 4127,
	activeTables: 312,
	handsToday: 847293,
	totalUsers: 12450,
} as const satisfies LobbyStatsSample;

export const RECENT_WINNER_SAMPLES = [
	{ name: 'ProGrinder', winRate: 28.4, hands: 52000 },
	{ name: 'AceKing_J', winRate: 24.1, hands: 38000 },
	{ name: 'NitMaster', winRate: 22.8, hands: 45000 },
	{ name: 'PokerPro', winRate: 22.1, hands: 45000 },
	{ name: 'BluffCatch', winRate: 20.5, hands: 31000 },
] as const satisfies readonly RecentWinnerSample[];

export const RANKING_TIMEFRAME_TABS = [
	{ id: 'all', label: '全期間' },
	{ id: 'weekly', label: '週間' },
	{ id: 'daily', label: '本日' },
] as const satisfies readonly RankingTabOption[];

export const MIN_HAND_FILTER_OPTIONS = [
	{ value: 100, label: '100+' },
	{ value: 1000, label: '1,000+' },
	{ value: 5000, label: '5,000+' },
	{ value: 10000, label: '10,000+' },
] as const satisfies readonly MinHandsOption[];
