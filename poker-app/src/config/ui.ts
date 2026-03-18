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
		// OD-13: hero cards ~18% larger for visual hierarchy
		hero: {
			widthPx: 80,
			heightPx: 112,
			radiusClass: 'rounded-xl',
			rankTextClass: 'text-[34px]',
			suitTextClass: 'text-[18px]',
			cornerSuitTextClass: 'text-[10px]',
		},
		opponent: {
			widthPx: 44,
			heightPx: 62,
			radiusClass: 'rounded-lg',
			rankTextClass: 'text-[15px]',
			suitTextClass: 'text-[9px]',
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
		// OD-11: hero (seat 0) tightened to action panel
		{ seatIndex: 0, className: 'bottom-[-14px] left-1/2 -translate-x-1/2' },
		{ seatIndex: 1, className: 'bottom-[10%] left-[1%] sm:left-[3%]' },
		{ seatIndex: 2, className: 'top-[6%] left-[1%] sm:left-[5%]' },
		{ seatIndex: 3, className: 'top-[-16px] left-1/2 -translate-x-1/2' },
		{ seatIndex: 4, className: 'top-[6%] right-[1%] sm:right-[5%]' },
		{ seatIndex: 5, className: 'bottom-[10%] right-[1%] sm:right-[3%]' },
	],
	playerAvatars: PLAYER_AVATAR_TOKENS,
	playerSeatLayout: {
		avatarSizePx: 42,
		dealerButtonSizePx: 22,
		betChipSizePx: 18,
		betChipInnerSizePx: 10,
		minNamePlateWidthPx: 80,
		namePlatePaddingLeftPx: 20,
		namePlatePaddingRightPx: 12,
		avatarOverlapPx: 8,
		maxNameWidthPx: 70,
		stackFontSizePx: 14,
		stackUnitFontSizePx: 10,
	},
	stackDisplay: {
		warningBb: 50,
		criticalBb: 20,
		decimalPlaces: gameConfig.rules.displayPrecisionDp,
	},
	actionLog: {
		maxEntries: APP_CONSTANTS.maxActionLogEntries,
		visibleEntries: APP_CONSTANTS.visibleActionLogEntries,
		showTimestamps: true,
	},
	ranking: {
		defaultTab: 'all',
		defaultMinHands: 0,
		tabs: RANKING_TIMEFRAME_TABS,
		minHandsOptions: MIN_HAND_FILTER_OPTIONS,
	},
	lobby: {
		subtitle: '純粋にWin Rateを競い合う、Fast Fold形式ポーカー対戦サイト。',
		formatBadge: '6-Max NLHE / 100bb固定 / 完全無料',
		featureCards: [
			{
				icon: '⚡',
				title: 'Fast Fold',
				body: 'フォールドした瞬間に新しいテーブルへ移動。待ち時間ゼロで大量のハンドをこなせます。',
			},
			{
				icon: '🎯',
				title: '6-Max NLHE',
				body: '6人制ノーリミットテキサスホールデム。毎ハンド100bb固定スタックで純粋な実力勝負。',
			},
			{
				icon: '📈',
				title: 'Win Rate競争',
				body: 'bb/100でWin Rateを計測。グラフとランキングで自分の実力を可視化できます。',
			},
		],
		topPlayersHeading: 'Top Players',
		viewAllLabel: '全て見る →',
		footerNote: 'Fast Fold Poker - 完全無料・入金なし・換金なし',
		footerLinks: ['利用規約', 'プライバシー', 'お問い合わせ'],
		statsSample: LOBBY_STATS_SAMPLE,
		recentWinnerSamples: RECENT_WINNER_SAMPLES,
	},
} as const satisfies UiConfig;
