<script>
	// Atmosphere image made with an image model: always labelled as a visualisation, never passed off as a photo.
	import { pick } from '#lib/i18n/index.svelte.js';
	const CAPTION = { ru: 'визуализация', en: 'visualisation', bg: 'визуализация' };
	// caption: omit for the default label in the current language, pass '' to hide it
	let { name, alt = '', w = 1920, h = 823, caption = undefined, eager = false, cls = '' } = $props();
	const cap = $derived(caption ?? pick(CAPTION));
</script>

<figure class="viz {cls}">
	<img
		src="/viz/{name}-1920.webp"
		srcset="/viz/{name}-960.webp 960w, /viz/{name}-1920.webp 1920w"
		sizes="100vw"
		{alt}
		width={w}
		height={h}
		loading={eager ? 'eager' : 'lazy'}
		decoding="async"
	/>
	{#if cap}<figcaption>{cap}</figcaption>{/if}
</figure>

<style>
	.viz {
		position: relative;
		margin: 0;
		overflow: hidden;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	figcaption {
		position: absolute;
		right: 12px;
		bottom: 10px;
		font-size: 11px;
		letter-spacing: 0.08em;
		color: rgba(255, 255, 255, 0.72);
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.6);
	}
</style>
