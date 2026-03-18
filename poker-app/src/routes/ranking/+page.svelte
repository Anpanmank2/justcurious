<script lang="ts">
	import Header from '$lib/components/Header.svelte';
	import { uiConfig } from '../../config/ui';
	import { gameConfig } from '../../config/game';
	import type { RankingTimeframe } from '../../types/ui';
	import type { RankingSortKey } from '../../types/ranking';
	import { rankingEntries } from '$lib/stores/rankingStore';
	import { sessionData } from '$lib/stores/game';

	let selectedTab = $state<RankingTimeframe>(uiConfig.ranking.defaultTab);
	let minHands = $state(uiConfig.ranking.defaultMinHands);
	let sortKey = $state<RankingSortKey>('bbPer100');
	let sortAsc = $state(false);

	const minimumRankedHands = gameConfig.ranking.minimumHands;

	// Compute tab-specific data
	const tabData = $derived.by(() => {
		const entries = $rankingEntries;
		if (selectedTab === 'session' || selectedTab === 'all') {
			return entries;
		}
		if (selectedTab === 'recent100') {
			// For recent100, we only have overall data — recalculate hero from last 100 hands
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
						totalHands: heroHandsLast100,
						totalProfitBB: Math.round(heroProfitLast100 * 10) / 10,
						bbPer100: heroBbPer100Last100,
					};
				}
				return e;
			}).sort((a, b) => b.bbPer100 - a.bbPer100)
				.map((e, i) => ({ ...e, rankPosition: i + 1 }));
		}
		return entries;
	});

	// Apply sort
	const sortedData = $derived.by(() => {
		const data = [...tabData];
		data.sort((a, b) => {
			const av = a[sortKey];
			const bv = b[sortKey];
			return sortAsc ? av - bv : bv - av;
		});
		return data;
	});

	// Apply min hands filter — entries below minimum show as "collecting"
	const rankedEntries = $derived(
		sortedData.filter((e) => e.totalHands >= minHands && e.totalHands >= minimumRankedHands),
	);
	const collectingEntries = $derived(
		sortedData.filter((e) => e.totalHands < minimumRankedHands && e.totalHands > 0),
	);

	function toggleSort(key: RankingSortKey) {
		if (sortKey === key) {
			sortAsc = !sortAsc;
		} else {
			sortKey = key;
			sortAsc = false;
		}
	}

	function sortIndicator(key: RankingSortKey): string {
		if (sortKey !== key) return '';
		return sortAsc ? ' ▲' : ' ▼';
	}

	function rankChangeDisplay(change: number): { text: string; color: string } {
		if (change > 0) return { text: `▲${change}`, color: 'text-emerald-400' };
		if (change < 0) return { text: `▼${Math.abs(change)}`, color: 'text-red-400' };
		return { text: 'ー', color: 'text-white/20' };
	}
</script>

<Header />

<main class="pt-14 min-h-screen">
	<div class="max-w-4xl mx-auto px-4 py-8">
		<!-- Title -->
		<div class="mb-8">
			<h1 class="text-2xl sm:text-3xl font-black text-white mb-2">ランキング</h1>
			<p class="text-sm text-white/40">Win Rate (bb/100) によるランキング。{minimumRankedHands}ハンド以上プレイしたプレイヤーが対象です。</p>
		</div>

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
						{rankedEntries[1].displayName}
						{#if rankedEntries[1].isHero}<span class="ml-1 text-[9px] bg-emerald-500/20 px-1 py-0.5 rounded text-emerald-400">YOU</span>{/if}
					</p>
					<p class="text-lg font-black font-mono {rankedEntries[1].bbPer100 >= 0 ? 'text-emerald-400' : 'text-red-400'}">
						{rankedEntries[1].bbPer100 > 0 ? '+' : ''}{rankedEntries[1].bbPer100}
					</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{rankedEntries[1].totalHands.toLocaleString()} hands</p>
				</div>
				<!-- 1st place -->
				<div class="bg-gradient-to-b from-yellow-500/10 to-transparent border border-yellow-500/20 rounded-2xl p-4 pt-6 text-center shadow-lg shadow-yellow-500/5
					{rankedEntries[0].isHero ? 'ring-1 ring-emerald-500/30' : ''}">
					<div class="text-4xl mb-2">👑</div>
					<p class="text-base font-bold text-white mb-1">
						{rankedEntries[0].displayName}
						{#if rankedEntries[0].isHero}<span class="ml-1 text-[9px] bg-emerald-500/20 px-1 py-0.5 rounded text-emerald-400">YOU</span>{/if}
					</p>
					<p class="text-2xl font-black font-mono {rankedEntries[0].bbPer100 >= 0 ? 'text-yellow-400' : 'text-red-400'}">
						{rankedEntries[0].bbPer100 > 0 ? '+' : ''}{rankedEntries[0].bbPer100}
					</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{rankedEntries[0].totalHands.toLocaleString()} hands</p>
				</div>
				<!-- 3rd place -->
				<div class="bg-white/[0.03] border border-white/5 rounded-2xl p-4 pt-8 text-center mt-4
					{rankedEntries[2].isHero ? 'ring-1 ring-emerald-500/30' : ''}">
					<div class="text-3xl mb-2">🥉</div>
					<p class="text-sm font-bold text-white mb-1">
						{rankedEntries[2].displayName}
						{#if rankedEntries[2].isHero}<span class="ml-1 text-[9px] bg-emerald-500/20 px-1 py-0.5 rounded text-emerald-400">YOU</span>{/if}
					</p>
					<p class="text-lg font-black font-mono {rankedEntries[2].bbPer100 >= 0 ? 'text-emerald-400' : 'text-red-400'}">
						{rankedEntries[2].bbPer100 > 0 ? '+' : ''}{rankedEntries[2].bbPer100}
					</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{rankedEntries[2].totalHands.toLocaleString()} hands</p>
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
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 cursor-pointer hover:text-white/50 select-none"
							onclick={() => toggleSort('bbPer100')}>
							bb/100{sortIndicator('bbPer100')}
						</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 hidden sm:table-cell cursor-pointer hover:text-white/50 select-none"
							onclick={() => toggleSort('totalHands')}>
							Hands{sortIndicator('totalHands')}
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
										{entry.rankPosition === 1 ? 'text-yellow-400' :
										 entry.rankPosition === 2 ? 'text-gray-300' :
										 entry.rankPosition === 3 ? 'text-amber-600' :
										 'text-white/30'}">
										{entry.rankPosition}
									</span>
									<span class="text-[9px] {rc.color}">{rc.text}</span>
								</div>
							</td>
							<td class="px-4 py-3">
								<span class="text-sm font-semibold {entry.isHero ? 'text-emerald-400' : 'text-white'}">
									{entry.displayName}
									{#if entry.isHero}
										<span class="ml-1 text-[10px] bg-emerald-500/20 px-1.5 py-0.5 rounded text-emerald-400">YOU</span>
									{/if}
								</span>
							</td>
							<td class="px-4 py-3 text-right">
								<span class="text-sm font-mono font-bold {entry.bbPer100 > 0 ? 'text-emerald-400' : entry.bbPer100 < 0 ? 'text-red-400' : 'text-white/40'}">
									{entry.bbPer100 > 0 ? '+' : ''}{entry.bbPer100}
								</span>
								<span class="text-[10px] text-white/20 ml-0.5">bb/100</span>
							</td>
							<td class="px-4 py-3 text-right hidden sm:table-cell">
								<span class="text-sm font-mono text-white/40">{entry.totalHands.toLocaleString()}</span>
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
							<td colspan="6" class="px-4 py-8 text-center text-sm text-white/20">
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
										{entry.displayName}
										{#if entry.isHero}
											<span class="ml-1 text-[9px] bg-emerald-500/20 px-1 py-0.5 rounded text-emerald-400/60">YOU</span>
										{/if}
									</span>
								</td>
								<td class="px-4 py-2.5 text-right">
									<span class="text-xs font-mono text-white/20">{entry.totalHands}/{minimumRankedHands}</span>
								</td>
								<td class="px-4 py-2.5 text-right hidden sm:table-cell" colspan="3">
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
				ランキングは毎ハンド自動更新されます。Win Rate = (獲得bb / ハンド数) × 100 で計算。
				{minimumRankedHands}ハンド以上プレイしたプレイヤーのみが対象です。ヘッダーをタップでソート切替。
			</p>
		</div>
	</div>
</main>
