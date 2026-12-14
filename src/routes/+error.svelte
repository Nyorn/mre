<script>
	import Viz from '#lib/Viz.svelte';
	import { page } from '$app/state';
	import { stage } from '#lib/stage/state.svelte.js';
	import { L, pick } from '#lib/i18n/index.svelte.js';
	const DICT = {
		ru: { h1: 'Здесь только море', p: 'Такой страницы нет. Возможно, объект уже продан.', cta: 'Ко всем объектам' },
		en: { h1: 'Only the sea here', p: 'This page does not exist. The property may already be sold.', cta: 'See all properties' },
		bg: { h1: 'Тук има само море', p: 'Такава страница няма. Възможно е имотът вече да е продаден.', cta: 'Към всички имоти' }
	};
	const T = $derived(pick(DICT));
	$effect(() => {
		stage.dim = 0.6;
	});
</script>

<svelte:head><title>{page.status} · Sea Estate</title><meta name="robots" content="noindex" /></svelte:head>

<Viz name="empty-beach" cls="bg" eager alt="" w={1920} h={1080} />
<article class="page">
	<p class="kicker">{page.status}</p>
	<h1>{T.h1}</h1>
	<p>{T.p}</p>
	<a class="cta" href={L('/')}><span>{T.cta}</span><span class="arr">→</span></a>
</article>

<style>
	.page {
		min-height: 100dvh;
		display: grid;
		align-content: end;
		justify-items: start;
		gap: 18px;
		padding: 120px var(--gutter) 80px;
	}
	.kicker {
		color: var(--accent);
	}
	h1 {
		font-size: clamp(40px, 6vw, 84px);
		font-weight: 500;
		letter-spacing: -0.045em;
		line-height: 0.95;
	}
	p {
		color: var(--muted);
	}
	:global(figure.viz.bg) {
		position: fixed;
		inset: 0;
		z-index: 1; /* opaque over the map: nothing of the diorama shows through */
	}
	:global(figure.viz.bg)::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, rgba(6, 12, 16, 0.92) 5%, rgba(6, 12, 16, 0.35) 55%, transparent);
	}
	:global(figure.viz.bg img) {
		filter: brightness(0.78);
	}
	.page {
		position: relative;
		z-index: 2;
	}
</style>
