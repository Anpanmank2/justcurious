<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '$lib/components/Header.svelte';
	import { uiConfig } from '../../config/ui';
	import { gameConfig } from '../../config/game';
	import type { RankingTimeframe } from '../../types/ui';
	import { leagueRanking, resetLeague, refreshRanking } from '$lib/stores/leagueStore';
	import { sessionData } from '$lib/stores/game';

	// Generate initial ranking on page load if empty
	onMount(() => {
		if ($leagueRanking.length === 0) {
			const records = $sessionData.records;
			const totalHands = records.length;
			const vpipCount = records.filter((r) => r.voluntaryPut).length;
			const pfrCount = records.filter((r) => r.preflopRaise).length;
			refreshRanking({
				totalHands,
				totalProfitBB: $sessionData.cumulativeProfit,
				vpip: totalHands > 0 ? Math.round((vpipCount / totalHands) * 100 * 10) / 10 : 0,
				pfr: totalHands > 0 ? Math.round((pfrCount / totalHands) * 100 * 10) / 10 : 0,
			});
		}
	});

	type SortKey = 'bbPer100' | 'handsPlayed' | 'vpip' | 'pfr';

	let selectedTab = $state<RankingTimeframe>(uiConfig.ranking.defaultTab);
	let minHands = $state(uiConfig.ranking.defaultMinHands);
	let sortKey = $state<SortKey>('bbPer100');
	let sortAsc = $state(false);
	let showResetConfirm = $state(false);

	const minimumRankedHands = gameConfig.ranking.minimumHands;

	// Compute tab-specific data from league ranking
	const tabData = $derived.by(() => {
		const entries = $leagueRanking;
		if (selectedTab === 'session' || selectedTab === 'all') {
			return entries;
		}
		if (selectedTab === 'recent100') {
			// Recalculate hero from last 100 hands
			const records = $sessionData.records;
			const last100 = records.slice(-100);
			if (last100.length === 0) return entries;

			const heroProfitLast100 = last100.reduce((sum, r) => sum + r.profit, 0);
			const heroHandsLast100 = last100.length;
			const heroBbPer100Last100 = Math.round((heroProfitLast100 / heroHandsLast100) * 100 * 10) / 10;

			return entries.map((e) => {
				if (e.isHero) {
					return {
						...e,
						handsPlayed: heroHandsLast100,
						totalProfitBB: Math.round(heroProfitLast100 * 10) / 10,
						bbPer100: heroBbPer100Last100,
					};
				}
				return e;
			}).sort((a, b) => b.bbPer100 - a.bbPer100)
				.map((e, i) => ({ ...e, rank: i + 1 }));
		}
		return entries;
	});

	// Apply sort
	const sortedData = $derived.by(() => {
		const data = [...tabData];
		data.sort((a, b) => {
			const av = a[sortKey] as number;
			const bv = b[sortKey] as number;
			return sortAsc ? av - bv : bv - av;
		});
		return data;
	});

	// Apply min hands filter
	const rankedEntries = $derived(
		sortedData.filter((e) => e.handsPlayed >= minHands && e.handsPlayed >= minimumRankedHands),
	);
	const collectingEntries = $derived(
		sortedData.filter((e) => e.handsPlayed < minimumRankedHands && e.handsPlayed > 0),
	);

	function toggleSort(key: SortKey) {
		if (sortKey === key) {
			sortAsc = !sortAsc;
		} else {
			sortKey = key;
			sortAsc = false;
		}
	}

	function sortIndicator(key: SortKey): string {
		if (sortKey !== key) return '';
		return sortAsc ? ' ▲' : ' ▼';
	}

	function rankChangeDisplay(change: number): { text: string; color: string } {
		if (change > 0) return { text: `▲${change}`, color: 'text-emerald-400' };
		if (change < 0) return { text: `▼${Math.abs(change)}`, color: 'text-red-400' };
		return { text: 'ー', color: 'text-white/20' };
	}

	function tierBadgeColor(tier: string): string {
		if (tier === 'Advanced') return 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20';
		if (tier === 'Intermediate') return 'bg-sky-500/15 text-sky-400 border-sky-500/20';
		if (tier === 'Beginner') return 'bg-white/5 text-white/40 border-white/10';
		return '';
	}

	function handleResetLeague() {
		resetLeague();
		showResetConfirm = false;
	}
</script>

<Header />

<main class="pt-14 min-h-screen">
	<div class="max-w-4xl mx-auto px-4 py-8">
		<!-- Title -->
		<div class="mb-8">
			<div class="flex items-center justify-between">
				<div>
					<h1 class="text-2xl sm:text-3xl font-black text-white mb-2">ランキング</h1>
					<p class="text-sm text-white/40">
						101人リーグ — Win Rate (bb/100) によるランキング
					</p>
				</div>
				<button
					onclick={() => showResetConfirm = true}
					class="px-3 py-1.5 text-[10px] font-semibold rounded-lg bg-white/[0.03] border border-white/10 text-white/30 hover:text-red-400 hover:border-red-500/20 transition-colors"
				>
					リーグリセット
				</button>
			</div>
		</div>

		<!-- Reset confirmation dialog -->
		{#if showResetConfirm}
			<div class="mb-6 p-4 rounded-xl bg-red-500/5 border border-red-500/20">
				<p class="text-sm text-red-400 font-semibold mb-2">リーグをリセットしますか？</p>
				<p class="text-xs text-white/40 mb-3">CPU100人の成績がゼロに戻ります。あなたの成績はリセットされません。</p>
				<div class="flex gap-2">
					<button
						onclick={handleResetLeague}
						class="px-4 py-1.5 text-xs font-semibold rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
					>
						リセットする
					</button>
					<button
						onclick={() => showResetConfirm = false}
						class="px-4 py-1.5 text-xs font-semibold rounded-lg bg-white/[0.03] text-white/40 hover:text-white/60 transition-colors"
					>
						キャンセル
					</button>
				</div>
			</div>
		{/if}

		<!-- Controls -->
		<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
			<!-- Tab switcher -->
			<div class="flex items-center gap-1 bg-white/[0.03] border border-white/5 rounded-xl p-1">
				{#each uiConfig.ranking.tabs as tab}
					<button
						onclick={() => selectedTab = tab.id}
						class="px-4 py-1.5 rounded-lg text-xs font-semibold transition-all
							{selectedTab === tab.id
								? 'bg-emerald-500/15 text-emerald-400'
								: 'text-white/40 hover:text-white/60'}"
					>
						{tab.label}
					</button>
				{/each}
			</div>

			<!-- Min hands filter -->
			<div class="flex items-center gap-2">
				<span class="text-[11px] text-white/30">最低ハンド数:</span>
				<select
					bind:value={minHands}
					class="bg-white/[0.03] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white/70 focus:outline-none focus:border-emerald-500/40"
				>
					{#each uiConfig.ranking.minHandsOptions as option}
						<option value={option.value}>{option.label}</option>
					{/each}
				</select>
			</div>
		</div>

		<!-- Top 3 podium -->
		{#if rankedEntries.length >= 3}
			<div class="grid grid-cols-3 gap-3 mb-8">
				<!-- 2nd place -->
				<div class="bg-white/[0.03] border border-white/5 rounded-2xl p-4 pt-8 text-center mt-4
					{rankedEntries[1].isHero ? 'ring-1 ring-emerald-500/30' : ''}">
					<div class="text-3xl mb-2">🥈</div>
					<p class="text-sm font-bold text-white mb-1">
						{rankedEntries[1].isHero ? '★ ' : ''}{rankedEntries[1].displayName}
						{#if rankedEntries[1].isHero}<span class="ml-1 text-[9px] bg-emerald-500/20 px-1 py-0.5 rounded text-emerald-400">YOU</span>{/if}
					</p>
					{#if rankedEntries[1].tier}
						<span class="inline-block text-[9px] px-1.5 py-0.5 rounded border {tierBadgeColor(rankedEntries[1].tier)} mb-1">{rankedEntries[1].clusterCode}</span>
					{/if}
					<p class="text-lg font-black font-mono {rankedEntries[1].bbPer100 >= 0 ? 'text-emerald-400' : 'text-red-400'}">
						{rankedEntries[1].bbPer100 > 0 ? '+' : ''}{rankedEntries[1].bbPer100}
					</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{rankedEntries[1].handsPlayed.toLocaleString()} hands</p>
				</div>
				<!-- 1st place -->
				<div class="bg-gradient-to-b from-yellow-500/10 to-transparent border border-yellow-500/20 rounded-2xl p-4 pt-6 text-center shadow-lg shadow-yellow-500/5
					{rankedEntries[0].isHero ? 'ring-1 ring-emerald-500/30' : ''}">
					<div class="text-4xl mb-2">👑</div>
					<p class="text-base font-bold text-white mb-1">
						{rankedEntries[0].isHero ? '★ ' : ''}{rankedEntries[0].displayName}
						{#if rankedEntries[0].isHero}<span class="ml-1 text-[9px] bg-emerald-500/20 px-1 py-0.5 rounded text-emerald-400">YOU</span>{/if}
					</p>
					{#if rankedEntries[0].tier}
						<span class="inline-block text-[9px] px-1.5 py-0.5 rounded border {tierBadgeColor(rankedEntries[0].tier)} mb-1">{rankedEntries[0].clusterCode}</span>
					{/if}
					<p class="text-2xl font-black font-mono {rankedEntries[0].bbPer100 >= 0 ? 'text-yellow-400' : 'text-red-400'}">
						{rankedEntries[0].bbPer100 > 0 ? '+' : ''}{rankedEntries[0].bbPer100}
					</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{rankedEntries[0].handsPlayed.toLocaleString()} hands</p>
				</div>
				<!-- 3rd place -->
				<div class="bg-white/[0.03] border border-white/5 rounded-2xl p-4 pt-8 text-center mt-4
					{rankedEntries[2].isHero ? 'ring-1 ring-emerald-500/30' : ''}">
					<div class="text-3xl mb-2">🥉</div>
					<p class="text-sm font-bold text-white mb-1">
						{rankedEntries[2].isHero ? '★ ' : ''}{rankedEntries[2].displayName}
						{#if rankedEntries[2].isHero}<span class="ml-1 text-[9px] bg-emerald-500/20 px-1 py-0.5 rounded text-emerald-400">YOU</span>{/if}
					</p>
					{#if rankedEntries[2].tier}
						<span class="inline-block text-[9px] px-1.5 py-0.5 rounded border {tierBadgeColor(rankedEntries[2].tier)} mb-1">{rankedEntries[2].clusterCode}</span>
					{/if}
					<p class="text-lg font-black font-mono {rankedEntries[2].bbPer100 >= 0 ? 'text-emerald-400' : 'text-red-400'}">
						{rankedEntries[2].bbPer100 > 0 ? '+' : ''}{rankedEntries[2].bbPer100}
					</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{rankedEntries[2].handsPlayed.toLocaleString()} hands</p>
				</div>
			</div>
		{/if}

		<!-- Full ranking table -->
		<div class="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden">
			<table class="w-full">
				<thead>
					<tr class="border-b border-white/5">
						<th class="text-left text-[11px] text-white/30 font-semibold px-4 py-3 w-16">#</th>
						<th class="text-left text-[11px] text-white/30 font-semibold px-4 py-3">Player</th>
						<th class="text-center text-[11px] text-white/30 font-semibold px-2 py-3 hidden sm:table-cell w-20">Tier</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 cursor-pointer hover:text-white/50 select-none"
							onclick={() => toggleSort('bbPer100')}>
							bb/100{sortIndicator('bbPer100')}
						</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 hidden sm:table-cell cursor-pointer hover:text-white/50 select-none"
							onclick={() => toggleSort('handsPlayed')}>
							Hands{sortIndicator('handsPlayed')}
						</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 hidden sm:table-cell cursor-pointer hover:text-white/50 select-none"
							onclick={() => toggleSort('vpip')}>
							VPIP{sortIndicator('vpip')}
						</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 hidden sm:table-cell cursor-pointer hover:text-white/50 select-none"
							onclick={() => toggleSort('pfr')}>
							PFR{sortIndicator('pfr')}
						</th>
					</tr>
				</thead>
				<tbody>
					{#each rankedEntries as entry}
						{@const rc = rankChangeDisplay(entry.rankChange)}
						<tr
							class="border-b border-white/[0.03] transition-colors
								{entry.isHero
									? 'bg-emerald-500/5 hover:bg-emerald-500/10'
									: 'hover:bg-white/[0.02]'}"
						>
							<td class="px-4 py-3">
								<div class="flex items-center gap-1.5">
									<span class="text-sm font-bold
										{entry.rank === 1 ? 'text-yellow-400' :
										 entry.rank === 2 ? 'text-gray-300' :
										 entry.rank === 3 ? 'text-amber-600' :
										 'text-white/30'}">
										{entry.rank}
									</span>
									<span class="text-[9px] {rc.color}">{rc.text}</span>
								</div>
							</td>
							<td class="px-4 py-3">
								<span class="text-sm font-semibold {entry.isHero ? 'text-emerald-400' : 'text-white'}">
									{entry.isHero ? '★ ' : ''}{entry.displayName}
									{#if entry.isHero}
										<span class="ml-1 text-[10px] bg-emerald-500/20 px-1.5 py-0.5 rounded text-emerald-400">YOU</span>
									{/if}
								</span>
							</td>
							<td class="px-2 py-3 text-center hidden sm:table-cell">
								{#if entry.tier}
									<span class="inline-block text-[9px] px-1.5 py-0.5 rounded border {tierBadgeColor(entry.tier)}">{entry.clusterCode}</span>
								{:else}
									<span class="text-[9px] text-white/20">ー</span>
								{/if}
							</td>
							<td class="px-4 py-3 text-right">
								<span class="text-sm font-mono font-bold {entry.bbPer100 > 0 ? 'text-emerald-400' : entry.bbPer100 < 0 ? 'text-red-400' : 'text-white/40'}">
									{entry.bbPer100 > 0 ? '+' : ''}{entry.bbPer100}
								</span>
								<span class="text-[10px] text-white/20 ml-0.5">bb/100</span>
							</td>
							<td class="px-4 py-3 text-right hidden sm:table-cell">
								<span class="text-sm font-mono text-white/40">{entry.handsPlayed.toLocaleString()}</span>
							</td>
							<td class="px-4 py-3 text-right hidden sm:table-cell">
								<span class="text-sm font-mono text-white/40">{entry.vpip}%</span>
							</td>
							<td class="px-4 py-3 text-right hidden sm:table-cell">
								<span class="text-sm font-mono text-white/40">{entry.pfr}%</span>
							</td>
						</tr>
					{/each}
					{#if rankedEntries.length === 0 && collectingEntries.length === 0}
						<tr>
							<td colspan="7" class="px-4 py-8 text-center text-sm text-white/20">
								ランキングデータがありません。プレイを開始してください。
							</td>
						</tr>
					{/if}
				</tbody>
			</table>
		</div>

		<!-- Collecting entries (below minimum hands) -->
		{#if collectingEntries.length > 0}
			<div class="mt-4 bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden">
				<div class="px-4 py-2.5 border-b border-white/5">
					<p class="text-[11px] text-white/30 font-semibold">集計中... ({minimumRankedHands}ハンド未満)</p>
					<p class="text-[10px] text-white/20 mt-0.5">{minimumRankedHands}ハンドプレイすると正式ランキングに参加できます</p>
				</div>
				<table class="w-full">
					<tbody>
						{#each collectingEntries as entry}
							<tr class="border-b border-white/[0.03] opacity-50
								{entry.isHero ? 'bg-emerald-500/5' : ''}">
								<td class="px-4 py-2.5 w-16">
									<span class="text-xs text-white/20">ー</span>
								</td>
								<td class="px-4 py-2.5">
									<span class="text-xs font-semibold {entry.isHero ? 'text-emerald-400/60' : 'text-white/40'}">
										{entry.isHero ? '★ ' : ''}{entry.displayName}
										{#if entry.isHero}
											<span class="ml-1 text-[9px] bg-emerald-500/20 px-1 py-0.5 rounded text-emerald-400/60">YOU</span>
										{/if}
									</span>
								</td>
								<td class="px-4 py-2.5 text-right">
									<span class="text-xs font-mono text-white/20">{entry.handsPlayed}/{minimumRankedHands}</span>
								</td>
								<td class="px-4 py-2.5 text-right hidden sm:table-cell" colspan="4">
									<span class="text-xs text-white/20">集計中...</span>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}

		<!-- Info note -->
		<div class="mt-6 p-4 rounded-xl bg-white/[0.02] border border-white/5">
			<p class="text-[11px] text-white/30 leading-relaxed">
				<span class="text-white/40 font-semibold">bb/100とは？</span> 100ハンドあたりの獲得ビッグブラインド数です。プラスなら勝ち越し、マイナスなら負け越し。
			</p>
			<p class="text-[11px] text-white/30 leading-relaxed mt-1">
				あなたのハンド完了ごとにCPUリーグが進行し、ランキングがリアルタイム更新されます。101人の中で自分の順位を競いましょう。
			</p>
		</div>
	</div>
</main>
