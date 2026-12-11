<script>
	// Journal: a paper-coloured editorial section that covers the 3D stage (and pauses it to save the battery).
	import '@fontsource-variable/lora/wght.css';
	import { onMount } from 'svelte';
	import { holdStage, stage } from '#lib/stage/state.svelte.js';
	let { children } = $props();
	onMount(() => {
		stage.dim = 1;
		return holdStage();
	});
</script>

<div class="journal">
	{@render children()}
</div>

<style>
	.journal {
		--paper: #f1ece3;
		--paper2: #e8e1d5;
		--ink-d: #172024;
		--ink-m: #56625f;
		--rule: rgba(23, 32, 36, 0.14);
		--sea: #0d5560;
		--serif: 'Lora Variable', Georgia, 'Times New Roman', serif;
		position: relative;
		z-index: 2;
		background: var(--paper);
		color: var(--ink-d);
		min-height: 100dvh;
	}
	.journal :global(::selection) {
		background: #f5d9a8;
	}
	/* the 3D stage is paused here: no ambient sound toggle */
	:global(body:has(.journal) .sound) {
		display: none;
	}
</style>
