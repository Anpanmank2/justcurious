<script lang="ts">
	import Header from '$lib/components/Header.svelte';
	import { uiConfig } from '../../config/ui';
	import type { RankingTimeframe } from '../../types/ui';
	import { rankingData } from '$lib/stores/game';

	let selectedTab = $state<RankingTimeframe>(uiConfig.ranking.defaultTab);
	let minHands = $state(uiConfig.ranking.defaultMinHands);

	const filteredData = $derived(
		$rankingData.filter(entry => entry.hands >= minHands)
	);
</script>

<Header />

<main class="pt-14 min-h-screen">
	<div class="max-w-4xl mx-auto px-4 py-8">
		<!-- Title -->
		<div class="mb-8">
			<h1 class="text-2xl sm:text-3xl font-black text-white mb-2">🏆 ランキング</h1>
			<p class="text-sm text-white/40">Win Rate (bb/100) によるランキング。最低ハンド数の条件を満たしたプレイヤーが対象です。</p>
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
		{#if filteredData.length >= 3}
			<div class="grid grid-cols-3 gap-3 mb-8">
				<!-- 2nd place -->
				<div class="bg-white/[0.03] border border-white/5 rounded-2xl p-4 pt-8 text-center mt-4">
					<div class="text-3xl mb-2">🥈</div>
					<p class="text-sm font-bold text-white mb-1">{filteredData[1].name}</p>
					<p class="text-lg font-black font-mono text-emerald-400">+{filteredData[1].winRate}</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{filteredData[1].hands.toLocaleString()} hands</p>
				</div>
				<!-- 1st place -->
				<div class="bg-gradient-to-b from-yellow-500/10 to-transparent border border-yellow-500/20 rounded-2xl p-4 pt-6 text-center shadow-lg shadow-yellow-500/5">
					<div class="text-4xl mb-2">👑</div>
					<p class="text-base font-bold text-white mb-1">{filteredData[0].name}</p>
					<p class="text-2xl font-black font-mono text-yellow-400">+{filteredData[0].winRate}</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{filteredData[0].hands.toLocaleString()} hands</p>
				</div>
				<!-- 3rd place -->
				<div class="bg-white/[0.03] border border-white/5 rounded-2xl p-4 pt-8 text-center mt-4">
					<div class="text-3xl mb-2">🥉</div>
					<p class="text-sm font-bold text-white mb-1">{filteredData[2].name}</p>
					<p class="text-lg font-black font-mono text-emerald-400">+{filteredData[2].winRate}</p>
					<p class="text-[10px] text-white/30">bb/100</p>
					<p class="text-[11px] font-mono text-white/20 mt-2">{filteredData[2].hands.toLocaleString()} hands</p>
				</div>
			</div>
		{/if}

		<!-- Full ranking table -->
		<div class="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden">
			<table class="w-full">
				<thead>
					<tr class="border-b border-white/5">
						<th class="text-left text-[11px] text-white/30 font-semibold px-4 py-3 w-12">#</th>
						<th class="text-left text-[11px] text-white/30 font-semibold px-4 py-3">Player</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3">Win Rate</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 hidden sm:table-cell">Hands</th>
						<th class="text-right text-[11px] text-white/30 font-semibold px-4 py-3 hidden sm:table-cell">Profit (bb)</th>
					</tr>
				</thead>
				<tbody>
					{#each filteredData as entry, i}
						<tr
							class="border-b border-white/[0.03] transition-colors
								{entry.name === 'You'
									? 'bg-emerald-500/5 hover:bg-emerald-500/10'
									: 'hover:bg-white/[0.02]'}"
						>
							<td class="px-4 py-3">
								<span class="text-sm font-bold
									{entry.rank === 1 ? 'text-yellow-400' :
									 entry.rank === 2 ? 'text-gray-300' :
									 entry.rank === 3 ? 'text-amber-600' :
									 'text-white/30'}">
									{entry.rank}
								</span>
							</td>
							<td class="px-4 py-3">
								<span class="text-sm font-semibold {entry.name === 'You' ? 'text-emerald-400' : 'text-white'}">
									{entry.name}
									{#if entry.name === 'You'}
										<span class="ml-1 text-[10px] bg-emerald-500/20 px-1.5 py-0.5 rounded">YOU</span>
									{/if}
								</span>
							</td>
							<td class="px-4 py-3 text-right">
								<span class="text-sm font-mono font-bold {entry.winRate > 0 ? 'text-emerald-400' : 'text-red-400'}">
									{entry.winRate > 0 ? '+' : ''}{entry.winRate}
								</span>
								<span class="text-[10px] text-white/20 ml-0.5">bb/100</span>
							</td>
							<td class="px-4 py-3 text-right hidden sm:table-cell">
								<span class="text-sm font-mono text-white/40">{entry.hands.toLocaleString()}</span>
							</td>
							<td class="px-4 py-3 text-right hidden sm:table-cell">
								<span class="text-sm font-mono {entry.profit > 0 ? 'text-emerald-400/60' : 'text-red-400/60'}">
									{entry.profit > 0 ? '+' : ''}{entry.profit.toLocaleString()}
								</span>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<!-- Info note -->
		<div class="mt-6 p-4 rounded-xl bg-white/[0.02] border border-white/5">
			<p class="text-[11px] text-white/30 leading-relaxed">
				ランキングは毎ハンド自動更新されます。Win Rate = (獲得bb / ハンド数) × 100 で計算。
				最低ハンド数の条件を満たしたプレイヤーのみが対象です。
			</p>
		</div>
	</div>
</main>
