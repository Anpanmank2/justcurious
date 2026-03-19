<script lang="ts">
	import { gameConfig } from '../../config/game';
	import { themeConfig } from '../../config/theme';
	import { uiConfig } from '../../config/ui';
	import type { PlayerAction, SeatPlayerSnapshot } from '../../types/player';
	import PlayingCard from './PlayingCard.svelte';

	let {
		player,
		isActive = false,
		isDealer = false,
		isShowdown = false,
	}: {
		player: SeatPlayerSnapshot;
		isActive?: boolean;
		isDealer?: boolean;
		isShowdown?: boolean;
	} = $props();

	let showHud = $state(false);
	let actionVisible = $state(false);
	let displayedAction = $state<PlayerAction | null>(null);
	let actionTimer: ReturnType<typeof setTimeout> | null = null;

	// Watch for lastAction changes and show popup for 2.8s
	$effect(() => {
		const action = player.lastAction;
		if (action && !isActive) {
			displayedAction = action;
			actionVisible = true;
			if (actionTimer) clearTimeout(actionTimer);
			actionTimer = setTimeout(() => {
				actionVisible = false;
			}, gameConfig.timings.actionPopupMs);
		}
	});

	const SEAT_AVATARS = ['😎', '🤖', '🦊', '🐺', '🦁', '🐻'] as const;
	const emoji = $derived(player.isHero ? '😎' : (SEAT_AVATARS[player.seatIndex] ?? '👤'));
	const stackDecimals = uiConfig.stackDisplay.decimalPlaces;
	const stackColor = $derived(
		player.stack > uiConfig.stackDisplay.warningBb
			? 'text-white'
			: player.stack > uiConfig.stackDisplay.criticalBb
				? 'text-yellow-400'
				: 'text-[#E8344E]'
	);
	const popupTheme = $derived(
		displayedAction ? themeConfig.actions.popup[displayedAction] : null
	);
	const popupStyle = $derived(
		popupTheme
			? `background: ${popupTheme.background}; border-color: ${popupTheme.border}; color: ${popupTheme.text}; animation-duration: ${themeConfig.animation.actionPopMs}ms;`
			: ''
	);
	const avatarStyle = $derived.by(() => {
		const layout = uiConfig.playerSeatLayout;
		const avatarTheme = themeConfig.playerSeat.avatar;
		const base = [
			`width: ${layout.avatarSizePx}px`,
			`height: ${layout.avatarSizePx}px`,
			`background: linear-gradient(to bottom, ${avatarTheme.background.from}, ${avatarTheme.background.to})`,
		];

		if (player.isHero) {
			base.push(`border: 2px solid ${avatarTheme.heroBorder}`);
			base.push(`box-shadow: ${avatarTheme.heroShadow}`);
			return base.join('; ');
		}

		if (isActive) {
			base.push(`border: 2px solid ${avatarTheme.activeBorder}`);
			base.push(`box-shadow: ${avatarTheme.activeShadow}`);
			return base.join('; ');
		}

		base.push(`border: 1px solid ${avatarTheme.defaultBorder}`);
		return base.join('; ');
	});
	const namePlateStyle = $derived.by(() => {
		const layout = uiConfig.playerSeatLayout;
		const plateTheme = themeConfig.playerSeat.namePlate;
		const base = [
			`margin-left: -${layout.avatarOverlapPx}px`,
			`padding-left: ${layout.namePlatePaddingLeftPx}px`,
			`padding-right: ${layout.namePlatePaddingRightPx}px`,
			`min-width: ${layout.minNamePlateWidthPx}px`,
			`background: linear-gradient(to right, ${plateTheme.background.from}, ${plateTheme.background.to})`,
		];

		if (isActive) {
			base.push(`border: 1px solid ${plateTheme.activeBorder}`);
			base.push(`box-shadow: ${plateTheme.activeShadow}`);
			return base.join('; ');
		}

		base.push(`border: 1px solid ${plateTheme.defaultBorder}`);
		return base.join('; ');
	});
	const dealerButtonStyle = $derived(
		[
			`width: ${uiConfig.playerSeatLayout.dealerButtonSizePx}px`,
			`height: ${uiConfig.playerSeatLayout.dealerButtonSizePx}px`,
			`background: linear-gradient(to bottom right, ${themeConfig.playerSeat.dealerButton.background.from}, ${themeConfig.playerSeat.dealerButton.background.to})`,
			`color: ${themeConfig.playerSeat.dealerButton.text}`,
		].join('; ')
	);
	const betChipStyle = $derived(
		[
			`width: ${uiConfig.playerSeatLayout.betChipSizePx}px`,
			`height: ${uiConfig.playerSeatLayout.betChipSizePx}px`,
			`background: linear-gradient(to bottom right, ${themeConfig.playerSeat.betChip.background.from}, ${themeConfig.playerSeat.betChip.background.to})`,
			`border-color: ${themeConfig.playerSeat.betChip.border}`,
			`box-shadow: ${themeConfig.playerSeat.betChip.shadow}`,
		].join('; ')
	);
	const betChipInnerStyle = $derived(
		[
			`width: ${uiConfig.playerSeatLayout.betChipInnerSizePx}px`,
			`height: ${uiConfig.playerSeatLayout.betChipInnerSizePx}px`,
			`border-color: ${themeConfig.playerSeat.betChip.innerBorder}`,
		].join('; ')
	);
</script>

<div class="flex flex-col items-center gap-1 transition-all duration-200 {player.folded ? 'opacity-30 scale-95' : 'opacity-100 scale-100'}">
	<!-- Action popup (shows above seat for 2.8s) -->
	{#if actionVisible && displayedAction && !isActive}
		<div class="animate-action-pop mb-1" style="animation-duration: {themeConfig.animation.actionPopMs}ms">
			<div
				class="px-2.5 py-1 rounded-lg border text-[10px] font-[Oswald] font-bold tracking-wider"
				style={popupStyle}
			>
				{uiConfig.labels.actions[displayedAction] || ''}
			</div>
		</div>
	{/if}

	<!-- Cards -->
	{#if player.isHero && player.holeCards.length > 0}
		<div class="flex gap-1 mb-1">
			{#each player.holeCards as card, i}
				<PlayingCard {card} hero={true} dealt={true} delay={i * 80} />
			{/each}
		</div>
	{:else if !player.isHero && player.holeCards.length > 0 && !player.folded}
		{#if isShowdown}
			<div class="flex gap-1 mb-1">
				{#each player.holeCards as card, i}
					<PlayingCard {card} small={true} dealt={true} delay={i * 80} />
				{/each}
			</div>
		{:else}
			<div class="flex gap-1 mb-1">
				<PlayingCard faceDown small={true} dealt={true} />
				<PlayingCard faceDown small={true} dealt={true} delay={60} />
			</div>
		{/if}
	{/if}

	<!-- Player info: Avatar + Name plate (horizontal bar) -->
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		onclick={() => { if (!player.isHero) showHud = !showHud; }}
		class="relative flex items-center gap-0 transition-all duration-200 cursor-pointer"
	>
		<!-- Avatar circle -->
		<div
			class="relative z-10 rounded-full flex items-center justify-center shrink-0 text-lg"
			style={avatarStyle}
		>
			{emoji}
		</div>

		<!-- Name plate (extends right from avatar) -->
		<div
			class="relative py-1 rounded-r-xl"
			style={namePlateStyle}
		>

			<!-- Timer bar -->
			{#if isActive}
				<div class="absolute top-0 left-0 right-0 h-[2px] bg-emerald-500/20 rounded-tr-xl overflow-hidden">
					<div
						class="h-full bg-emerald-400 rounded-tr-xl animate-timer-bar"
						style="animation-duration: {gameConfig.timings.turnTimerMs}ms"
					></div>
				</div>
			{/if}

			<!-- Dealer button -->
			{#if isDealer}
				<div
					class="absolute -top-2.5 -right-2 rounded-full text-[9px] font-black flex items-center justify-center shadow-lg ring-1 ring-black/30"
					style={dealerButtonStyle}
				>
					D
				</div>
			{/if}

			<!-- Player name -->
			<p
				class="text-[10px] font-[Oswald] font-bold truncate tracking-wide"
				style="max-width: {uiConfig.playerSeatLayout.maxNameWidthPx}px; color: {player.isHero ? themeConfig.playerSeat.avatar.heroBorder : 'rgba(255,255,255,0.8)'}"
			>
				{player.name}
			</p>

			<!-- Stack or ALL-IN -->
			{#if player.allIn}
				<p class="text-[11px] font-[Oswald] font-extrabold tracking-wider" style="color: {themeConfig.accents.danger[0]}">{uiConfig.labels.common.allIn}</p>
			{:else}
				<p
					class="font-[Oswald] font-extrabold tabular-nums {stackColor}"
					style="font-size: {uiConfig.playerSeatLayout.stackFontSizePx}px"
				>
					{player.stack.toFixed(stackDecimals)}
					<span
						class="text-white/30 font-normal"
						style="font-size: {uiConfig.playerSeatLayout.stackUnitFontSizePx}px"
					>{gameConfig.rules.blinds.unitLabel}</span>
				</p>
			{/if}

			<!-- Position badge -->
			<div class="absolute -bottom-1.5 left-1/2 -translate-x-1/2">
				<span class="inline-block px-1.5 py-px rounded text-[7px] font-[Oswald] font-bold tracking-wider
					bg-black/60 text-white/40 border border-white/10">
					{player.position}
				</span>
			</div>
		</div>

		<!-- All-in badge -->
		{#if player.allIn}
			<div class="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[7px] font-[Oswald] font-black text-white tracking-wider shadow-lg z-20" style="background: {themeConfig.accents.danger[0]}E6">
				{uiConfig.labels.common.allIn}
			</div>
		{/if}
	</div>

	<!-- Mini HUD (VPIP/PFR) — tap to toggle -->
	{#if !player.isHero && player.handsPlayed > 0 && showHud}
		<div class="flex gap-1.5 px-2 py-0.5 rounded bg-black/80 text-[8px] font-mono whitespace-nowrap mt-0.5">
			<span class="text-sky-400">V:{player.vpip.toFixed(0)}</span>
			<span class="text-white/20">/</span>
			<span class="text-violet-400">P:{player.pfr.toFixed(0)}</span>
			<span class="text-white/20">({player.handsPlayed})</span>
		</div>
	{/if}

	<!-- Bet chip (gold gradient) -->
	{#if player.bet > 0}
		<div class="mt-0.5 flex items-center gap-1 animate-chip-drop" style="animation-duration: {themeConfig.animation.chipDropMs}ms">
			<div class="rounded-full border-2 flex items-center justify-center" style={betChipStyle}>
				<div class="rounded-full border" style={betChipInnerStyle}></div>
			</div>
			<span class="text-[10px] font-[Oswald] font-bold tabular-nums" style="color: {themeConfig.accents.gold[0]}">{player.bet.toFixed(stackDecimals)}</span>
		</div>
	{/if}
</div>

<style>
	@keyframes timerBar {
		from { width: 100%; }
		to { width: 0%; }
	}
	:global(.animate-timer-bar) {
		animation: timerBar linear forwards;
	}

	@keyframes chipDrop {
		0% { opacity: 0; transform: scale(0.5); }
		100% { opacity: 1; transform: scale(1); }
	}
	:global(.animate-chip-drop) {
		animation: chipDrop ease-out forwards;
	}

	@keyframes actionPop {
		0% { opacity: 0; transform: translateY(8px); }
		100% { opacity: 1; transform: translateY(0); }
	}
	:global(.animate-action-pop) {
		animation: actionPop ease-out forwards;
	}
</style>
