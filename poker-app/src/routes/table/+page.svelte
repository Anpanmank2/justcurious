<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { gameConfig } from '../../config/game';
	import { themeConfig } from '../../config/theme';
	import { uiConfig } from '../../config/ui';
	import Header from '$lib/components/Header.svelte';
	import PlayerSeat from '$lib/components/PlayerSeat.svelte';
	import PlayingCard from '$lib/components/PlayingCard.svelte';
	import ActionButtons from '$lib/components/ActionButtons.svelte';
	import {
		gameState,
		phase,
		pot,
		board,
		seats,
		heroEquity,
		handNumber,
		activeIndex,
		dealerIndex,
		isHeroTurn,
		lastResults,
		events,
		allInEquities,
		allInShowdown,
		startNewHand,
		skipShowdown,
		destroyGame,
	} from '$lib/stores/gameStore';
	import { HAND_NAMES } from '$lib/engine/evaluator';

	let showEqTooltip = $state(false);
	let showBbTooltip = $state(false);

	// Action log (last 20 entries)
	interface ActionLogEntry {
		message: string;
		type: 'fold' | 'call' | 'raise' | 'check' | 'allin' | 'info';
		timestamp: number;
	}
	let actionLog = $state<ActionLogEntry[]>([]);
	let prevEventCount = $state(0);

	// Watch events and build action log
	$effect(() => {
		const evts = $events;
		if (evts.length > prevEventCount) {
			const newEvents = evts.slice(prevEventCount);
			for (const evt of newEvents) {
				if (!evt.message) continue;
				let type: ActionLogEntry['type'] = 'info';
				const msg = evt.message.toLowerCase();
				if (msg.includes('fold')) type = 'fold';
				else if (msg.includes('call')) type = 'call';
				else if (msg.includes('raise') || msg.includes('bet')) type = 'raise';
				else if (msg.includes('check')) type = 'check';
				else if (msg.includes('all')) type = 'allin';
				actionLog = [...actionLog.slice(-(uiConfig.actionLog.maxEntries - 1)), { message: evt.message, type, timestamp: Date.now() }];
			}
			prevEventCount = evts.length;
		}
	});

	// Reset log on new hand
	$effect(() => {
		if ($phase === 'preflop' && $events.length <= 3) {
			prevEventCount = 0;
			actionLog = [];
		}
	});

	const logColors = themeConfig.actions.logText;
	const phaseLabels = uiConfig.labels.phases;
	const phaseColors = themeConfig.phases;
	const seatPositions = uiConfig.seatPositions.map((position) => position.className);
	const appBackgroundStyle = `background: linear-gradient(to bottom, ${themeConfig.backgrounds.app.join(', ')});`;
	const topBarStyle = `background: ${themeConfig.backgrounds.topBar}E6;`;
	const bottomBarStyle = `background: ${themeConfig.backgrounds.bottomBar}F2;`;
	const communityCardSizeStyle = `width: ${uiConfig.cardSizes.community.widthPx}px; height: ${uiConfig.cardSizes.community.heightPx}px;`;
	const feltDotStyle = `background: ${themeConfig.table.dotPattern}; background-size: 8px 8px;`;
	const feltShineStyle = `background: ${themeConfig.table.feltShine};`;
	const innerBorderStyle = `border-color: ${themeConfig.table.innerBorder}33;`;
	const potChipBaseStyle = `background: linear-gradient(to bottom, ${themeConfig.accents.gold[0]}, ${themeConfig.accents.gold[1]}); border-color: ${themeConfig.playerSeat.betChip.border}99;`;
	const potChipTopStyle = `background: linear-gradient(to bottom, #f5d442, ${themeConfig.accents.gold[0]}); border-color: ${themeConfig.playerSeat.betChip.border}99;`;
	const showdownOverlayStyle = `border-color: ${themeConfig.accents.gold[0]}33; box-shadow: 0 0 0 transparent, 0 0 24px ${themeConfig.accents.gold[0]}1A;`;
	const timestampFormatter = new Intl.DateTimeFormat(undefined, {
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	});

	onMount(() => {
		startNewHand();
	});

	onDestroy(() => {
		destroyGame();
	});
</script>

<Header />

<main class="pt-14 min-h-[100dvh] flex flex-col" style={appBackgroundStyle}>
	<!-- ====== Top info bar ====== -->
	<div class="border-b border-white/5 px-4 py-2 flex items-center justify-between shrink-0" style={topBarStyle}>
		<div class="flex items-center gap-3">
			<span class="text-[10px] font-mono text-white/25">#{$handNumber}</span>
			<span class="px-2 py-0.5 rounded-md text-[10px] font-[Oswald] font-bold tracking-widest {phaseColors[$phase] || 'bg-white/10 text-white/40'}">
				{phaseLabels[$phase] || $phase}
			</span>
			<!-- Equity badge with tooltip -->
			{#if $heroEquity !== null && $phase !== 'showdown' && $phase !== 'waiting'}
				<div onclick={() => showEqTooltip = !showEqTooltip} class="relative flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/5 cursor-pointer">
					<div class="w-1.5 h-1.5 rounded-full
						{$heroEquity > 0.6 ? 'bg-emerald-400' : $heroEquity > 0.4 ? 'bg-yellow-400' : 'bg-red-400'}"></div>
					<span class="text-[10px] font-mono font-bold
						{$heroEquity > 0.6 ? 'text-emerald-400' : $heroEquity > 0.4 ? 'text-yellow-400' : 'text-red-400'}">
						{($heroEquity * 100).toFixed(1)}%
					</span>
					<span class="text-[8px] text-white/20">{uiConfig.labels.common.equityBadge}</span>
					{#if showEqTooltip}
						<div class="absolute top-full left-0 mt-1 w-48 p-2 rounded-lg bg-black/90 border border-white/10 text-[10px] text-white/60 leading-relaxed z-50 shadow-xl">
							<strong class="text-white/80">{uiConfig.tooltips.equity.title}</strong><br/>
							{uiConfig.tooltips.equity.body}
						</div>
					{/if}
				</div>
			{/if}
		</div>
		<div class="flex items-center gap-3">
			<div onclick={() => showBbTooltip = !showBbTooltip} class="relative cursor-pointer">
				<span class="text-[10px] font-[Oswald] text-white/20">{gameConfig.rules.blinds.displayLabel}</span>
				{#if showBbTooltip}
					<div class="absolute top-full right-0 mt-1 w-44 p-2 rounded-lg bg-black/90 border border-white/10 text-[10px] text-white/60 leading-relaxed z-50 shadow-xl">
						<strong class="text-white/80">{uiConfig.tooltips.blinds.title}</strong><br/>
						{uiConfig.tooltips.blinds.body}
					</div>
				{/if}
			</div>
			<span class="text-[10px] font-[Oswald] text-white/20">{uiConfig.labels.common.tableSize}</span>
		</div>
	</div>

	<!-- ====== Table area ====== -->
	<div class="flex-1 relative flex items-center justify-center px-2 py-2 sm:px-4 sm:py-4 overflow-hidden">
		<div class="relative w-full max-w-[720px] aspect-[2/1]">

			<!-- ====== Table rail (outer oval) ====== -->
			<div class="absolute inset-[4%] sm:inset-[6%] rounded-[50%]
				bg-gradient-to-b from-[#2c2c3a] to-[#0f0f18]
				shadow-[0_0_60px_rgba(0,0,0,0.8),0_0_120px_rgba(15,15,24,0.5)]">

				<!-- ====== Table felt (inner oval) ====== -->
				<div class="absolute inset-[7px] sm:inset-[8px] rounded-[50%]
					bg-gradient-to-b from-[#1a6b3c] via-[#145a30] to-[#0f4a26]
					border-[4px] border-[#1a6b3c]/50
					shadow-[inset_0_4px_30px_rgba(0,0,0,0.5)]">

					<!-- Dot pattern texture -->
					<div class="absolute inset-0 rounded-[50%] opacity-[0.04]"
						style={feltDotStyle}></div>

					<!-- Felt shine effect -->
					<div class="absolute inset-0 rounded-[50%] animate-felt-shine"
						style={feltShineStyle}></div>

					<!-- Inner border line -->
					<div class="absolute inset-[6px] rounded-[50%] border" style={innerBorderStyle}></div>

					<!-- ====== Pot display (top-center with mini chip stack) ====== -->
					<div class="absolute top-[26%] left-1/2 -translate-x-1/2 text-center z-10">
						{#if $pot > 0}
							<div class="flex items-center gap-2 px-4 py-1.5 rounded-xl
								bg-black/[0.65] backdrop-blur-sm border border-white/10
								shadow-lg animate-pot-glow">
								<!-- Mini chip stack (3 layers) -->
								<div class="relative w-5 h-6 shrink-0">
									<div class="absolute bottom-0 left-0 w-5 h-2.5 rounded-full border" style={potChipBaseStyle}></div>
									<div class="absolute bottom-[5px] left-0 w-5 h-2.5 rounded-full border" style={potChipBaseStyle}></div>
									<div class="absolute bottom-[10px] left-0 w-5 h-2.5 rounded-full border" style={potChipTopStyle}></div>
								</div>
								<div>
									<p class="text-[8px] font-[Oswald] tracking-widest" style="color: {themeConfig.accents.neutralText[1]}">{uiConfig.labels.common.pot}</p>
									<p class="text-lg font-[Oswald] font-black text-white tabular-nums leading-tight">
										{$pot.toFixed(1)}
										<span class="text-[10px] text-white/40 font-normal">{gameConfig.rules.blinds.unitLabel}</span>
									</p>
								</div>
							</div>
						{/if}
					</div>

					<!-- ====== Community cards ====== -->
					<div class="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-1 sm:gap-1.5 z-10">
						{#each $board as card, i}
							<PlayingCard {card} dealt={true} delay={i * 100} />
						{/each}
						{#each { length: 5 - $board.length } as _}
							<div class="rounded-lg border border-dashed border-white/[0.06] bg-white/[0.01]" style={communityCardSizeStyle}></div>
						{/each}
					</div>
				</div>
			</div>

			<!-- ====== All-In Equity Bar ====== -->
			{#if $allInEquities.length >= 2 && $phase !== 'showdown'}
				<div class="absolute top-[62%] left-1/2 -translate-x-1/2 z-15 flex items-center gap-2 px-4 py-2 rounded-xl bg-black/60 backdrop-blur-sm border border-white/10 shadow-xl animate-result-in">
					{#each $allInEquities as eq}
						{@const pct = (eq.equity * 100).toFixed(1)}
						{@const isHero = eq.playerId === 'hero'}
						<div class="flex items-center gap-1.5">
							<span class="text-[10px] font-[Oswald] font-bold {isHero ? 'text-emerald-400' : 'text-white/70'}">{eq.playerName}</span>
							<div class="w-16 h-2 bg-white/10 rounded-full overflow-hidden">
								<div class="h-full rounded-full transition-all duration-500 {isHero ? 'bg-emerald-500' : eq.equity > 0.5 ? 'bg-yellow-500' : 'bg-red-400'}"
									style="width: {pct}%"></div>
							</div>
							<span class="text-[11px] font-mono font-bold tabular-nums {isHero ? 'text-emerald-400' : eq.equity > 0.5 ? 'text-yellow-400' : 'text-red-400'}">{pct}%</span>
						</div>
					{/each}
				</div>
			{/if}

			<!-- ====== Player seats ====== -->
			{#each $seats as seat, i}
				{#if seat}
					<div class="absolute {seatPositions[i]} z-20 group">
						<PlayerSeat
							player={seat}
							isActive={$activeIndex === i}
							isDealer={$dealerIndex === i}
							isShowdown={$phase === 'showdown' || $allInShowdown}
						/>
					</div>
				{/if}
			{/each}

			<!-- ====== Showdown result overlay (tap to skip — PD-01) ====== -->
			{#if $phase === 'showdown' && $lastResults.length > 0}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div class="absolute inset-0 z-30 flex items-center justify-center cursor-pointer" onclick={skipShowdown}>
					<div class="px-6 py-4 rounded-2xl bg-black/70 backdrop-blur-md border shadow-2xl animate-result-in min-w-[220px]" style={showdownOverlayStyle}>
						{#each $lastResults as result}
							<div class="text-center">
								{#if result.handName !== 'Uncontested'}
									<p class="text-[10px] font-[Oswald] font-bold tracking-wider mb-1 uppercase" style="color: {themeConfig.accents.gold[0]}CC">{result.handName}</p>
								{/if}
								<p class="text-base sm:text-lg font-[Oswald] font-black
									{result.winnerId === 'hero' ? 'text-emerald-400' : ''}" style={result.winnerId === 'hero' ? '' : `color: ${themeConfig.accents.gold[0]}`}>
									{result.winnerName}
								</p>
								<p class="text-sm font-[Oswald] font-bold mt-0.5
									{result.winnerId === 'hero' ? 'text-emerald-400/80' : ''}" style={result.winnerId === 'hero' ? '' : `color: ${themeConfig.accents.gold[0]}CC`}>
									+{result.amount.toFixed(1)} {gameConfig.rules.blinds.unitLabel}
								</p>
							</div>
						{/each}
						<p class="text-[9px] text-white/20 mt-2 text-center">タップで次のハンドへ</p>
					</div>
				</div>
			{/if}
		</div>
	</div>

	<!-- ====== Action log (scrollable, last 20 entries) ====== -->
	{#if actionLog.length > 0}
		<div class="shrink-0 bg-black/30 border-t border-white/[0.03] px-4 py-1.5 max-h-[60px] overflow-y-auto">
			{#each actionLog.slice(-uiConfig.actionLog.visibleEntries) as entry, i}
				<p class="text-[10px] font-mono text-center truncate animate-log-slide
					{logColors[entry.type] || 'text-white/30'}
					{i === Math.min(actionLog.length, uiConfig.actionLog.visibleEntries) - 1 ? 'opacity-100' : 'opacity-50'}">
					{#if uiConfig.actionLog.showTimestamps}
						<span class="text-white/20 mr-1">{timestampFormatter.format(entry.timestamp)}</span>
					{/if}
					{entry.message}
				</p>
			{/each}
		</div>
	{/if}

	<!-- ====== Action panel (bottom) ====== -->
	<div class="shrink-0 backdrop-blur-md border-t border-white/5
		py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" style={bottomBarStyle}>

		{#if $phase === 'showdown'}
			<div class="text-center py-2">
				<p class="text-[11px] font-[Oswald] text-white/30 animate-pulse tracking-wide">次のハンドを配ります...</p>
			</div>
		{:else if $phase === 'waiting'}
			<div class="text-center py-2">
				<button
					onclick={startNewHand}
					class="px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-[Oswald] font-bold text-sm active:scale-95 transition-all shadow-lg shadow-emerald-500/25 tracking-wide"
				>
					GAME START
				</button>
			</div>
		{:else if $isHeroTurn}
			<ActionButtons />
		{:else}
			<div class="max-w-lg mx-auto">
				<ActionButtons />
			</div>
		{/if}
	</div>
</main>

<style>
	@keyframes resultIn {
		0% { opacity: 0; transform: scale(0.8) translateY(10px); }
		100% { opacity: 1; transform: scale(1) translateY(0); }
	}
	:global(.animate-result-in) {
		animation: resultIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
	}

	@keyframes potGlow {
		0%, 100% { filter: drop-shadow(0 0 6px rgba(241, 196, 15, 0.2)); }
		50% { filter: drop-shadow(0 0 14px rgba(241, 196, 15, 0.5)); }
	}
	:global(.animate-pot-glow) {
		animation: potGlow 3s ease-in-out infinite;
	}

	@keyframes feltShine {
		0%, 100% { opacity: 0.03; }
		50% { opacity: 0.06; }
	}
	:global(.animate-felt-shine) {
		animation: feltShine 4s ease-in-out infinite;
	}

	@keyframes logSlide {
		0% { opacity: 0; transform: translateY(6px); }
		100% { opacity: 1; transform: translateY(0); }
	}
	:global(.animate-log-slide) {
		animation: logSlide 0.3s ease-out forwards;
	}
</style>
