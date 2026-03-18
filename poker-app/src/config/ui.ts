import { gameConfig } from './game';
import {
	APP_CONSTANTS,
	APP_METADATA,
	LOBBY_STATS_SAMPLE,
	MIN_HAND_FILTER_OPTIONS,
	NAV_ITEMS,
	PLAYER_AVATAR_TOKENS,
	RANKING_TIMEFRAME_TABS,
	RECENT_WINNER_SAMPLES,
} from './constants';
import type { UiConfig } from '../types/ui';

export const uiConfig = {
	app: APP_METADATA,
	navigation: NAV_ITEMS,
	labels: {
		common: {
			pot: 'POT',
			blindUnit: 'bb',
			tableSize: gameConfig.labels.tableSize,
			equityBadge: 'EQ',
			allIn: 'ALL IN',
			fastFold: 'FAST FOLD',
			youBadge: 'YOU',
			beta: APP_METADATA.releaseStage,
		},
		actions: {
			fold: 'FOLD',
			check: 'CHECK',
			call: 'CALL',
			raise: 'RAISE',
			allin: 'ALL IN',
		},
		phases: {
			waiting: 'WAITING',
			preflop: 'PRE-FLOP',
			flop: 'FLOP',
			turn: 'TURN',
			river: 'RIVER',
			showdown: 'SHOWDOWN',
			finished: 'FINISHED',
		},
		stats: {
			totalHands: 'Total Hands',
			winRate: 'Win Rate',
			evWinRate: 'EV Win Rate',
			totalProfit: 'Total Profit',
			preflopStats: 'Pre-Flop Stats',
			sessionInfo: 'セッション情報',
			positionWinRate: 'ポジション別 Win Rate',
		},
	},
	tooltips: {
		equity: {
			title: 'エクイティ (EQ)',
			body: '現在のハンドで勝つ確率。50%以上なら有利な状態です。',
		},
		blinds: {
			title: 'ブラインド',
			body: 'SB=0.5bb, BB=1bb。1bbはビッグブラインド1単位を意味します。',
		},
	},
	confirmation: {
		allInPromptPrefix: 'ALL IN',
		cancelLabel: 'CANCEL',
		confirmLabel: 'CONFIRM',
	},
	cardSizes: {
		hero: {
			widthPx: 68,
			heightPx: 94,
			radiusClass: 'rounded-xl',
			rankTextClass: 'text-[28px]',
			suitTextClass: 'text-[16px]',
			cornerSuitTextClass: 'text-[9px]',
		},
		opponent: {
			widthPx: 46,
			heightPx: 64,
			radiusClass: 'rounded-lg',
			rankTextClass: 'text-[16px]',
			suitTextClass: 'text-[10px]',
			cornerSuitTextClass: 'text-[7px]',
		},
		community: {
			widthPx: 56,
			heightPx: 78,
			radiusClass: 'rounded-lg',
			rankTextClass: 'text-[20px]',
			suitTextClass: 'text-[12px]',
			cornerSuitTextClass: 'text-[8px]',
		},
	},
	seatPositions: [
		{ seatIndex: 0, className: 'bottom-[-10px] left-1/2 -translate-x-1/2' },
		{ seatIndex: 1, className: 'bottom-[12%] left-[2%] sm:left-[4%]' },
		{ seatIndex: 2, className: 'top-[8%] left-[2%] sm:left-[6%]' },
		{ seatIndex: 3, className: 'top-[-14px] left-1/2 -translate-x-1/2' },
		{ seatIndex: 4, className: 'top-[8%] right-[2%] sm:right-[6%]' },
		{ seatIndex: 5, className: 'bottom-[12%] right-[2%] sm:right-[4%]' },
	],
	playerAvatars: PLAYER_AVATAR_TOKENS,
	stackDisplay: {
		warningBb: 50,
		criticalBb: 20,
		decimalPlaces: gameConfig.rules.displayPrecisionDp,
	},
	actionLog: {
		maxEntries: APP_CONSTANTS.maxActionLogEntries,
		visibleEntries: APP_CONSTANTS.visibleActionLogEntries,
	},
	ranking: {
		defaultTab: 'all',
		defaultMinHands: 1000,
		tabs: RANKING_TIMEFRAME_TABS,
		minHandsOptions: MIN_HAND_FILTER_OPTIONS,
	},
	lobby: {
		subtitle: '純粋にWin Rateを競い合う、Fast Fold形式ポーカー対戦サイト。',
		formatBadge: '6-Max NLHE / 100bb固定 / 完全無料',
		statsSample: LOBBY_STATS_SAMPLE,
		recentWinnerSamples: RECENT_WINNER_SAMPLES,
	},
} as const satisfies UiConfig;
