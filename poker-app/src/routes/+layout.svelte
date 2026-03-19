<script lang="ts">
	import '../app.css';
	let { children } = $props();
</script>

<svelte:head>
	<title>Fast Fold Poker | 最高峰の対戦ポーカーサイト</title>
	<meta name="description" content="純粋にWin Rateを競い合う、Fast Fold形式ポーカー対戦サイト" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;600;700;800;900&display=swap" rel="stylesheet" />
</svelte:head>

{@render children()}
