import type { GamePhase } from './game';
import type {
	PlayerAction,
	PlayerAvatarMap,
	RankingEntrySnapshot,
	StackDisplayThresholds,
} from './player';

export type RankingTimeframe = 'all' | 'recent100' | 'session';

export interface NavigationItem {
	readonly href: string;
	readonly label: string;
	readonly icon: string;
}

export interface AppMetadata {
	readonly appName: string;
	readonly shortName: string;
	readonly releaseStage: string;
}

export interface AppConstants {
	readonly graphSamplingIntervalHands: number;
	readonly maxActionLogEntries: number;
	readonly visibleActionLogEntries: number;
	readonly podiumSize: number;
}

export interface LobbyStatsSample {
	readonly onlinePlayers: number;
	readonly activeTables: number;
	readonly handsToday: number;
	readonly totalUsers: number;
}

export interface RecentWinnerSample
	extends Pick<RankingEntrySnapshot, 'name' | 'winRate' | 'hands'> {}

export interface RankingTabOption {
	readonly id: RankingTimeframe;
	readonly label: string;
}

export interface MinHandsOption {
	readonly value: number;
	readonly label: string;
}

export interface TooltipContent {
	readonly title: string;
	readonly body: string;
}

export interface CardSizePreset {
	readonly widthPx: number;
	readonly heightPx: number;
	readonly radiusClass: string;
	readonly rankTextClass: string;
	readonly suitTextClass: string;
	readonly cornerSuitTextClass: string;
}

export interface SeatPositionClass {
	readonly seatIndex: number;
	readonly className: string;
}

export interface ActionLabelMap {
	readonly fold: string;
	readonly check: string;
	readonly call: string;
	readonly raise: string;
	readonly allin: string;
}

export interface PhaseLabelMap {
	readonly waiting: string;
	readonly preflop: string;
	readonly flop: string;
	readonly turn: string;
	readonly river: string;
	readonly showdown: string;
	readonly finished: string;
}

export interface PhaseToneMap {
	readonly waiting: string;
	readonly preflop: string;
	readonly flop: string;
	readonly turn: string;
	readonly river: string;
	readonly showdown: string;
	readonly finished: string;
}

export interface StatsLabelSet {
	readonly totalHands: string;
	readonly winRate: string;
	readonly totalProfit: string;
	readonly preflopStats: string;
	readonly sessionInfo: string;
	readonly positionWinRate: string;
}

export interface RankingUiConfig {
	readonly defaultTab: RankingTimeframe;
	readonly defaultMinHands: number;
	readonly tabs: readonly RankingTabOption[];
	readonly minHandsOptions: readonly MinHandsOption[];
}

export interface ConfirmationCopy {
	readonly allInPromptPrefix: string;
	readonly cancelLabel: string;
	readonly confirmLabel: string;
}

export interface UiLabelsConfig {
	readonly common: {
		readonly pot: string;
		readonly blindUnit: string;
		readonly tableSize: string;
		readonly equityBadge: string;
		readonly allIn: string;
		readonly fastFold: string;
		readonly youBadge: string;
		readonly beta: string;
	};
	readonly actions: ActionLabelMap;
	readonly phases: PhaseLabelMap;
	readonly stats: StatsLabelSet;
}

export interface UiConfig {
	readonly app: AppMetadata;
	readonly navigation: readonly NavigationItem[];
	readonly labels: UiLabelsConfig;
	readonly tooltips: {
		readonly equity: TooltipContent;
		readonly blinds: TooltipContent;
	};
	readonly confirmation: ConfirmationCopy;
	readonly cardSizes: {
		readonly hero: CardSizePreset;
		readonly opponent: CardSizePreset;
		readonly community: CardSizePreset;
	};
	readonly seatPositions: readonly SeatPositionClass[];
	readonly playerAvatars: PlayerAvatarMap;
	readonly playerSeatLayout: {
		readonly avatarSizePx: number;
		readonly dealerButtonSizePx: number;
		readonly betChipSizePx: number;
		readonly betChipInnerSizePx: number;
		readonly minNamePlateWidthPx: number;
		readonly namePlatePaddingLeftPx: number;
		readonly namePlatePaddingRightPx: number;
		readonly avatarOverlapPx: number;
		readonly maxNameWidthPx: number;
		readonly stackFontSizePx: number;
		readonly stackUnitFontSizePx: number;
	};
	readonly stackDisplay: StackDisplayThresholds & {
		readonly decimalPlaces: number;
	};
	readonly actionLog: {
		readonly maxEntries: number;
		readonly visibleEntries: number;
		readonly showTimestamps: boolean;
	};
	readonly ranking: RankingUiConfig;
	readonly lobby: {
		readonly subtitle: string;
		readonly formatBadge: string;
		readonly featureCards: readonly {
			readonly icon: string;
			readonly title: string;
			readonly body: string;
		}[];
		readonly topPlayersHeading: string;
		readonly viewAllLabel: string;
		readonly footerNote: string;
		readonly footerLinks: readonly string[];
		readonly statsSample: LobbyStatsSample;
		readonly recentWinnerSamples: readonly RecentWinnerSample[];
	};
}

export interface GradientToken {
	readonly from: string;
	readonly to: string;
}

export interface ActionThemeToken {
	readonly background: string;
	readonly border: string;
	readonly text: string;
	readonly mutedText?: string;
	readonly hoverBackground?: string;
	readonly hoverBorder?: string;
	readonly shadow?: string;
}

export interface SuitThemeToken {
	readonly symbol: string;
	readonly background: GradientToken;
	readonly border: string;
	readonly shadow: string;
}

export interface ThemeConfig {
	readonly backgrounds: {
		readonly app: readonly [string, string, string];
		readonly topBar: string;
		readonly bottomBar: string;
		readonly panel: string;
		readonly overlay: string;
	};
	readonly table: {
		readonly rail: GradientToken;
		readonly felt: readonly [string, string, string];
		readonly border: string;
		readonly innerBorder: string;
		readonly dotPattern: string;
		readonly feltShine: string;
		readonly outerShadow: string;
		readonly innerShadow: string;
	};
	readonly accents: {
		readonly gold: readonly [string, string];
		readonly success: readonly [string, string];
		readonly danger: readonly [string, string];
		readonly info: string;
		readonly neutralText: readonly [string, string];
	};
	readonly actions: {
		readonly buttons: {
			readonly fold: ActionThemeToken;
			readonly check: ActionThemeToken;
			readonly call: ActionThemeToken;
			readonly raise: ActionThemeToken;
			readonly allin: ActionThemeToken;
			readonly fastFold: ActionThemeToken;
		};
		readonly popup: {
			readonly fold: ActionThemeToken;
			readonly check: ActionThemeToken;
			readonly call: ActionThemeToken;
			readonly raise: ActionThemeToken;
			readonly allin: ActionThemeToken;
		};
		readonly logText: {
			readonly fold: string;
			readonly call: string;
			readonly raise: string;
			readonly check: string;
			readonly allin: string;
			readonly info: string;
		};
	};
	readonly actionPanel: {
		readonly neutralButton: ActionThemeToken;
		readonly raiseInput: {
			readonly background: string;
			readonly border: string;
			readonly text: string;
			readonly unitText: string;
			readonly focusBorder: string;
			readonly focusShadow: string;
		};
		readonly confirmationSurface: {
			readonly background: string;
			readonly border: string;
		};
	};
	readonly cards: {
		readonly suits: {
			readonly s: SuitThemeToken;
			readonly h: SuitThemeToken;
			readonly d: SuitThemeToken;
			readonly c: SuitThemeToken;
		};
		readonly back: {
			readonly background: GradientToken;
			readonly border: string;
			readonly overlay: string;
			readonly emblem: string;
		};
	};
	readonly playerSeat: {
		readonly avatar: {
			readonly background: GradientToken;
			readonly heroBorder: string;
			readonly heroShadow: string;
			readonly activeBorder: string;
			readonly activeShadow: string;
			readonly defaultBorder: string;
		};
		readonly namePlate: {
			readonly background: GradientToken;
			readonly activeBorder: string;
			readonly activeShadow: string;
			readonly defaultBorder: string;
		};
		readonly dealerButton: {
			readonly background: GradientToken;
			readonly text: string;
		};
		readonly betChip: {
			readonly background: GradientToken;
			readonly border: string;
			readonly innerBorder: string;
			readonly shadow: string;
		};
	};
	readonly graph: {
		readonly grid: string;
		readonly axis: string;
		readonly zeroLine: string;
		readonly placeholder: string;
		readonly winRate: string;
		readonly fillStart: string;
		readonly fillEnd: string;
		readonly fontMono: string;
		readonly fontSans: string;
	};
	readonly heatmap: {
		readonly unplayed: string;
		readonly positive: readonly string[];
		readonly negative: readonly string[];
		readonly neutral: string;
	};
	readonly phases: PhaseToneMap & Record<GamePhase, string>;
	readonly animation: {
		readonly cardDealMs: number;
		readonly chipDropMs: number;
		readonly actionPopMs: number;
		readonly potGlowMs: number;
		readonly feltShineMs: number;
		readonly logSlideMs: number;
		readonly resultInMs: number;
		readonly slideUpMs: number;
		readonly timerBarMs: number;
	};
}
