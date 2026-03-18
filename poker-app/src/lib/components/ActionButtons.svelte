<script lang="ts">
	import { gameConfig } from '../../config/game';
	import { themeConfig } from '../../config/theme';
	import { uiConfig } from '../../config/ui';
	import type { ActionThemeToken } from '../../types/ui';
	import { heroAction, heroFastFold } from '$lib/stores/gameStore';
	import { availableActions, pot, heroStack, phase } from '$lib/stores/gameStore';

	let showRaisePanel = $state(false);
	let raiseAmount = $state(gameConfig.raise.minOpenBb.toFixed(1));
	let showAllInConfirm = $state(false);
	let inputRef = $state<HTMLInputElement | null>(null);

	// Correct poker terminology:
	// - BET: first voluntary wager on a street (postflop, currentBet===0)
	// - RAISE: increasing an existing bet
	const actionLabel = $derived($availableActions.isBet ? 'BET' : 'RAISE');
	const actionLabelTo = $derived($availableActions.isBet ? 'BET' : 'RAISE TO');

	// Dynamic presets based on pot size
	const presets = $derived.by(() => {
		const p = $pot;
		const min = $availableActions.minRaise;
		const max = $availableActions.maxRaise;
		const items = gameConfig.raise.presetPotRatios.map((ratio) => ({
			label: `${Math.round(ratio * 100)}%`,
			amount: Math.max(Math.round(p * ratio * 2) / 2, min),
		}));
		return items.map(i => ({ ...i, amount: Math.min(i.amount, max) }));
	});

	// Current raise value as pot %
	const raiseAsPotPct = $derived($pot > 0 ? Math.round(parseFloat(raiseAmount) / $pot * 100) : 0);
	const raiseNum = $derived(parseFloat(raiseAmount) || 0);

	// Validate and clamp raise amount
	function validateRaise() {
		let val = parseFloat(raiseAmount);
		if (isNaN(val)) val = $availableActions.minRaise;
		val = Math.max($availableActions.minRaise, Math.min($availableActions.maxRaise, val));
		val = Math.round(val / gameConfig.raise.stepBb) * gameConfig.raise.stepBb;
		raiseAmount = val.toFixed(1);
	}

	function adjustRaise(delta: number) {
		let val = parseFloat(raiseAmount) || $availableActions.minRaise;
		val = Math.round((val + delta) / gameConfig.raise.stepBb) * gameConfig.raise.stepBb;
		val = Math.max($availableActions.minRaise, Math.min($availableActions.maxRaise, val));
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
			// Focus input after panel opens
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
		showAllInConfirm = true;
	}

	function confirmAllIn() {
		showRaisePanel = false;
		showAllInConfirm = false;
		heroAction('allin');
	}

	function cancelAllIn() {
		showAllInConfirm = false;
	}

	function handleFastFold() {
		showRaisePanel = false;
		heroFastFold();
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
	const allInPromptStyle = [
		`background: ${themeConfig.actionPanel.confirmationSurface.background}`,
		`border-color: ${themeConfig.actionPanel.confirmationSurface.border}`,
	].join('; ');
</script>

<div class="w-full max-w-lg mx-auto">
	<!-- ===== Raise panel (toggles when RAISE tapped) ===== -->
	{#if showRaisePanel && $availableActions.canRaise}
		<div class="px-3 pb-3 animate-slide-up">
			<!-- Preset buttons row -->
			<div class="flex items-center gap-1.5 mb-2.5">
				{#each presets as preset}
					<button
						onclick={() => raiseAmount = preset.amount.toFixed(1)}
						class="action-button flex-1 py-1.5 rounded-lg font-[Oswald] font-bold text-[11px] tracking-wide active:scale-95"
						style={presetButtonVars(Math.abs(parseFloat(raiseAmount) - preset.amount) < 0.3)}
					>
						{preset.label}
					</button>
				{/each}
				<button
					onclick={handleAllIn}
					class="action-button flex-1 py-1.5 rounded-lg font-[Oswald] font-bold text-[11px] tracking-wide active:scale-95"
					style={tokenVars(themeConfig.actions.buttons.allin)}
				>
					{uiConfig.labels.common.allIn}
				</button>
			</div>

			<!-- Number input + ± buttons + pot % -->
			<div class="flex items-center gap-2">
				<!-- Minus button (44px touch target per Apple HIG) -->
				<button
					onclick={() => adjustRaise(-gameConfig.raise.stepBb)}
					class="action-button w-11 h-11 rounded-lg active:scale-95 flex items-center justify-center font-[Oswald] font-bold text-lg"
					style={tokenVars(themeConfig.actionPanel.neutralButton)}
				>
					−
				</button>

				<!-- Number input field -->
				<div class="flex-1 relative">
					<input
						bind:this={inputRef}
						type="text"
						inputmode="decimal"
						bind:value={raiseAmount}
						onblur={validateRaise}
						onkeydown={handleRaiseKeydown}
						class="w-full h-11 px-3 pr-10 rounded-lg border
							text-center font-[Oswald] font-extrabold text-lg tabular-nums
							outline-none transition-all action-input"
						style={raiseInputStyle}
					/>
					<span class="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-[Oswald]" style="color: {themeConfig.actionPanel.raiseInput.unitText}">{gameConfig.rules.blinds.unitLabel}</span>
				</div>

				<!-- Plus button (44px touch target per Apple HIG) -->
				<button
					onclick={() => adjustRaise(gameConfig.raise.stepBb)}
					class="action-button w-11 h-11 rounded-lg active:scale-95 flex items-center justify-center font-[Oswald] font-bold text-lg"
					style={tokenVars(themeConfig.actionPanel.neutralButton)}
				>
					+
				</button>
			</div>

			<!-- Pot % display -->
			{#if $pot > 0}
				<div class="mt-2 text-center">
					<span class="text-[10px] font-[Oswald] text-white/30 tracking-wide">
						{raiseAsPotPct}% of {uiConfig.labels.common.pot}
					</span>
				</div>
			{/if}
		</div>
	{/if}

	<!-- ===== ALL IN Confirmation ===== -->
	{#if showAllInConfirm}
		<div class="px-3 pb-3 animate-slide-up">
			<div class="border rounded-xl p-3 flex items-center justify-between gap-3" style={allInPromptStyle}>
				<span class="text-sm font-[Oswald] font-bold" style="color: {themeConfig.actions.buttons.allin.text}">{uiConfig.confirmation.allInPromptPrefix} {$heroStack.toFixed(1)} {gameConfig.rules.blinds.unitLabel}?</span>
				<div class="flex items-center gap-2">
					<button
						onclick={cancelAllIn}
						class="action-button px-4 py-2 rounded-lg text-xs font-[Oswald] font-bold active:scale-95"
						style={tokenVars(themeConfig.actionPanel.neutralButton)}
					>
						{uiConfig.confirmation.cancelLabel}
					</button>
					<button
						onclick={confirmAllIn}
						class="action-button px-4 py-2 rounded-lg text-xs font-[Oswald] font-bold active:scale-95"
						style={tokenVars(themeConfig.actions.buttons.allin)}
					>
						{uiConfig.confirmation.confirmLabel}
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- ===== Main action buttons (FOLD / CALL / RAISE) ===== -->
	<div class="flex items-stretch gap-2 px-3">
		<!-- FOLD: Dark red -->
		{#if $availableActions.canFold}
			<button
				onclick={handleFold}
				class="action-button flex-1 py-3.5 rounded-xl font-[Oswald] font-bold text-sm tracking-wide hover:-translate-y-0.5 active:scale-[0.97]"
				style={tokenVars(themeConfig.actions.buttons.fold)}
			>
				{uiConfig.labels.actions.fold}
			</button>
		{/if}

		<!-- CHECK: Dark green -->
		{#if $availableActions.canCheck}
			<button
				onclick={handleCheck}
				class="action-button flex-1 py-3.5 rounded-xl font-[Oswald] font-bold text-sm tracking-wide hover:-translate-y-0.5 active:scale-[0.97]"
				style={tokenVars(themeConfig.actions.buttons.check)}
			>
				{uiConfig.labels.actions.check}
			</button>
		{/if}

		<!-- CALL: Dark green -->
		{#if $availableActions.canCall}
			<button
				onclick={handleCall}
				class="action-button flex-1 py-3.5 rounded-xl font-[Oswald] font-bold text-sm tracking-wide hover:-translate-y-0.5 active:scale-[0.97]"
				style={tokenVars(themeConfig.actions.buttons.call)}
			>
				<span>{uiConfig.labels.actions.call}</span>
				<span class="block text-[10px] font-mono mt-0.5 tabular-nums" style="color: {themeConfig.actions.buttons.call.mutedText}">{$availableActions.callAmount.toFixed(1)} {gameConfig.rules.blinds.unitLabel}</span>
			</button>
		{/if}

		<!-- RAISE: Dark blue -->
		{#if $availableActions.canRaise}
			<button
				onclick={handleRaise}
				class="action-button flex-1 py-3.5 rounded-xl font-[Oswald] font-bold text-sm tracking-wide hover:-translate-y-0.5 active:scale-[0.97]"
				style={tokenVars(themeConfig.actions.buttons.raise, showRaisePanel ? 2 : 1)}
			>
				{#if showRaisePanel}
					<span>{actionLabelTo}</span>
					<span class="block text-[11px] font-mono mt-0.5 tabular-nums">{raiseAmount} {gameConfig.rules.blinds.unitLabel}</span>
				{:else}
					{actionLabel}
				{/if}
			</button>
		{/if}
	</div>

	<!-- ===== Fast Fold (when it's not hero's turn) ===== -->
	{#if $availableActions.canFastFold}
		<div class="mt-2 px-3">
			<button
				onclick={handleFastFold}
				class="action-button w-full py-2.5 rounded-xl text-[11px] font-[Oswald] font-bold tracking-wide active:scale-[0.98]"
				style={tokenVars(themeConfig.actions.buttons.fastFold)}
			>
				{uiConfig.labels.common.fastFold}
			</button>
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
