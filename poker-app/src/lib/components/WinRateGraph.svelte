<script lang="ts">
	import { themeConfig } from '../../config/theme';
	import { userStats } from '$lib/stores/game';
	import { onMount } from 'svelte';

	let canvas: HTMLCanvasElement;
	let container: HTMLDivElement;

	onMount(() => {
		drawGraph();
		const observer = new ResizeObserver(() => drawGraph());
		observer.observe(container);
		return () => observer.disconnect();
	});

	// Reactively redraw when userStats changes
	$effect(() => {
		const _ = $userStats;
		drawGraph();
	});

	function drawGraph() {
		if (!canvas || !container) return;

		const stats = $userStats;
		const data = stats.graphData;

		const dpr = window.devicePixelRatio || 1;
		const rect = container.getBoundingClientRect();
		canvas.width = rect.width * dpr;
		canvas.height = rect.height * dpr;
		canvas.style.width = `${rect.width}px`;
		canvas.style.height = `${rect.height}px`;

		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		ctx.scale(dpr, dpr);

		const w = rect.width;
		const h = rect.height;
		const padding = { top: 20, right: 20, bottom: 30, left: 50 };
		const plotW = w - padding.left - padding.right;
		const plotH = h - padding.top - padding.bottom;

		// Clear
		ctx.clearRect(0, 0, w, h);

		if (data.length <= 1) {
			// No data — show placeholder
			ctx.fillStyle = themeConfig.graph.placeholder;
			ctx.font = `13px ${themeConfig.graph.fontSans}`;
			ctx.textAlign = 'center';
			ctx.fillText('ハンドをプレイするとグラフが表示されます', w / 2, h / 2);
			return;
		}

		// Find min/max
		const allValues = data.flatMap((d) => [d.bb, d.evBb]);
		const minVal = Math.min(...allValues, 0);
		const maxVal = Math.max(...allValues, 0);
		const range = maxVal - minVal || 1;
		const maxHand = data[data.length - 1].hand || 1;

		const toX = (hand: number) => padding.left + (hand / maxHand) * plotW;
		const toY = (val: number) => padding.top + plotH - ((val - minVal) / range) * plotH;

		// Grid lines
		ctx.strokeStyle = themeConfig.graph.grid;
		ctx.lineWidth = 1;
		const gridLines = 5;
		for (let i = 0; i <= gridLines; i++) {
			const y = padding.top + (plotH / gridLines) * i;
			ctx.beginPath();
			ctx.moveTo(padding.left, y);
			ctx.lineTo(w - padding.right, y);
			ctx.stroke();

			const val = maxVal - (range / gridLines) * i;
			ctx.fillStyle = themeConfig.graph.axis;
			ctx.font = `10px ${themeConfig.graph.fontMono}`;
			ctx.textAlign = 'right';
			ctx.fillText(`${val.toFixed(0)}`, padding.left - 8, y + 4);
		}

		// Zero line
		const zeroY = toY(0);
		if (zeroY >= padding.top && zeroY <= padding.top + plotH) {
			ctx.strokeStyle = themeConfig.graph.zeroLine;
			ctx.lineWidth = 1;
			ctx.setLineDash([4, 4]);
			ctx.beginPath();
			ctx.moveTo(padding.left, zeroY);
			ctx.lineTo(w - padding.right, zeroY);
			ctx.stroke();
			ctx.setLineDash([]);
		}

		// X-axis labels
		ctx.fillStyle = themeConfig.graph.axis;
		ctx.font = `10px ${themeConfig.graph.fontMono}`;
		ctx.textAlign = 'center';
		for (let i = 0; i <= 4; i++) {
			const hand = Math.round((maxHand / 4) * i);
			const x = toX(hand);
			if (maxHand >= 1000) {
				ctx.fillText(`${(hand / 1000).toFixed(1)}k`, x, h - 8);
			} else {
				ctx.fillText(`${hand}`, x, h - 8);
			}
		}

		// EV line (yellow, behind)
		ctx.strokeStyle = themeConfig.graph.evLine;
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		data.forEach((d, i) => {
			const x = toX(d.hand);
			const y = toY(d.evBb);
			if (i === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		});
		ctx.stroke();

		// Win Rate line (green, front)
		ctx.strokeStyle = themeConfig.graph.winRate;
		ctx.lineWidth = 2;
		ctx.beginPath();
		data.forEach((d, i) => {
			const x = toX(d.hand);
			const y = toY(d.bb);
			if (i === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		});
		ctx.stroke();

		// Fill under win rate line
		const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + plotH);
		gradient.addColorStop(0, themeConfig.graph.fillStart);
		gradient.addColorStop(1, themeConfig.graph.fillEnd);
		ctx.fillStyle = gradient;
		ctx.beginPath();
		data.forEach((d, i) => {
			const x = toX(d.hand);
			const y = toY(d.bb);
			if (i === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		});
		ctx.lineTo(toX(data[data.length - 1].hand), toY(0));
		ctx.lineTo(toX(0), toY(0));
		ctx.closePath();
		ctx.fill();
	}
</script>

<div class="w-full h-full" bind:this={container}>
	<canvas bind:this={canvas} class="w-full h-full"></canvas>
</div>
