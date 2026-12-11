<script>
	// Atmosphere image made with an image model: always labelled as a visualisation, never passed off as a photo.
	let { name, alt = '', w = 1920, h = 823, caption = 'визуализация', eager = false, cls = '' } = $props();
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
	{#if caption}<figcaption>{caption}</figcaption>{/if}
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
