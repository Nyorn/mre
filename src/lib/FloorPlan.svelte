<script>
	// Isometric apartment scheme: rooms as soft tiles, hover/tap shows that room's photos.
	import { trackOnce } from '#lib/track.js';
	let { plan, photos = [], onOpen = () => {} } = $props();
	$effect(() => {
		if (act) trackOnce('plan_use', { object: location.pathname.split('/')[2] || '' });
	});
	let act = $state(null);
	const R = $derived(plan.rooms);
	const box = $derived.by(() => {
		const xs = R.flatMap((r) => [r.x, r.x + r.w]), ys = R.flatMap((r) => [r.y, r.y + r.h]);
		return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
	});
	const room = $derived(R.find((r) => r.id === act) ?? null);
</script>

<div class="fp">
	<div class="stage3d">
		<svg viewBox="{box.x - 0.4} {box.y - 0.4} {box.w + 0.8} {box.h + 0.8}" class="iso" aria-label="Схема квартиры">
			{#each R as r (r.id)}
				<g
					class="room"
					class:open={r.open}
					class:act={act === r.id}
					role="button"
					tabindex="0"
					aria-label={r.name}
					onpointerenter={() => (act = r.id)}
					onfocus={() => (act = r.id)}
					onclick={() => (act = r.id)}
					onkeydown={(e) => e.key === 'Enter' && r.photos?.length && onOpen(r.photos[0])}
				>
					<rect x={r.x + 0.06} y={r.y + 0.06} width={r.w - 0.12} height={r.h - 0.12} rx="0.12" />
					<text x={r.x + r.w / 2} y={r.y + r.h / 2} text-anchor="middle" dominant-baseline="middle">{r.name}</text>
				</g>
			{/each}
		</svg>
	</div>
	<div class="side">
		{#if room}
			<p class="rn">{room.name}</p>
			{#if room.note}<p class="rnote">{room.note}</p>{/if}
			<div class="thumbs">
				{#each room.photos ?? [] as i}
					{#if photos[i]}
						<button onclick={() => onOpen(i)} aria-label="Фото: {room.name}"><img src={photos[i].thumb} alt={room.name} loading="lazy" /></button>
					{/if}
				{/each}
			</div>
		{:else}
			<p class="rnote">Наведите на комнату, чтобы увидеть её фото.</p>
		{/if}
		{#if plan.concept}<p class="concept">Концепт-схема по фото и описанию, не обмерный план. Пропорции условные.</p>{/if}
	</div>
</div>

<style>
	.fp {
		overflow: hidden;
		display: grid;
		grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
		gap: 24px;
		align-items: center;
	}
	.stage3d {
		perspective: 1400px;
		padding: 20px 0 40px;
	}
	.iso {
		width: 100%;
		overflow: visible;
		transform: rotateX(52deg) rotateZ(-38deg);
		transform-origin: 50% 60%;
		filter: drop-shadow(0 18px 26px rgba(0, 0, 0, 0.45));
	}
	.room {
		cursor: pointer;
		outline: none;
	}
	.room rect {
		fill: rgba(236, 232, 222, 0.1);
		stroke: rgba(236, 232, 222, 0.55);
		stroke-width: 0.06;
		transition:
			fill 0.35s,
			stroke 0.35s;
	}
	.room.open rect {
		fill: rgba(140, 190, 200, 0.08);
		stroke-dasharray: 0.25 0.18;
	}
	.room.act rect,
	.room:focus-visible rect {
		fill: rgba(255, 200, 140, 0.28);
		stroke: #ffd29a;
	}
	.room text {
		font-size: 0.42px;
		fill: var(--ink);
		pointer-events: none;
		letter-spacing: 0.01em;
	}
	.side {
		display: grid;
		gap: 10px;
		align-content: start;
	}
	.rn {
		font-size: 22px;
	}
	.rnote {
		color: var(--muted);
		font-size: 14px;
	}
	.thumbs {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 6px;
	}
	.thumbs button {
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
		aspect-ratio: 3 / 4;
		overflow: hidden;
	}
	.thumbs img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.concept {
		margin-top: 8px;
		font-size: 12px;
		color: var(--muted);
		border-left: 2px solid rgba(255, 210, 154, 0.5);
		padding-left: 10px;
	}
	@media (max-width: 760px) {
		.fp {
			grid-template-columns: 1fr;
		}
		.stage3d {
			padding: 0;
			margin: -10px 0 -30px;
		}
	}
</style>
