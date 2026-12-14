<script>
	// Знак «Берег»: реальная береговая линия Болгарии (OSM, та же, что на 3D-сцене), море заштриховано как на морской карте.
	import { pick } from '#lib/i18n/index.svelte.js';
	let { size = 30, title = '', tag = true } = $props();
	const id = `lg${Math.random().toString(36).slice(2, 8)}`;
</script>

<span class="logo">
	<svg viewBox="0 0 100 100" width={size} height={size} role={title ? 'img' : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : 'true'}>
		<defs>
			<clipPath id="{id}c"><circle cx="50" cy="50" r="46" /></clipPath>
			<clipPath id="{id}s"><path d="M62.5 -4.0 C62.5 -2.0 62.9 3.8 62.5 8.0 C62.0 12.2 60.2 17.0 59.7 21.4 C59.3 25.7 60.3 31.4 59.9 34.0 C59.5 36.6 59.3 36.4 57.3 36.9 C55.4 37.5 50.8 36.1 48.2 37.4 C45.5 38.7 42.9 40.6 41.6 44.7 C40.4 48.8 42.9 57.3 40.8 61.8 C38.8 66.3 30.1 69.7 29.2 71.8 C28.4 74.0 33.1 71.2 35.8 74.6 C38.5 77.9 43.8 87.1 45.4 92.0 C47.0 96.9 45.4 102.0 45.4 104.0 L110 104 L110 -4 Z" /></clipPath>
		</defs>
		<g clip-path="url(#{id}c)">
			<path clip-path="url(#{id}s)" d="M0 14H100M0 23H100M0 32H100M0 41H100M0 50H100M0 59H100M0 68H100M0 77H100M0 86H100M0 95H100" stroke="currentColor" stroke-width="3.2" opacity="0.9" />
			<path class="coast" d="M62.5 -4.0 C62.5 -2.0 62.9 3.8 62.5 8.0 C62.0 12.2 60.2 17.0 59.7 21.4 C59.3 25.7 60.3 31.4 59.9 34.0 C59.5 36.6 59.3 36.4 57.3 36.9 C55.4 37.5 50.8 36.1 48.2 37.4 C45.5 38.7 42.9 40.6 41.6 44.7 C40.4 48.8 42.9 57.3 40.8 61.8 C38.8 66.3 30.1 69.7 29.2 71.8 C28.4 74.0 33.1 71.2 35.8 74.6 C38.5 77.9 43.8 87.1 45.4 92.0 C47.0 96.9 45.4 102.0 45.4 104.0" />
		</g>
		<circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="3" />
	</svg>
	{#if tag}<span class="t"><b>Sea Estate</b><small>{pick({ ru: 'Недвижимость у моря · Болгария', en: 'Seaside property · Bulgaria', bg: 'Имоти край морето · България' })}</small></span>{/if}
</span>

<style>
	.logo {
		display: inline-flex;
		align-items: center;
		gap: 11px;
	}
	svg {
		display: block;
		flex: none;
	}
	.coast {
		fill: none;
		stroke: var(--accent);
		stroke-width: 4;
		stroke-linejoin: round;
		stroke-linecap: round;
		filter: drop-shadow(0 0 3px rgba(255, 199, 122, 0.5));
	}
	.t {
		display: grid;
		gap: 5px;
	}
	b {
		font-weight: 500;
		font-size: 18px;
		letter-spacing: -0.02em;
		line-height: 1;
	}
	small {
		font-size: 9.5px;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		opacity: 0.65;
		line-height: 1;
	}
	@media (max-width: 760px) {
		small {
			display: none;
		}
		.logo {
			gap: 8px;
		}
		svg {
			width: 26px;
			height: 26px;
		}
		b {
			font-size: 16px;
		}
	}
</style>
