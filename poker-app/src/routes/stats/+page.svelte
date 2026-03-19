<script lang="ts">
	import Header from '$lib/components/Header.svelte';
	import WinRateGraph from '$lib/components/WinRateGraph.svelte';
	import { gameConfig } from '../../config/game';
	import { themeConfig } from '../../config/theme';
	import {
		userStats,
		sessionData,
		clearSession,
		handRangeData,
		clearHandRange,
		HAND_RANGE_GRID,
		type HandRangeRecord,
	} from '$lib/stores/game';
	import { handNumber } from '$lib/stores/gameStore';

	let showResetConfirm = $state(false);
	let showRangeResetConfirm = $state(false);
	let selectedCell = $state<{ hand: string; record: HandRangeRecord } | null>(null);

	function handleReset() {
		clearSession();
		showResetConfirm = false;
	}

	function handleRangeReset() {
		clearHandRange();
		showRangeResetConfirm = false;
	}

	const LOW_CONFIDENCE_THRESHOLD = 10;

	function heatmapColor(record: HandRangeRecord | undefined): string {
		if (!record || record.playCount === 0) return themeConfig.heatmap.unplayed;

		const bbPerHand = record.totalProfitBB / record.playCount;
		if (Math.abs(bbPerHand) < 0.05) return themeConfig.heatmap.neutral;

		// Dynamic scale based on all records
		const allRecords = Object.values($handRangeData.records).filter((r) => r.playCount > 0);
		const allBbPerHand = allRecords.map((r) => r.totalProfitBB / r.playCount);
		const maxAbs = Math.max(...allBbPerHand.map(Math.abs), 1);

		const intensity = Math.min(Math.abs(bbPerHand) / maxAbs, 1);
		const idx = Math.min(Math.floor(intensity * 5), 4);

		if (bbPerHand > 0) return themeConfig.heatmap.positive[idx];
		return themeConfig.heatmap.negative[idx];
	}

	function formatBbPerHand(val: number): string {
		return val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2);
	}
</script>

<Header />

<main class="pt-14 min-h-screen">
	<div class="max-w-4xl mx-auto px-4 py-8">
		<!-- Title -->
		<div class="mb-8">
			<h1 class="text-2xl sm:text-3xl font-black text-white mb-2">マイスタッツ</h1>
			<p class="text-sm text-white/40">あなたのプレイ統計と収支グラフ</p>
		</div>

		<!-- Summary cards — 3 cards -->
		<div class="grid grid-cols-3 gap-3 mb-8">
			<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
				<p class="text-[11px] text-white/30 mb-1">Total Hands</p>
				<p class="text-xl font-black font-mono text-white">{$userStats.totalHands.toLocaleString()}</p>
			</div>
			<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
				<p class="text-[11px] text-white/30 mb-1">Win Rate</p>
				<p class="text-xl font-black font-mono {$userStats.winRate > 0 ? 'text-emerald-400' : $userStats.winRate < 0 ? 'text-red-400' : 'text-white/40'}">
					{$userStats.winRate > 0 ? '+' : ''}{$userStats.winRate}
				</p>
				<p class="text-[10px] text-white/20" title="100ハンドあたりの獲得ビッグブラインド数">bb/100</p>
			</div>
			<div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
				<p class="text-[11px] text-white/30 mb-1">Total Profit</p>
				<p class="text-xl font-black font-mono {$userStats.profit > 0 ? 'text-emerald-400' : $userStats.profit < 0 ? 'text-red-400' : 'text-white/40'}">
					{$userStats.profit > 0 ? '+' : ''}{$userStats.profit.toLocaleString()}
				</p>
				<p class="text-[10px] text-white/20">bb</p>
			</div>
		</div>

		<!-- Win Rate Graph -->
		<div class="bg-white/[0.02] border border-white/5 rounded-2xl p-4 sm:p-6 mb-8">
			<div class="flex items-center justify-between mb-4">
				<h2 class="text-base font-bold text-white">収支グラフ</h2>
				<div class="flex items-center gap-1.5">
					<span class="w-3 h-0.5 bg-emerald-500 rounded"></span>
					<span class="text-[10px] text-white/40">累積収支</span>
				</div>
			</div>
			<div class="h-[250px] sm:h-[350px]">
				<WinRateGraph />
			</div>
		</div>

		<!-- Pre-Flop Stats -->
		<div class="bg-white/[0.02] border border-white/5 rounded-2xl p-5 mb-4">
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

		<!-- Position stats — expanded -->
		<div class="bg-white/[0.02] border border-white/5 rounded-2xl p-5 mb-4">
			<h3 class="text-sm font-bold text-white mb-4">ポジション別スタッツ</h3>
			<div class="grid grid-cols-3 sm:grid-cols-6 gap-2">
				{#each $userStats.positionStats as stat}
					{@const lowConfidence = stat.hands < LOW_CONFIDENCE_THRESHOLD}
					<div class="bg-white/[0.03] rounded-xl p-3 text-center {lowConfidence ? 'opacity-50' : ''}">
						<p class="text-[10px] text-white/30 mb-1 font-bold">{stat.position}</p>
						<p class="text-[9px] text-white/20 mb-1">{stat.hands}h</p>
						<p class="text-sm font-mono font-bold {stat.winRate > 0 ? 'text-emerald-400' : stat.winRate < 0 ? 'text-red-400' : 'text-white/40'} mb-2">
							{stat.hands > 0 ? `${stat.winRate > 0 ? '+' : ''}${stat.winRate}` : '—'}
						</p>
						<div class="space-y-0.5 text-[9px] font-mono text-white/50">
							<p>VPIP:{stat.vpip}%</p>
							<p>PFR:{stat.pfr}%</p>
							<p>3-Bet:{stat.threeBet}%</p>
						</div>
					</div>
				{/each}
			</div>
			<p class="text-[9px] text-white/15 mt-2">bb/hand (色: +緑 / -赤) | {LOW_CONFIDENCE_THRESHOLD}h未満は半透明</p>
		</div>

		<!-- Hand Range Heatmap -->
		<div class="bg-white/[0.02] border border-white/5 rounded-2xl p-4 sm:p-5 mb-4">
			<div class="flex items-center justify-between mb-4">
				<h3 class="text-sm font-bold text-white">ハンドレンジ損益ヒートマップ</h3>
				{#if showRangeResetConfirm}
					<div class="flex items-center gap-2">
						<span class="text-[10px] text-red-400">リセット？</span>
						<button onclick={handleRangeReset} class="px-2 py-0.5 text-[10px] font-bold rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">OK</button>
						<button onclick={() => showRangeResetConfirm = false} class="px-2 py-0.5 text-[10px] font-bold rounded bg-white/5 text-white/40 hover:bg-white/10 transition-colors">戻る</button>
					</div>
				{:else}
					<button onclick={() => showRangeResetConfirm = true} class="text-[10px] text-white/15 hover:text-white/30 transition-colors">リセット</button>
				{/if}
			</div>

			<!-- 13x13 Grid -->
			<div class="overflow-x-auto">
				<div class="grid gap-[1px] min-w-[340px]" style="grid-template-columns: repeat(13, 1fr);">
					{#each HAND_RANGE_GRID as row, ri}
						{#each row as hand, ci}
							{@const record = $handRangeData.records[hand]}
							{@const bgColor = heatmapColor(record)}
							{@const hasData = record && record.playCount > 0}
							<button
								class="aspect-square flex flex-col items-center justify-center rounded-[3px] text-[8px] sm:text-[9px] font-mono leading-tight transition-transform hover:scale-110 hover:z-10 relative {ri === ci ? 'ring-1 ring-white/10' : ''}"
								style="background-color: {bgColor};"
								onclick={() => {
									if (hasData) {
										selectedCell = selectedCell?.hand === hand ? null : { hand, record };
									}
								}}
							>
								<span class="{hasData ? 'text-white/90' : 'text-white/20'} font-bold">{hand}</span>
								{#if hasData}
									<span class="text-white/40 text-[6px] sm:text-[7px]">{record.playCount}</span>
								{/if}
							</button>
						{/each}
					{/each}
				</div>
			</div>

			<!-- Popover for selected cell -->
			{#if selectedCell}
				{@const bbPerHand = selectedCell.record.totalProfitBB / selectedCell.record.playCount}
				<div class="mt-3 bg-white/[0.05] border border-white/10 rounded-xl p-3 flex items-center justify-between">
					<div>
						<span class="text-sm font-mono font-bold text-white">{selectedCell.hand}</span>
					</div>
					<div class="flex items-center gap-4 text-xs font-mono">
						<div class="text-center">
							<p class="text-white/30 text-[9px]">累計損益</p>
							<p class="{selectedCell.record.totalProfitBB >= 0 ? 'text-emerald-400' : 'text-red-400'}">
								{formatBbPerHand(selectedCell.record.totalProfitBB)} bb
							</p>
						</div>
						<div class="text-center">
							<p class="text-white/30 text-[9px]">プレイ回数</p>
							<p class="text-white/70">{selectedCell.record.playCount}回</p>
						</div>
						<div class="text-center">
							<p class="text-white/30 text-[9px]">bb/hand</p>
							<p class="{bbPerHand >= 0 ? 'text-emerald-400' : 'text-red-400'}">
								{formatBbPerHand(bbPerHand)}
							</p>
						</div>
					</div>
					<button onclick={() => selectedCell = null} class="text-white/20 hover:text-white/50 text-sm ml-2">✕</button>
				</div>
			{/if}

			<!-- Legend -->
			<div class="flex items-center justify-center gap-3 mt-3">
				<span class="text-[8px] text-white/20">損失</span>
				<div class="flex gap-[1px]">
					{#each themeConfig.heatmap.negative as color}
						<div class="w-3 h-2 rounded-sm" style="background-color: {color};"></div>
					{/each}
					<div class="w-3 h-2 rounded-sm" style="background-color: {themeConfig.heatmap.neutral};"></div>
					{#each themeConfig.heatmap.positive as color}
						<div class="w-3 h-2 rounded-sm" style="background-color: {color};"></div>
					{/each}
				</div>
				<span class="text-[8px] text-white/20">利益</span>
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
				<div class="pt-2 border-t border-white/5">
					{#if showResetConfirm}
						<div class="flex flex-col gap-2">
							<span class="text-[11px] text-red-400">統計とランキングをリセットしますか？</span>
							<p class="text-[10px] text-white/20">ランキングもリセットされます（ハンドレンジデータは保持）</p>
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
</main>
