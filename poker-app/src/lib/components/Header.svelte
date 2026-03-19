<script lang="ts">
	import { page } from '$app/stores';

	const navItems = [
		{ href: '/', label: 'LOBBY', icon: '🏠' },
		{ href: '/table', label: 'PLAY', icon: '♠' },
		{ href: '/ranking', label: 'RANKING', icon: '🏆' },
		{ href: '/stats', label: 'STATS', icon: '📊' },
	];
</script>

<header class="fixed top-0 left-0 right-0 z-50 bg-[#0d0d1a]/95 backdrop-blur-md border-b border-white/5">
	<div class="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
		<!-- Logo -->
		<a href="/" class="flex items-center gap-2 group">
			<span class="text-xl font-black tracking-tighter text-white group-hover:text-emerald-400 transition-colors">
				♠ FAST FOLD
			</span>
			<span class="hidden sm:inline text-[10px] font-mono text-white/30 bg-white/5 px-1.5 py-0.5 rounded">
				BETA
			</span>
		</a>

		<!-- Navigation -->
		<nav class="flex items-center gap-1">
			{#each navItems as item}
				<a
					href={item.href}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200
						{$page.url.pathname === item.href
							? 'bg-emerald-500/15 text-emerald-400 shadow-[0_0_12px_rgba(34,197,94,0.1)]'
							: 'text-white/40 hover:text-white/70 hover:bg-white/5'}"
				>
					<span class="sm:hidden">{item.icon}</span>
					<span class="hidden sm:inline">{item.label}</span>
				</a>
			{/each}
		</nav>

		<!-- User -->
		<div class="flex items-center gap-3">
			<div class="hidden md:flex items-center gap-2 text-xs">
				<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
				<span class="text-white/40">4,127 online</span>
			</div>
			<button class="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-emerald-500/20">
				U
			</button>
		</div>
	</div>
</header>
