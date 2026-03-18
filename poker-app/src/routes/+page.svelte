<script lang="ts">
	import Header from '$lib/components/Header.svelte';
	import { APP_METADATA } from '../config/constants';
	import { uiConfig } from '../config/ui';

	const lobbyStats = uiConfig.lobby.statsSample;
	const recentWinners = uiConfig.lobby.recentWinnerSamples;
</script>

<Header />

<main class="pt-14 min-h-screen">
	<!-- Hero Section -->
	<section class="relative overflow-hidden">
		<!-- Background gradient -->
		<div class="absolute inset-0 bg-gradient-to-b from-emerald-950/30 via-transparent to-transparent"></div>
		<div class="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-3xl"></div>

		<div class="relative max-w-7xl mx-auto px-4 py-16 sm:py-24 text-center">
			<!-- Logo mark -->
			<div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-6">
				<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
				<span class="text-xs font-semibold text-emerald-400">{lobbyStats.onlinePlayers.toLocaleString()} players online</span>
			</div>

			<h1 class="text-4xl sm:text-6xl font-black tracking-tight text-white mb-4">
				<span class="text-emerald-400">{APP_METADATA.shortName.toUpperCase()}</span> POKER
			</h1>
			<p class="text-lg sm:text-xl text-white/50 max-w-2xl mx-auto mb-8">
				{uiConfig.lobby.subtitle}<br class="hidden sm:block"/>
				{uiConfig.lobby.formatBadge}
			</p>

			<!-- CTA Buttons -->
			<div class="flex flex-col sm:flex-row items-center justify-center gap-3 mb-12">
				<a
					href="/table"
					class="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/25 hover:shadow-emerald-400/30 active:scale-95 transition-all duration-200"
				>
					♠ ゲームを始める
				</a>
				<a
					href="/ranking"
					class="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-bold text-sm tracking-wide border border-white/10 hover:border-white/20 active:scale-95 transition-all duration-200"
				>
					🏆 ランキングを見る
				</a>
			</div>

			<!-- Live stats cards -->
			<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
				<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
					<p class="text-2xl sm:text-3xl font-black text-white font-mono">{lobbyStats.onlinePlayers.toLocaleString()}</p>
					<p class="text-[11px] text-white/30 mt-1">オンライン</p>
				</div>
				<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
					<p class="text-2xl sm:text-3xl font-black text-white font-mono">{lobbyStats.activeTables.toLocaleString()}</p>
					<p class="text-[11px] text-white/30 mt-1">アクティブテーブル</p>
				</div>
				<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
					<p class="text-2xl sm:text-3xl font-black text-white font-mono">{(lobbyStats.handsToday / 1000).toFixed(0)}k</p>
					<p class="text-[11px] text-white/30 mt-1">本日のハンド数</p>
				</div>
				<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
					<p class="text-2xl sm:text-3xl font-black text-white font-mono">{(lobbyStats.totalUsers / 1000).toFixed(1)}k</p>
					<p class="text-[11px] text-white/30 mt-1">累計ユーザー</p>
				</div>
			</div>
		</div>
	</section>

	<!-- Game Format Section -->
	<section class="max-w-7xl mx-auto px-4 py-16">
		<h2 class="text-2xl font-bold text-white mb-8 text-center">ゲームフォーマット</h2>
		<div class="grid sm:grid-cols-3 gap-4">
			<div class="bg-white/[0.03] border border-white/5 rounded-2xl p-6 hover:border-emerald-500/20 transition-colors">
				<div class="text-3xl mb-3">⚡</div>
				<h3 class="text-lg font-bold text-white mb-2">Fast Fold</h3>
				<p class="text-sm text-white/40 leading-relaxed">フォールドした瞬間に新しいテーブルへ移動。待ち時間ゼロで大量のハンドをこなせます。</p>
			</div>
			<div class="bg-white/[0.03] border border-white/5 rounded-2xl p-6 hover:border-emerald-500/20 transition-colors">
				<div class="text-3xl mb-3">🎯</div>
				<h3 class="text-lg font-bold text-white mb-2">6-Max NLHE</h3>
				<p class="text-sm text-white/40 leading-relaxed">6人制ノーリミットテキサスホールデム。毎ハンド100bb固定スタックで純粋な実力勝負。</p>
			</div>
			<div class="bg-white/[0.03] border border-white/5 rounded-2xl p-6 hover:border-emerald-500/20 transition-colors">
				<div class="text-3xl mb-3">📈</div>
				<h3 class="text-lg font-bold text-white mb-2">Win Rate競争</h3>
				<p class="text-sm text-white/40 leading-relaxed">bb/100でWin Rateを計測。グラフとランキングで自分の実力を可視化できます。</p>
			</div>
		</div>
	</section>

	<!-- Top Players Preview -->
	<section class="max-w-7xl mx-auto px-4 py-16">
		<div class="flex items-center justify-between mb-6">
			<h2 class="text-2xl font-bold text-white">Top Players</h2>
			<a href="/ranking" class="text-xs text-emerald-400 hover:text-emerald-300 font-semibold">全て見る →</a>
		</div>
		<div class="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden">
			<table class="w-full">
				<thead>
					<tr class="border-b border-white/5">
						<th class="text-left text-[11px] text-white/30 font-semibold px-4 py-3">#</th>
						<th class="text-left text-[11px] text-white/30 font-semibold px-4 py-3">Player</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3">Win Rate</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 hidden sm:table-cell">Hands</th>
					</tr>
				</thead>
				<tbody>
					{#each recentWinners as player, i}
						<tr class="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
							<td class="px-4 py-3">
								<span class="text-sm font-bold {i === 0 ? 'text-yellow-400' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-amber-600' : 'text-white/40'}">
									{i + 1}
								</span>
							</td>
							<td class="px-4 py-3">
								<span class="text-sm font-semibold text-white">{player.name}</span>
							</td>
							<td class="px-4 py-3 text-right">
								<span class="text-sm font-mono font-bold text-emerald-400">+{player.winRate}</span>
								<span class="text-[10px] text-white/30 ml-1">bb/100</span>
							</td>
							<td class="px-4 py-3 text-right hidden sm:table-cell">
								<span class="text-sm font-mono text-white/40">{player.hands.toLocaleString()}</span>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<!-- Footer -->
	<footer class="border-t border-white/5 py-8 mt-8">
		<div class="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
			<p class="text-xs text-white/20">Fast Fold Poker - 完全無料・入金なし・換金なし</p>
			<div class="flex items-center gap-4 text-xs text-white/20">
				<span>利用規約</span>
				<span>プライバシー</span>
				<span>お問い合わせ</span>
			</div>
		</div>
	</footer>
</main>
