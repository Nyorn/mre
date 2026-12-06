<script>
	// Sea and air by month (real reanalysis data, baked by tools/bake_climate.py). Swim season highlighted.
	let { climate, src = null } = $props();
	const SWIM = 21; // °C, comfortable sea
	let act = $state(new Date().getMonth());
	const c = $derived(climate[act]);
	const W = 720, H = 220, PADL = 8, PADB = 26, PADT = 18;
	const tMin = 0, tMax = 30;
	const x = (i) => PADL + (i + 0.5) * ((W - PADL * 2) / 12);
	const y = (t) => PADT + (1 - (t - tMin) / (tMax - tMin)) * (H - PADT - PADB);
	const bw = (W - PADL * 2) / 12;
	const seaPath = $derived(
		climate
			.map((m, i) => (m.sea == null ? null : `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(m.sea).toFixed(1)}`))
			.filter(Boolean)
			.join(' ')
	);
	const season = $derived(climate.map((m, i) => (m.sea >= SWIM ? i : -1)).filter((i) => i >= 0));
	const range = $derived(season.length ? `${climate[season[0]].m} – ${climate[season.at(-1)].m}` : null);
</script>

<div class="clim">
	<p class="sum">
		{#if range}Купальный сезон, море от {SWIM}°: <b>{range}</b>{/if}
	</p>
	<svg viewBox="0 0 {W} {H}" role="img" aria-label="Температура моря и воздуха по месяцам">
		{#if season.length}
			<rect class="swim" x={x(season[0]) - bw / 2} y={PADT - 10} width={bw * season.length} height={H - PADT - PADB + 10} />
		{/if}
		{#each [10, 20, 30] as t}
			<line class="grid" x1={PADL} x2={W - PADL} y1={y(t)} y2={y(t)} />
			<text class="gl" x={W - PADL} y={y(t) - 4} text-anchor="end">{t}°</text>
		{/each}
		{#each climate as m, i}
			<!-- air: day max as a soft bar from the night min -->
			<rect class="air" class:act={i === act} x={x(i) - bw * 0.16} width={bw * 0.32} y={y(m.air)} height={Math.max(2, y(m.night) - y(m.air))} rx="3" />
			<text class="ml" class:act={i === act} x={x(i)} y={H - 8} text-anchor="middle">{m.m}</text>
			<rect class="hit" x={x(i) - bw / 2} y="0" width={bw} height={H} role="button" tabindex="0" aria-label={m.m} onpointerenter={() => (act = i)} onfocus={() => (act = i)} onclick={() => (act = i)} onkeydown={() => {}} />
		{/each}
		<path class="sea" d={seaPath} />
		{#each climate as m, i}
			{#if m.sea != null}<circle class="sd" class:act={i === act} cx={x(i)} cy={y(m.sea)} r={i === act ? 5 : 3} />{/if}
		{/each}
	</svg>
	<dl>
		<div><dt>{c.m} · море</dt><dd class="s">{c.sea != null ? `${Math.round(c.sea)}°` : '—'}</dd></div>
		<div><dt>воздух днём / ночью</dt><dd>{Math.round(c.air)}° / {Math.round(c.night)}°</dd></div>
		<div><dt>солнце</dt><dd>{Math.round(c.sun)} ч в день</dd></div>
		<div><dt>дней с дождём</dt><dd>{c.rain}</dd></div>
	</dl>
	{#if src}<p class="src">Средние многолетние: воздух — {src.air}; море — {src.sea}.</p>{/if}
</div>

<style>
	.clim {
		display: grid;
		gap: 12px;
	}
	.sum {
		font-size: 14px;
		color: var(--muted);
	}
	.sum b {
		font-weight: 400;
		color: #8fd6e0;
	}
	svg {
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.swim {
		fill: rgba(120, 200, 215, 0.07);
	}
	.grid {
		stroke: var(--line);
		stroke-width: 1;
	}
	.gl,
	.ml {
		font-size: 12px;
		fill: var(--muted);
	}
	.ml.act {
		fill: var(--ink);
	}
	.air {
		fill: rgba(255, 210, 154, 0.28);
		transition: fill 0.25s;
	}
	.air.act {
		fill: rgba(255, 210, 154, 0.7);
	}
	.sea {
		fill: none;
		stroke: #8fd6e0;
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.sd {
		fill: #07161d;
		stroke: #8fd6e0;
		stroke-width: 2;
		transition: r 0.2s;
	}
	.sd.act {
		fill: #8fd6e0;
	}
	.hit {
		fill: transparent;
		cursor: pointer;
		outline: none;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(4, auto);
		justify-content: start;
		gap: 4px 32px;
		margin: 0;
	}
	dl div {
		display: grid;
		gap: 2px;
	}
	dt {
		font-size: 12px;
		color: var(--muted);
	}
	dd {
		margin: 0;
		font-size: 18px;
		font-variant-numeric: tabular-nums;
	}
	dd.s {
		color: #8fd6e0;
	}
	.src {
		font-size: 11px;
		color: var(--muted);
	}
	@media (max-width: 760px) {
		dl {
			grid-template-columns: repeat(2, auto);
		}
	}
</style>
