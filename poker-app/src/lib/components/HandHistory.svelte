<script lang="ts">
	import { gameConfig } from '../../config/game';
	import { sessionData, type HandRecord, type HandAction } from '$lib/stores/game';

	let { open = $bindable(false) } = $props<{ open: boolean }>();

	type FilterType = 'all' | 'win' | 'loss' | 'fold';
	let filter = $state<FilterType>('all');
	let expandedHand = $state<number | null>(null);

	const records = $derived(
		$sessionData.records
			.slice(-10)
			.reverse()
			.filter((r) => filter === 'all' || r.result === filter)
	);

	const suitSymbol: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' };
	const suitColor: Record<string, string> = { s: '#e2e8f0', h: '#ef4444', d: '#3b82f6', c: '#22c55e' };

	function formatCard(cardStr: string): { rank: string; suit: string; color: string } {
		const rank = cardStr[0];
		const suit = cardStr[1];
		return { rank, suit: suitSymbol[suit] || suit, color: suitColor[suit] || '#fff' };
	}

	// OD-10: Action color mapping
	function actionColor(action: string): string {
		switch (action) {
			case 'fold': return 'text-white/30';
			case 'check': return 'text-white/70';
			case 'call': return 'text-emerald-400';
			case 'raise': return 'text-orange-400';
			case 'allin': return 'text-red-400 font-bold';
			default: return 'text-white/50';
		}
	}

	function actionLabel(act: HandAction): string {
		if (act.action === 'fold') return 'Fold';
		if (act.action === 'check') return 'Check';
		if (act.action === 'call') return act.amount ? `Call ${act.amount.toFixed(1)}` : 'Call';
		if (act.action === 'raise') return act.amount ? `Raise ${act.amount.toFixed(1)}` : 'Raise';
		if (act.action === 'allin') return act.amount ? `ALL IN ${act.amount.toFixed(1)}` : 'ALL IN';
		return act.action;
	}

	// Group actions by phase for detail view
	function groupByPhase(actions: HandAction[]): { phase: string; actions: HandAction[] }[] {
		const groups: { phase: string; actions: HandAction[] }[] = [];
		let current: { phase: string; actions: HandAction[] } | null = null;
		for (const act of actions) {
			if (!current || current.phase !== act.phase) {
				current = { phase: act.phase, actions: [] };
				groups.push(current);
			}
			current.actions.push(act);
		}
		return groups;
	}

	function close() {
		open = false;
		expandedHand = null;
	}

	function toggleExpand(handNumber: number) {
		expandedHand = expandedHand === handNumber ? null : handNumber;
	}
</script>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="fixed inset-0 z-50 flex items-end justify-center bg-black/30" onclick={close}>
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="w-full max-w-lg bg-[#0d0d1a]/98 backdrop-blur-xl border-t border-white/10 rounded-t-2xl shadow-2xl animate-history-slide max-h-[75vh] flex flex-col"
			onclick={(e) => e.stopPropagation()}
		>
			<!-- Header -->
			<div class="flex items-center justify-between px-4 py-3 border-b border-white/5 shrink-0">
				<h2 class="text-sm font-[Oswald] font-bold text-white/80 tracking-wide">HAND HISTORY</h2>
				<button
					onclick={close}
					class="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white/70 text-base font-bold transition-all flex items-center justify-center"
				>
					✕
				</button>
			</div>

			<!-- Filter tabs -->
			<div class="flex gap-1 px-4 py-2 border-b border-white/5 shrink-0">
				{#each [['all', 'ALL'], ['win', 'WIN'], ['loss', 'LOSS'], ['fold', 'FOLD']] as [key, label]}
					<button
						onclick={() => filter = key as FilterType}
						class="px-3 py-1 rounded-md text-[10px] font-[Oswald] font-bold tracking-wide transition-all
							{filter === key ? 'bg-emerald-500/20 text-emerald-400' : 'text-white/30 hover:text-white/50 hover:bg-white/5'}"
					>
						{label}
					</button>
				{/each}
			</div>

			<!-- Hand list -->
			<div class="flex-1 overflow-y-auto px-4 py-2">
				{#if records.length === 0}
					<p class="text-center text-[11px] text-white/20 py-8 font-[Oswald]">
						{$sessionData.records.length === 0 ? 'まだハンドがありません' : '該当するハンドがありません'}
					</p>
				{:else}
					{#each records as record}
						{@const profitColor = record.profit > 0 ? 'text-emerald-400' : record.profit < 0 ? 'text-red-400' : 'text-white/40'}
						{@const profitSign = record.profit > 0 ? '+' : ''}
						{@const isExpanded = expandedHand === record.handNumber}

						<!-- svelte-ignore a11y_click_events_have_key_events -->
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<div class="border-b border-white/[0.03] last:border-b-0">
							<!-- Summary row (clickable to expand) -->
							<div class="flex items-center gap-3 py-2.5 cursor-pointer hover:bg-white/[0.02] rounded-lg px-1 -mx-1" onclick={() => toggleExpand(record.handNumber)}>
								<!-- Hand number -->
								<span class="text-[9px] font-mono text-white/15 w-6 shrink-0">#{record.handNumber}</span>

								<!-- Cards -->
								<div class="flex gap-0.5 shrink-0">
									{#each record.holeCards as cardStr}
										{@const card = formatCard(cardStr)}
										<div class="w-7 h-10 rounded bg-white/[0.08] border border-white/10 flex flex-col items-center justify-center">
											<span class="text-[11px] font-bold leading-none" style="color: {card.color}">{card.rank}</span>
											<span class="text-[8px] leading-none" style="color: {card.color}">{card.suit}</span>
										</div>
									{/each}
								</div>

								<!-- Position badge -->
								<span class="text-[9px] font-[Oswald] font-bold text-white/30 bg-white/5 px-1.5 py-0.5 rounded shrink-0">
									{record.position}
								</span>

								<!-- Result -->
								<span class="text-[10px] font-[Oswald] font-bold uppercase shrink-0
									{record.result === 'win' ? 'text-emerald-400/60' : record.result === 'fold' ? 'text-white/20' : 'text-red-400/60'}">
									{record.result}
								</span>

								<!-- Spacer -->
								<div class="flex-1"></div>

								<!-- P&L -->
								<span class="text-[12px] font-mono font-bold tabular-nums {profitColor}">
									{profitSign}{record.profit.toFixed(1)} <span class="text-[9px] text-white/20">{gameConfig.rules.blinds.unitLabel}</span>
								</span>

								<!-- Expand indicator -->
								<span class="text-[10px] text-white/15 transition-transform {isExpanded ? 'rotate-180' : ''}">▼</span>
							</div>

							<!-- Detail view (expanded) -->
							{#if isExpanded}
								<div class="pb-3 pl-8 animate-detail-expand">
									<!-- Board cards -->
									{#if record.board && record.board.length > 0}
										<div class="flex gap-0.5 mb-2">
											<span class="text-[9px] font-[Oswald] text-white/20 mr-1.5 self-center">Board</span>
											{#each record.board as cardStr}
												{@const card = formatCard(cardStr)}
												<div class="w-6 h-8 rounded bg-white/[0.06] border border-white/[0.08] flex flex-col items-center justify-center">
													<span class="text-[9px] font-bold leading-none" style="color: {card.color}">{card.rank}</span>
													<span class="text-[7px] leading-none" style="color: {card.color}">{card.suit}</span>
												</div>
											{/each}
										</div>
									{/if}

									<!-- Actions by phase -->
									{#if record.actions && record.actions.length > 0}
										{#each groupByPhase(record.actions) as group}
											<div class="mb-1.5">
												<span class="text-[8px] font-[Oswald] font-bold text-white/15 uppercase tracking-wider">{group.phase}</span>
												<div class="ml-2 mt-0.5">
													{#each group.actions as act}
														<div class="flex items-center gap-2 py-0.5">
															<span class="text-[10px] w-20 truncate {act.isHero ? 'font-bold text-cyan-400' : 'text-white/40'}">
																{act.playerName}
															</span>
															<span class="text-[10px] {actionColor(act.action)} {act.isHero ? 'font-bold' : ''}">
																{actionLabel(act)}
															</span>
														</div>
													{/each}
												</div>
											</div>
										{/each}
									{:else}
										<p class="text-[9px] text-white/15">アクション記録なし</p>
									{/if}
								</div>
							{/if}
						</div>
					{/each}
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	@keyframes historySlide {
		from { opacity: 0; transform: translateY(100%); }
		to { opacity: 1; transform: translateY(0); }
	}
	:global(.animate-history-slide) {
		animation: historySlide 0.25s ease-out forwards;
	}

	@keyframes detailExpand {
		from { opacity: 0; max-height: 0; }
		to { opacity: 1; max-height: 300px; }
	}
	:global(.animate-detail-expand) {
		animation: detailExpand 0.2s ease-out forwards;
		overflow: hidden;
	}
</style>
