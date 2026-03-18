<script lang="ts">
	import type { Card } from '$lib/engine/deck';
	import { themeConfig } from '../../config/theme';
	import { uiConfig } from '../../config/ui';

	let { card, faceDown = false, small = false, hero = false, highlight = false, dealt = false, delay = 0 }:
		{ card?: Card; faceDown?: boolean; small?: boolean; hero?: boolean; highlight?: boolean; dealt?: boolean; delay?: number } = $props();

	const sizePreset = $derived(
		hero
			? uiConfig.cardSizes.hero
			: small
				? uiConfig.cardSizes.opponent
				: uiConfig.cardSizes.community
	);

	const sizeStyle = $derived(`width: ${sizePreset.widthPx}px; height: ${sizePreset.heightPx}px;`);
	const suitTheme = $derived(card ? themeConfig.cards.suits[card.suit] : themeConfig.cards.suits.s);
	const frontStyle = $derived(
		[
			sizeStyle,
			`border: 1.5px solid ${suitTheme.border}`,
			`box-shadow: 0 4px 12px ${suitTheme.shadow}`,
			`background: linear-gradient(to bottom, ${suitTheme.background.from}, ${suitTheme.background.to})`,
			`animation-delay: ${delay}ms`,
		].join('; ')
	);
	const backStyle = $derived(
		[
			sizeStyle,
			`animation-delay: ${delay}ms`,
		].join('; ')
	);
	const backBackgroundStyle = $derived(
		`background: linear-gradient(to bottom right, ${themeConfig.cards.back.background.from}, ${themeConfig.cards.back.background.to});`
	);
	const backOverlayStyle = $derived(
		`background: ${themeConfig.cards.back.overlay} 0 0 / 8px 8px;`
	);
	const backInnerBorderStyle = $derived(`border-color: ${themeConfig.cards.back.border}66;`);
	const backEmblemStyle = $derived(`color: ${themeConfig.cards.back.emblem};`);
	const surfaceTextureStyle = $derived(
		'background: linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 50%, rgba(0,0,0,0.1) 100%);'
	);
</script>

{#if faceDown || !card}
	<!-- Card back: red gradient + check pattern -->
	<div
		class="{sizePreset.radiusClass} card-back select-none shrink-0 relative overflow-hidden
			{dealt ? 'animate-card-deal' : ''}"
		style={backStyle}
	>
		<div class="absolute inset-0 rounded-inherit" style={backBackgroundStyle}></div>
		<div class="absolute inset-0 opacity-[0.15] rounded-inherit"
			style={backOverlayStyle}></div>
		<div class="absolute inset-[3px] rounded-inherit border" style={backInnerBorderStyle}></div>
		<div class="absolute inset-0 flex items-center justify-center">
			<div class="opacity-30 {sizePreset.suitTextClass} font-bold" style={backEmblemStyle}>{themeConfig.cards.suits.s.symbol}</div>
		</div>
	</div>
{:else}
	<!-- Card face: suit-colored background + white text -->
	<div
		class="{sizePreset.radiusClass} select-none shrink-0 relative overflow-hidden cursor-default
			{highlight ? 'ring-2 ring-yellow-400/80 shadow-yellow-400/20' : ''}
			{dealt ? 'animate-card-deal' : ''}
			hover:-translate-y-1 hover:scale-[1.03] transition-transform duration-200"
		style={frontStyle}
	>
		<!-- Inner subtle texture -->
		<div class="absolute inset-0 opacity-[0.06]"
			style={surfaceTextureStyle}></div>

		<!-- Corner suits (top-left, bottom-right) -->
		<div class="absolute top-[3px] left-[4px] {sizePreset.cornerSuitTextClass} text-white/50 leading-none">{suitTheme.symbol}</div>
		<div class="absolute bottom-[3px] right-[4px] {sizePreset.cornerSuitTextClass} text-white/50 leading-none rotate-180">{suitTheme.symbol}</div>

		<!-- Center: Rank (large, bold) -->
		<div class="absolute inset-0 flex flex-col items-center justify-center text-white drop-shadow-md">
			<span class="{sizePreset.rankTextClass} font-[Oswald] font-black leading-none tracking-tight">{card.rank}</span>
			<span class="{sizePreset.suitTextClass} leading-none mt-0.5 opacity-90">{suitTheme.symbol}</span>
		</div>
	</div>
{/if}

<style>
	.rounded-inherit {
		border-radius: inherit;
	}

	@keyframes cardDeal {
		0% {
			opacity: 0;
			transform: translateY(-16px) rotateX(40deg);
		}
		100% {
			opacity: 1;
			transform: translateY(0) rotateX(0deg);
		}
	}
	:global(.animate-card-deal) {
		animation: cardDeal 0.35s ease-out both;
	}
</style>
