<script lang="ts">
	import Header from '$lib/components/Header.svelte';
	import WinRateGraph from '$lib/components/WinRateGraph.svelte';
	import { gameConfig } from '../../config/game';
	import { userStats, sessionData, clearSession } from '$lib/stores/game';
	import { handNumber } from '$lib/stores/gameStore';

	let showResetConfirm = $state(false);

	function handleReset() {
		clearSession();
		showResetConfirm = false;
	}
</script>

<Header />

<main class="pt-14 min-h-screen">
	<div class="max-w-4xl mx-auto px-4 py-8">
		<!-- Title -->
		<div class="mb-8">
			<h1 class="text-2xl sm:text-3xl font-black text-white mb-2">📊 マイスタッツ</h1>
			<p class="text-sm text-white/40">あなたのプレイ統計と収支グラフ</p>
		</div>

		<!-- Summary cards -->
		<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
			<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
				<p class="text-[11px] text-white/30 mb-1">Total Hands</p>
				<p class="text-xl font-black font-mono text-white">{$userStats.totalHands.toLocaleString()}</p>
			</div>
			<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
				<p class="text-[11px] text-white/30 mb-1">Win Rate</p>
				<p class="text-xl font-black font-mono {$userStats.winRate > 0 ? 'text-emerald-400' : 'text-red-400'}">
					{$userStats.winRate > 0 ? '+' : ''}{$userStats.winRate}
				</p>
				<p class="text-[10px] text-white/20">bb/100</p>
			</div>
			<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
				<p class="text-[11px] text-white/30 mb-1">EV Win Rate</p>
				<p class="text-xl font-black font-mono text-yellow-400">
					{$userStats.evWinRate > 0 ? '+' : ''}{$userStats.evWinRate}
				</p>
				<p class="text-[10px] text-white/20">bb/100</p>
			</div>
			<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
				<p class="text-[11px] text-white/30 mb-1">Total Profit</p>
				<p class="text-xl font-black font-mono {$userStats.profit > 0 ? 'text-emerald-400' : 'text-red-400'}">
					{$userStats.profit > 0 ? '+' : ''}{$userStats.profit.toLocaleString()}
				</p>
				<p class="text-[10px] text-white/20">bb</p>
			</div>
		</div>

		<!-- Win Rate Graph -->
		<div class="bg-white/[0.02] border border-white/5 rounded-2xl p-4 sm:p-6 mb-8">
			<div class="flex items-center justify-between mb-4">
				<h2 class="text-base font-bold text-white">収支グラフ</h2>
				<div class="flex items-center gap-4">
					<div class="flex items-center gap-1.5">
						<span class="w-3 h-0.5 bg-emerald-500 rounded"></span>
						<span class="text-[10px] text-white/40">Win Rate</span>
					</div>
					<div class="flex items-center gap-1.5">
						<span class="w-3 h-0.5 bg-yellow-400 rounded"></span>
						<span class="text-[10px] text-white/40">EV</span>
					</div>
				</div>
			</div>
			<div class="h-[250px] sm:h-[350px]">
				<WinRateGraph />
			</div>
		</div>

		<!-- Detailed stats -->
		<div class="grid sm:grid-cols-2 gap-4">
			<!-- Pre-flop stats -->
			<div class="bg-white/[0.02] border border-white/5 rounded-2xl p-5">
				<h3 class="text-sm font-bold text-white mb-4">Pre-Flop Stats</h3>
				<div class="space-y-3">
					<div class="flex items-center justify-between">
						<span class="text-xs text-white/40">VPIP</span>
						<div class="flex items-center gap-2">
							<div class="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
								<div class="h-full bg-sky-500 rounded-full" style="width: {$userStats.vpip}%"></div>
							</div>
							<span class="text-xs font-mono text-white/70 w-10 text-right">{$userStats.vpip}%</span>
						</div>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-xs text-white/40">PFR</span>
						<div class="flex items-center gap-2">
							<div class="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
								<div class="h-full bg-violet-500 rounded-full" style="width: {$userStats.pfr}%"></div>
							</div>
							<span class="text-xs font-mono text-white/70 w-10 text-right">{$userStats.pfr}%</span>
						</div>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-xs text-white/40">3-Bet</span>
						<div class="flex items-center gap-2">
							<div class="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
								<div class="h-full bg-amber-500 rounded-full" style="width: {$userStats.threeBet * 3}%"></div>
							</div>
							<span class="text-xs font-mono text-white/70 w-10 text-right">{$userStats.threeBet}%</span>
						</div>
					</div>
				</div>
			</div>

			<!-- Session info -->
			<div class="bg-white/[0.02] border border-white/5 rounded-2xl p-5">
				<h3 class="text-sm font-bold text-white mb-4">セッション情報</h3>
				<div class="space-y-3">
					<div class="flex items-center justify-between">
						<span class="text-xs text-white/40">セッション収支</span>
						<span class="text-xs font-mono {$userStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}">
							{$userStats.profit >= 0 ? '+' : ''}{$userStats.profit} bb ({$userStats.totalHands} hands)
						</span>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-xs text-white/40">セッション Win Rate</span>
						<span class="text-xs font-mono {$userStats.winRate >= 0 ? 'text-emerald-400' : 'text-red-400'}">
							{$userStats.winRate >= 0 ? '+' : ''}{$userStats.winRate} bb/100
						</span>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-xs text-white/40">ハンド番号</span>
						<span class="text-xs font-mono text-white/70">#{$handNumber}</span>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-xs text-white/40">フォーマット</span>
						<span class="text-xs font-mono text-white/70">{gameConfig.labels.formatSummary}</span>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-xs text-white/40">スタック</span>
						<span class="text-xs font-mono text-white/70">100bb固定（毎ハンドリセット）</span>
					</div>
					<div class="pt-2 border-t border-white/5">
						{#if showResetConfirm}
							<div class="flex flex-col gap-2">
								<span class="text-[11px] text-red-400">統計とランキングをリセットしますか？</span>
								<p class="text-[10px] text-white/20">ランキングもリセットされます</p>
								<div class="flex gap-2 justify-end">
									<button onclick={handleReset} class="px-3 py-1 text-[11px] font-bold rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">リセット</button>
									<button onclick={() => showResetConfirm = false} class="px-3 py-1 text-[11px] font-bold rounded-lg bg-white/5 text-white/40 hover:bg-white/10 transition-colors">キャンセル</button>
								</div>
							</div>
						{:else}
							<button onclick={() => showResetConfirm = true} class="text-[11px] text-white/20 hover:text-white/40 transition-colors">セッションをリセット</button>
						{/if}
					</div>
				</div>
			</div>
		</div>

		<!-- Position stats -->
		<div class="mt-4 bg-white/[0.02] border border-white/5 rounded-2xl p-5">
			<h3 class="text-sm font-bold text-white mb-4">ポジション別 Win Rate</h3>
			<div class="grid grid-cols-3 sm:grid-cols-6 gap-2">
				{#each $userStats.positionStats as stat}
					<div class="bg-white/[0.03] rounded-xl p-3 text-center">
						<p class="text-[10px] text-white/30 mb-1">{stat.position}</p>
						<p class="text-sm font-mono font-bold {stat.winRate > 0 ? 'text-emerald-400' : stat.winRate < 0 ? 'text-red-400' : 'text-white/40'}">
							{stat.hands > 0 ? `${stat.winRate > 0 ? '+' : ''}${stat.winRate}` : '—'}
						</p>
						<p class="text-[9px] text-white/20 mt-0.5">{stat.hands}h</p>
					</div>
				{/each}
			</div>
		</div>
	</div>
</main>
