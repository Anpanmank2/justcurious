import type { ThemeConfig } from '../types/ui';

export const themeConfig = {
	backgrounds: {
		app: ['#0a0a0f', '#12121f', '#0a0a0f'],
		topBar: '#0a0a18',
		bottomBar: '#0a0a18',
		panel: 'rgba(0, 0, 0, 0.65)',
		overlay: 'rgba(0, 0, 0, 0.7)',
	},
	table: {
		rail: {
			from: '#2c2c3a',
			to: '#0f0f18',
		},
		felt: ['#1a6b3c', '#145a30', '#0f4a26'],
		border: '#1a6b3c',
		innerBorder: '#2d9450',
		dotPattern: 'radial-gradient(circle, white 1px, transparent 1px)',
		feltShine: 'radial-gradient(ellipse at 40% 30%, rgba(255,255,255,0.06) 0%, transparent 60%)',
		outerShadow: '0 0 60px rgba(0,0,0,0.8), 0 0 120px rgba(15,15,24,0.5)',
		innerShadow: 'inset 0 4px 30px rgba(0,0,0,0.5)',
	},
	accents: {
		gold: ['#f1c40f', '#d4a30a'],
		success: ['#2ecc71', '#27ae60'],
		danger: ['#E8344E', '#e74c3c'],
		info: '#2DB4E2',
		neutralText: ['#fff', '#aaa'],
	},
	actions: {
		buttons: {
			// OD-12: Fold = dark blue (retreat/subtle)
			fold: {
				background: '#121828',
				border: '#4a6fa5',
				text: '#6b8fc7',
				mutedText: 'rgba(107,143,199,0.5)',
				hoverBackground: '#1a2438',
				hoverBorder: 'rgba(74,111,165,0.4)',
			},
			check: {
				background: '#145a30',
				border: '#2ecc71',
				text: '#2ecc71',
				mutedText: 'rgba(46,204,113,0.6)',
				hoverBackground: '#1a6b3c',
				hoverBorder: 'rgba(46,204,113,0.3)',
			},
			call: {
				background: '#145a30',
				border: '#2ecc71',
				text: '#2ecc71',
				mutedText: 'rgba(46,204,113,0.6)',
				hoverBackground: '#1a6b3c',
				hoverBorder: 'rgba(46,204,113,0.3)',
			},
			// OD-12: Raise = red (aggressive action)
			raise: {
				background: '#3a1520',
				border: '#E8344E',
				text: '#E8344E',
				mutedText: 'rgba(232,52,78,0.4)',
				hoverBackground: '#4a1d2a',
				hoverBorder: 'rgba(232,52,78,0.3)',
				shadow: '0 0 20px rgba(232,52,78,0.15)',
			},
			allin: {
				background: '#E8344E',
				border: '#E8344E',
				text: '#E8344E',
				mutedText: 'rgba(232,52,78,0.8)',
				hoverBackground: 'rgba(232,52,78,0.3)',
				hoverBorder: 'rgba(232,52,78,0.4)',
			},
			fastFold: {
				background: 'rgba(249,115,22,0.1)',
				border: 'rgba(249,115,22,0.15)',
				text: 'rgba(251,146,60,0.9)',
				mutedText: 'rgba(251,146,60,0.7)',
				hoverBackground: 'rgba(249,115,22,0.2)',
				hoverBorder: 'rgba(249,115,22,0.25)',
			},
		},
		popup: {
			// OD-12: fold = blue, raise = red
			fold: {
				background: 'rgba(74,111,165,0.15)',
				border: 'rgba(74,111,165,0.3)',
				text: '#6b8fc7',
			},
			check: {
				background: 'rgba(46,204,113,0.2)',
				border: 'rgba(46,204,113,0.4)',
				text: '#2ecc71',
			},
			call: {
				background: 'rgba(46,204,113,0.2)',
				border: 'rgba(46,204,113,0.4)',
				text: '#2ecc71',
			},
			raise: {
				background: 'rgba(232,52,78,0.2)',
				border: 'rgba(232,52,78,0.4)',
				text: '#E8344E',
			},
			allin: {
				background: 'rgba(232,52,78,0.3)',
				border: 'rgba(232,52,78,0.5)',
				text: '#E8344E',
			},
		},
		logText: {
			fold: 'text-[#6b8fc7]/70',
			call: 'text-[#2ecc71]/70',
			raise: 'text-[#E8344E]/70',
			check: 'text-[#2ecc71]/70',
			allin: 'text-[#E8344E]/90',
			info: 'text-white/40',
		},
	},
	actionPanel: {
		neutralButton: {
			background: 'rgba(255,255,255,0.06)',
			border: 'rgba(255,255,255,0.1)',
			text: 'rgba(255,255,255,0.6)',
			hoverBackground: 'rgba(255,255,255,0.1)',
			hoverBorder: 'rgba(255,255,255,0.12)',
		},
		// OD-12: raise input matches red raise theme
		raiseInput: {
			background: 'rgba(58,21,32,0.8)',
			border: 'rgba(232,52,78,0.3)',
			text: '#E8344E',
			unitText: 'rgba(232,52,78,0.4)',
			focusBorder: 'rgba(232,52,78,0.6)',
			focusShadow: '0 0 12px rgba(232,52,78,0.15)',
		},
		confirmationSurface: {
			background: 'rgba(232,52,78,0.1)',
			border: 'rgba(232,52,78,0.3)',
		},
	},
	cards: {
		suits: {
			s: {
				symbol: '♠',
				background: {
					from: '#3A3D45',
					to: '#2A2D33',
				},
				border: '#1E2025',
				shadow: 'rgba(58,61,69,0.4)',
			},
			h: {
				symbol: '♥',
				background: {
					from: '#D42B4A',
					to: '#B8213D',
				},
				border: '#9A1A30',
				shadow: 'rgba(212,43,74,0.4)',
			},
			d: {
				symbol: '♦',
				background: {
					from: '#2277CC',
					to: '#1A5FAA',
				},
				border: '#14498A',
				shadow: 'rgba(34,119,204,0.4)',
			},
			c: {
				symbol: '♣',
				background: {
					from: '#1EA050',
					to: '#178A42',
				},
				border: '#117035',
				shadow: 'rgba(30,160,80,0.4)',
			},
		},
		back: {
			background: {
				from: '#8B1A1A',
				to: '#5C0E0E',
			},
			border: '#AA3333',
			overlay: 'repeating-conic-gradient(rgba(255,255,255,0.1) 0% 25%, transparent 0% 50%)',
			emblem: '#CC5555',
		},
	},
	playerSeat: {
		avatar: {
			background: {
				from: '#1a1a2e',
				to: '#0f0f1a',
			},
			heroBorder: '#f1c40f',
			heroShadow: '0 0 12px rgba(241,196,15,0.3)',
			activeBorder: '#34d399',
			activeShadow: '0 0 16px rgba(34,197,94,0.3)',
			defaultBorder: 'rgba(255,255,255,0.15)',
		},
		namePlate: {
			background: {
				from: '#1a1a2e',
				to: '#16213e',
			},
			activeBorder: 'rgba(52,211,153,0.5)',
			activeShadow: '0 0 20px rgba(34,197,94,0.15)',
			defaultBorder: 'rgba(255,255,255,0.08)',
		},
		dealerButton: {
			background: {
				from: '#ccc',
				to: '#888',
			},
			text: '#333',
		},
		betChip: {
			background: {
				from: '#f1c40f',
				to: '#d4a30a',
			},
			border: '#e6b800',
			innerBorder: 'rgba(245,212,66,0.5)',
			shadow: '0 2px 8px rgba(241,196,15,0.4)',
		},
	},
	graph: {
		grid: 'rgba(255,255,255,0.05)',
		axis: 'rgba(255,255,255,0.3)',
		zeroLine: 'rgba(255,255,255,0.15)',
		placeholder: 'rgba(255,255,255,0.15)',
		winRate: '#22c55e',
		fillStart: 'rgba(34, 197, 94, 0.15)',
		fillEnd: 'rgba(34, 197, 94, 0)',
		fontMono: 'JetBrains Mono, monospace',
		fontSans: 'Inter, sans-serif',
	},
	heatmap: {
		unplayed: '#2A2A2A',
		positive: ['#14532d', '#166534', '#15803d', '#16a34a', '#22c55e'],
		negative: ['#450a0a', '#7f1d1d', '#991b1b', '#dc2626', '#ef4444'],
		neutral: '#1a1a2e',
	},
	phases: {
		waiting: 'bg-white/10 text-white/50',
		preflop: 'bg-emerald-500/15 text-emerald-400',
		flop: 'bg-sky-500/15 text-sky-400',
		turn: 'bg-violet-500/15 text-violet-400',
		river: 'bg-amber-500/15 text-amber-400',
		showdown: 'bg-yellow-500/15 text-yellow-400',
		finished: 'bg-white/10 text-white/50',
	},
	animation: {
		cardDealMs: 350,
		chipDropMs: 350,
		actionPopMs: 300,
		potGlowMs: 3000,
		feltShineMs: 4000,
		logSlideMs: 300,
		resultInMs: 400,
		slideUpMs: 200,
		timerBarMs: 20000,
	},
} as const satisfies ThemeConfig;
