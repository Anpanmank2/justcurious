<script lang="ts">
	import { gameConfig } from '../../config/game';
	import { themeConfig } from '../../config/theme';
	import { uiConfig } from '../../config/ui';
	import type { ActionThemeToken } from '../../types/ui';
	import { heroAction, heroFastFold } from '$lib/stores/gameStore';
	import { availableActions, pot, heroStack, phase, currentBet } from '$lib/stores/gameStore';

	let showRaisePanel = $state(false);
	let showFastFoldConfirm = $state(false);
	let raiseAmount = $state(gameConfig.raise.minOpenBb.toFixed(1));
	let inputRef = $state<HTMLInputElement | null>(null);

	const bbUnit = gameConfig.rules.blinds.unitLabel;

	// OD-08: Determine betting pattern
	// A = preflop open (no raise yet), B = postflop bet (currentBet===0), C = raise (facing a bet/raise)
	type BetPattern = 'A' | 'B' | 'C';
	const betPattern = $derived.by((): BetPattern => {
		if ($phase === 'preflop' && $availableActions.isBet === false && $currentBet <= gameConfig.rules.blinds.bigBlind) {
			return 'A'; // preflop open raise (only blinds posted)
		}
		if ($availableActions.isBet) {
			return 'B'; // postflop, no bet yet → BET
		}
		return 'C'; // facing a bet or raise → RAISE
	});

	const actionLabel = $derived($availableActions.isBet ? 'BET' : 'RAISE');
	const actionLabelFull = $derived.by(() => {
		if (betPattern === 'A') return 'Raise';
		if (betPattern === 'B') return 'Bet';
		return 'Raise';
	});

	// Pattern A presets: fixed bb sizes for preflop open
	const presetsA = $derived.by(() => {
		const min = $availableActions.minRaise;
		const max = $availableActions.maxRaise;
		return gameConfig.raise.preflopOpenSizes
			.map((size) => ({ label: `${size}`, amount: Math.max(size, min) }))
			.filter((p) => p.amount <= max)
			.map((p) => ({ ...p, amount: Math.min(p.amount, max) }));
	});

	// Pattern B presets: pot % for postflop bet
	const presetsB = $derived.by(() => {
		const p = $pot;
		const min = $availableActions.minRaise;
		const max = $availableActions.maxRaise;
		return gameConfig.raise.postflopBetPcts
			.map((pct) => {
				const raw = Math.round((p * pct / 100) * 2) / 2; // snap to 0.5
				return { label: `${pct}%`, amount: Math.max(raw, min) };
			})
			.filter((p) => p.amount <= max)
			.map((p) => ({ ...p, amount: Math.min(p.amount, max) }));
	});

	// Pattern C presets: multiplier of facing bet
	const presetsC = $derived.by(() => {
		const facing = $currentBet;
		const min = $availableActions.minRaise;
		const max = $availableActions.maxRaise;
		return gameConfig.raise.raiseMultipliers
			.map((mult) => {
				const raw = Math.round((facing * mult) * 2) / 2;
				return { label: `${mult}x`, amount: Math.max(raw, min) };
			})
			.filter((p) => p.amount <= max)
			.map((p) => ({ ...p, amount: Math.min(p.amount, max) }));
	});

	const presets = $derived(betPattern === 'A' ? presetsA : betPattern === 'B' ? presetsB : presetsC);

	// Validate and clamp raise amount
	function validateRaise() {
		let val = parseFloat(raiseAmount);
		if (isNaN(val)) val = $availableActions.minRaise;
		val = Math.max($availableActions.minRaise, Math.min($availableActions.maxRaise, val));
		val = Math.round(val / gameConfig.raise.stepBb) * gameConfig.raise.stepBb;
		raiseAmount = val.toFixed(1);
	}

	function handleFold() {
		showRaisePanel = false;
		heroAction('fold');
	}

	function handleCheck() {
		showRaisePanel = false;
		heroAction('check');
	}

	function handleCall() {
		showRaisePanel = false;
		heroAction('call');
	}

	function handleRaise() {
		if (!showRaisePanel) {
			showRaisePanel = true;
			raiseAmount = $availableActions.minRaise.toFixed(1);
			setTimeout(() => inputRef?.focus(), 100);
			return;
		}
		validateRaise();
		showRaisePanel = false;
		heroAction('raise', parseFloat(raiseAmount));
	}

	function handleRaiseKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			e.preventDefault();
			validateRaise();
			showRaisePanel = false;
			heroAction('raise', parseFloat(raiseAmount));
		}
	}

	function handleAllIn() {
		showRaisePanel = false;
		heroAction('allin');
	}

	function handleFastFold() {
		showFastFoldConfirm = true;
	}

	function confirmFastFold() {
		showRaisePanel = false;
		showFastFoldConfirm = false;
		heroFastFold();
	}

	function cancelFastFold() {
		showFastFoldConfirm = false;
	}

	function tokenVars(token: ActionThemeToken, borderWidth: number = 1): string {
		return [
			`--btn-bg: ${token.background}`,
			`--btn-border: ${token.border}`,
			`--btn-text: ${token.text}`,
			`--btn-hover-bg: ${token.hoverBackground ?? token.background}`,
			`--btn-hover-border: ${token.hoverBorder ?? token.border}`,
			`--btn-shadow: ${token.shadow ?? 'none'}`,
			`--btn-border-width: ${borderWidth}px`,
		].join('; ');
	}

	function presetButtonVars(selected: boolean): string {
		return selected
			? tokenVars(themeConfig.actions.buttons.raise)
			: tokenVars(themeConfig.actionPanel.neutralButton);
	}

	const raiseInputStyle = [
		`background: ${themeConfig.actionPanel.raiseInput.background}`,
		`border-color: ${themeConfig.actionPanel.raiseInput.border}`,
		`color: ${themeConfig.actionPanel.raiseInput.text}`,
		`--focus-border: ${themeConfig.actionPanel.raiseInput.focusBorder}`,
		`--focus-shadow: ${themeConfig.actionPanel.raiseInput.focusShadow}`,
	].join('; ');
	const confirmSurfaceStyle = [
		`background: ${themeConfig.actionPanel.confirmationSurface.background}`,
		`border-color: ${themeConfig.actionPanel.confirmationSurface.border}`,
	].join('; ');
</script>

<div class="w-full max-w-lg mx-auto">
	<!-- ===== Raise/Bet panel (toggles when RAISE/BET tapped) ===== -->
	{#if showRaisePanel && $availableActions.canRaise}
		<div class="px-3 pb-3 animate-slide-up">
			<!-- Preset buttons row -->
			<div class="flex items-center gap-1 mb-2.5 flex-wrap">
				{#each presets as preset}
					<button
						onclick={() => raiseAmount = preset.amount.toFixed(1)}
						class="action-button flex-1 min-w-[40px] py-1.5 rounded-lg font-[Oswald] font-bold text-[11px] tracking-wide active:scale-95"
						style={presetButtonVars(Math.abs(parseFloat(raiseAmount) - preset.amount) < 0.3)}
					>
						{preset.label}
					</button>
				{/each}
				<button
					onclick={handleAllIn}
					class="action-button flex-1 min-w-[40px] py-1.5 rounded-lg font-[Oswald] font-bold text-[11px] tracking-wide active:scale-95"
					style={tokenVars(themeConfig.actions.buttons.allin)}
				>
					Max
				</button>
			</div>

			<!-- Raise button + input box row -->
			<div class="flex items-center gap-2">
				<button
					onclick={handleRaise}
					class="action-button flex-1 h-11 rounded-lg font-[Oswald] font-bold text-sm tracking-wide active:scale-95"
					style={tokenVars(themeConfig.actions.buttons.raise, 2)}
				>
					{actionLabelFull} {raiseAmount} {bbUnit}
				</button>
				<div class="relative w-20 shrink-0">
					<input
						bind:this={inputRef}
						type="text"
						inputmode="decimal"
						bind:value={raiseAmount}
						onblur={validateRaise}
						onkeydown={handleRaiseKeydown}
						class="w-full h-11 px-2 pr-7 rounded-lg border
							text-center font-[Oswald] font-extrabold text-base tabular-nums
							outline-none transition-all action-input"
						style={raiseInputStyle}
					/>
					<span class="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-[Oswald]" style="color: {themeConfig.actionPanel.raiseInput.unitText}">{bbUnit}</span>
				</div>
			</div>
		</div>
	{/if}

	<!-- ===== Main action buttons (FOLD / CHECK / CALL / RAISE|BET) ===== -->
	<div class="flex items-stretch gap-2 px-3">
		{#if $availableActions.canFold}
			<button
				onclick={handleFold}
				class="action-button flex-1 py-3.5 rounded-xl font-[Oswald] font-bold text-sm tracking-wide hover:-translate-y-0.5 active:scale-[0.97]"
				style={tokenVars(themeConfig.actions.buttons.fold)}
			>
				{uiConfig.labels.actions.fold}
			</button>
		{/if}

		{#if $availableActions.canCheck}
			<button
				onclick={handleCheck}
				class="action-button flex-1 py-3.5 rounded-xl font-[Oswald] font-bold text-sm tracking-wide hover:-translate-y-0.5 active:scale-[0.97]"
				style={tokenVars(themeConfig.actions.buttons.check)}
			>
				{uiConfig.labels.actions.check}
			</button>
		{/if}

		{#if $availableActions.canCall}
			<button
				onclick={handleCall}
				class="action-button flex-1 py-3.5 rounded-xl font-[Oswald] font-bold text-sm tracking-wide hover:-translate-y-0.5 active:scale-[0.97]"
				style={tokenVars(themeConfig.actions.buttons.call)}
			>
				<span>{uiConfig.labels.actions.call}</span>
				<span class="block text-[10px] font-mono mt-0.5 tabular-nums" style="color: {themeConfig.actions.buttons.call.mutedText}">{$availableActions.callAmount.toFixed(1)} {bbUnit}</span>
			</button>
		{/if}

		{#if $availableActions.canRaise}
			<button
				onclick={handleRaise}
				class="action-button flex-1 py-3.5 rounded-xl font-[Oswald] font-bold text-sm tracking-wide hover:-translate-y-0.5 active:scale-[0.97]"
				style={tokenVars(themeConfig.actions.buttons.raise, showRaisePanel ? 2 : 1)}
			>
				{#if showRaisePanel}
					<span>{actionLabelFull}</span>
					<span class="block text-[11px] font-mono mt-0.5 tabular-nums">{raiseAmount} {bbUnit}</span>
				{:else}
					{actionLabel}
				{/if}
			</button>
		{/if}
	</div>

	<!-- ===== Fast Fold (BB only, OD-04) ===== -->
	{#if $availableActions.canFastFold}
		<div class="mt-2 px-3">
			{#if showFastFoldConfirm}
				<div class="border rounded-xl p-3 flex items-center justify-between gap-3 animate-slide-up" style={confirmSurfaceStyle}>
					<span class="text-[11px] font-[Oswald] font-bold text-white/80 tracking-wide">FAST FOLD?</span>
					<div class="flex gap-2">
						<button
							onclick={cancelFastFold}
							class="action-button px-4 py-2 rounded-lg text-[11px] font-[Oswald] font-bold tracking-wide active:scale-95"
							style={tokenVars(themeConfig.actionPanel.neutralButton)}
						>
							CANCEL
						</button>
						<button
							onclick={confirmFastFold}
							class="action-button px-4 py-2 rounded-lg text-[11px] font-[Oswald] font-bold tracking-wide active:scale-95"
							style={tokenVars(themeConfig.actions.buttons.fastFold)}
						>
							CONFIRM
						</button>
					</div>
				</div>
			{:else}
				<button
					onclick={handleFastFold}
					class="action-button w-full py-2.5 rounded-xl text-[11px] font-[Oswald] font-bold tracking-wide active:scale-[0.98]"
					style={tokenVars(themeConfig.actions.buttons.fastFold)}
				>
					{uiConfig.labels.common.fastFold}
				</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.action-button {
		background: var(--btn-bg);
		color: var(--btn-text);
		border: var(--btn-border-width, 1px) solid var(--btn-border);
		box-shadow: var(--btn-shadow);
		transition: all 150ms;
	}

	.action-button:hover {
		background: var(--btn-hover-bg);
		border-color: var(--btn-hover-border);
	}

	.action-input:focus {
		border-color: var(--focus-border);
		box-shadow: var(--focus-shadow);
	}

	@keyframes slideUp {
		from { opacity: 0; transform: translateY(10px); }
		to { opacity: 1; transform: translateY(0); }
	}
	:global(.animate-slide-up) {
		animation: slideUp 0.2s ease-out forwards;
	}
</style>
