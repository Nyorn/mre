<script>
	import { stage } from '#lib/stage/state.svelte.js';
	import { formatDistance } from '#lib/geo/math.js';

	let { data } = $props();
	const words = ['Дом', 'на', 'первой', 'линии'];
	const listOn = $derived(stage.phase === 'over' || !stage.webgl);
	let scrolled = $state(0);
	let listOpen = $state(false);
	$effect(() => {
		if (!stage.explore) listOpen = false;
	});
	const heroOn = $derived(
		((['intro', 'turn', 'over'].includes(stage.phase) && !stage.explore) || !stage.webgl) && scrolled < 0.08
	);
	const DAY = [
		{ name: 'Рассвет', time: '06:10', at: 0 },
		{ name: 'День', time: '13:00', at: 0.34 },
		{ name: 'Закат', time: '19:40', at: 0.68 },
		{ name: 'Ночь', time: '23:30', at: 1 }
	];
	// interludes between chapters: local progress 0..1 while the camera travels from one time of day to the next
	const seg = (k) => Math.min(1, Math.max(0, (scrolled - DAY[k].at) / (DAY[k + 1].at - DAY[k].at)));
	const bell = (x) => Math.max(0, Math.min(1, 1 - Math.abs(x - 0.5) / 0.3)) ** 1.5;
	const lerpTime = (a, b, x) => {
		const [ah, am] = a.split(':').map(Number), [bh, bm] = b.split(':').map(Number);
		const m = Math.round(ah * 60 + am + (bh * 60 + bm - ah * 60 - am) * x);
		return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
	};
	const storyOn = $derived(stage.phase === 'over' && stage.webgl && !stage.explore);
	const i0 = $derived(seg(0)), i1 = $derived(seg(1)), i2 = $derived(seg(2));
	const interAmt = $derived(storyOn ? Math.max(bell(i0), bell(i1), bell(i2)) : 0);
	$effect(() => {
		stage.inter = interAmt;
		return () => (stage.inter = 0);
	});
	const active = $derived(DAY.reduce((b, d, i) => (Math.abs(d.at - scrolled) < Math.abs(DAY[b].at - scrolled) ? i : b), 0));
	function onScroll() {
		const max = document.documentElement.scrollHeight - innerHeight;
		scrolled = max > 0 ? Math.min(1, scrollY / max) : 0;
		stage.day = scrolled;
	}
	function jump(at) {
		const max = document.documentElement.scrollHeight - innerHeight;
		scrollTo({ top: at * max, behavior: 'smooth' });
	}
	$effect(() => {
		stage.dim = 0;
		onScroll();
		return () => (stage.day = 0);
	});
</script>

<svelte:head>
	<title>Sea Estate — недвижимость на первой линии болгарского побережья</title>
	<meta
		name="description"
		content="Несколько отобранных объектов на Черноморском побережье Болгарии: Балчик, Свети Влас, Несебр, Созополь. У каждого честно измерено расстояние до моря."
	/>
</svelte:head>

<section class="hero" class:on={heroOn || (stage.explore && scrolled < 0.08)} class:aside={stage.explore} style:--base={stage.phase === 'intro' ? '0.9s' : '0.05s'} aria-labelledby="h">
	<h1 id="h">
		{#each words as w, i}
			<span class="w" style:--i={i}><span>{w}</span></span>{' '}
		{/each}
	</h1>
	<p>Несколько объектов на болгарском побережье. У каждого честно измерено расстояние до воды.</p>
</section>

<svelte:window onscroll={onScroll} onresize={onScroll} />

<div class="story" class:on={stage.phase === 'over' || !stage.webgl} class:aside={stage.explore}>
	<div class="gap" aria-hidden="true"></div>
	<section class="chapter c1" aria-labelledby="c1">
		<small>День · побережье</small>
		<h2 id="c1">378 километров моря</h2>
		<p>
			От Дуранкулака на севере до Резово у турецкой границы. Скалы и тихие бухты на севере, длинные песчаные пляжи на
			юге. Мы берём в работу только то, что стоит у воды.
		</p>
	</section>
	<div class="gap" aria-hidden="true"></div>
	<section class="chapter c2" aria-labelledby="c2">
		<small>Закат · метраж</small>
		<h2 id="c2">Честное расстояние до воды</h2>
		<p>
			«Первая линия» в объявлениях часто значит «где-то недалеко». Мы меряем путь от дома до реальной береговой линии
			по картам OpenStreetMap и показываем его на макете.
		</p>
	</section>
	<div class="gap" aria-hidden="true"></div>
	<section class="chapter c3" aria-labelledby="c3">
		<small>Ночь · подбор</small>
		<h2 id="c3">Огни, которые станут вашими</h2>
		<p>Расскажите, какой берег вам ближе. Подберём объект, покажем его вживую и проведём сделку до ключей.</p>
		<a class="cta" href="/kontakty">Подобрать объект</a>
	</section>
</div>

<!-- transitions: one detail per change of light, driven by scroll -->
<div class="inter" class:on={storyOn} aria-hidden="true">
	<div class="it sun" style:opacity={bell(i0)} style:--t={i0}>
		<svg viewBox="0 0 400 210">
			<path class="arc" d="M10 200 A190 190 0 0 1 390 200" pathLength="1" />
			<line x1="0" y1="200" x2="400" y2="200" />
			<g style:transform={`rotate(${-180 + i0 * 90}deg)`} style:transform-origin="200px 200px">
				<circle cx="390" cy="200" r="9" class="disc" />
				<circle cx="390" cy="200" r="26" class="halo" />
			</g>
		</svg>
		<b class="clock">{lerpTime('06:10', '13:00', i0)}</b>
		<span>Солнце встаёт прямо из моря — восток здесь это вода</span>
	</div>
	<div class="it ruler" style:opacity={bell(i1)} style:--t={i1}>
		<div class="scale">
			{#each [['0', 0], ['100 м', 0.1], ['250 м', 0.25], ['500 м', 0.5], ['1 км', 1]] as [l, x]}
				<i style:left="{x * 100}%" class:hit={i1 * 1.6 - 0.25 > x} class:minor={x === 0.1}><em>{l}</em></i>
			{/each}
			<s style:scale="{Math.min(1, Math.max(0, i1 * 1.6 - 0.25))} 1"></s>
		</div>
		<b class="clock">{lerpTime('13:00', '19:40', i1)}</b>
		<span>Каждый метр до воды — по реальной береговой линии</span>
	</div>
	<div class="it lights" style:opacity={bell(i2)} style:--t={i2}>
		<div class="counts">
			<p><b>{Math.round(66688 * Math.min(1, i2 * 1.7)).toLocaleString('ru-RU')}</b><span>домов на макете</span></p>
			<p><b>{Math.round(2600 * Math.min(1, Math.max(0, i2 * 1.7 - 0.15))).toLocaleString('ru-RU')}</b><span>огней на дорогах</span></p>
			<p><b>4</b><span>маяка зажигаются</span></p>
		</div>
		<b class="clock">{lerpTime('19:40', '23:30', i2)}</b>
		<span>Побережье включает огни</span>
	</div>
</div>

<nav class="day" class:on={stage.phase === 'over' && stage.webgl && !stage.explore} aria-label="Время суток на макете">
	{#each DAY as d, i}
		<button class:act={i === active} onclick={() => jump(d.at)}>
			<i></i><span>{d.name}</span><b>{d.time}</b>
		</button>
	{/each}
</nav>

<section class="index" class:on={listOn} style:--inter={interAmt} class:away={scrolled > 0.08 && !stage.explore} class:aside={stage.explore && !listOpen} id="objects" aria-labelledby="objh">
	{#if stage.explore}<button class="tab" onclick={() => (listOpen = !listOpen)} aria-expanded={listOpen}>{listOpen ? 'Скрыть' : 'Объекты'}</button>{/if}
	<h2 id="objh">Объекты на карте</h2>
	<ol>
		{#each data.properties as p (p.slug)}
			<li>
				<a href="/objects/{p.slug}">
					<span class="t">{p.title}</span>
					<em>{formatDistance(p.sea.meters)} до моря</em>
				</a>
			</li>
		{/each}
	</ol>
	<p class="note">Пока демо-объекты: данные условные, расстояния настоящие.</p>
</section>

<style>
	/* the story makes <main> tall: let clicks fall through to the map and its labels */
	:global(main:has(.story)) {
		pointer-events: none;
	}
	.story {
		position: relative;
		z-index: 2;
		pointer-events: none;
		padding-top: 100vh;
		opacity: 0;
		transition: opacity 0.8s var(--ease);
	}
	.story.on {
		opacity: 1;
	}
	.story .chapter > *,
	section.hero {
		transition:
			opacity 0.8s var(--ease),
			translate 0.9s var(--ease);
	}
	.story.aside .chapter > *,
	section.hero.aside {
		translate: calc(-100% - 2 * var(--gutter)) 0;
		opacity: 0;
	}
	.index.on.aside {
		translate: calc(100% + var(--gutter)) 0;
	}
	.tab {
		position: absolute;
		left: -46px;
		top: 0;
		writing-mode: vertical-rl;
		rotate: 180deg;
		padding: 12px 8px;
		border: 1px solid var(--line);
		background: rgba(3, 9, 13, 0.6);
		backdrop-filter: blur(6px);
		color: var(--ink);
		font: inherit;
		font-size: 12px;
		letter-spacing: 0.12em;
		cursor: pointer;
	}
	.tab:hover {
		border-color: var(--accent);
	}
	.gap {
		height: 100vh;
	}
	.inter {
		position: fixed;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		display: grid;
		place-items: center;
		opacity: 0;
		transition: opacity 0.6s var(--ease);
	}
	.inter.on {
		opacity: 1;
	}
	.it {
		grid-area: 1 / 1;
		display: grid;
		justify-items: center;
		gap: 14px;
		text-align: center;
		translate: 0 calc((0.5 - var(--t)) * 60px);
		text-shadow: 0 2px 24px rgba(0, 0, 0, 0.7);
	}
	.it::before {
		content: '';
		position: absolute;
		inset: -18% -30%;
		background: radial-gradient(closest-side, rgba(2, 6, 10, 0.55), transparent);
		z-index: -1;
	}
	.it {
		position: relative;
	}
	.it > span {
		font-size: 14px;
		letter-spacing: 0.06em;
		color: rgba(236, 239, 232, 0.85);
	}
	.clock {
		font-weight: 400;
		font-size: clamp(64px, 11vw, 150px);
		line-height: 0.9;
		letter-spacing: -0.04em;
		font-variant-numeric: tabular-nums;
		color: var(--ink);
	}
	.sun svg {
		width: min(420px, 70vw);
		overflow: visible;
		margin-bottom: -40px;
	}
	.sun .arc {
		fill: none;
		stroke: rgba(255, 220, 170, 0.5);
		stroke-width: 1;
		stroke-dasharray: 1;
		stroke-dashoffset: calc(1 - var(--t) * 0.55);
	}
	.sun line {
		stroke: rgba(255, 255, 255, 0.2);
	}
	.sun .disc {
		fill: #ffe2b0;
	}
	.sun .halo {
		fill: rgba(255, 200, 130, 0.18);
	}
	.ruler .scale {
		position: relative;
		width: min(640px, 80vw);
		height: 40px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.2);
		margin-bottom: 18px;
	}
	.ruler s {
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1px;
		height: 2px;
		background: var(--accent);
		transform-origin: left;
		box-shadow: 0 0 12px var(--accent);
	}
	.ruler i {
		position: absolute;
		bottom: 0;
		width: 1px;
		height: 12px;
		background: rgba(255, 255, 255, 0.35);
		transition: background 0.3s;
	}
	.ruler i.hit {
		background: var(--accent);
	}
	.ruler em {
		position: absolute;
		bottom: 18px;
		left: 50%;
		translate: -50% 0;
		font-style: normal;
		font-size: 12px;
		white-space: nowrap;
		color: var(--muted);
		transition: color 0.3s;
	}
	.ruler i.hit em {
		color: var(--ink);
	}
	.counts {
		display: flex;
		gap: clamp(24px, 5vw, 64px);
		margin-bottom: 10px;
	}
	.counts p {
		display: grid;
		gap: 4px;
		margin: 0;
	}
	.counts b {
		font-weight: 400;
		font-size: clamp(22px, 2.6vw, 34px);
		font-variant-numeric: tabular-nums;
		color: #ffd29a;
		text-shadow: 0 0 18px rgba(255, 180, 100, 0.5);
	}
	.counts span {
		font-size: 12px;
		color: var(--muted);
	}
	@media (prefers-reduced-motion: reduce) {
		.it {
			translate: none;
		}
	}
	.chapter {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding: 0 var(--gutter) clamp(110px, 16vh, 170px);
		max-width: calc(560px + 2 * var(--gutter));
	}
	.chapter {
		position: relative;
	}
	.chapter::before {
		content: '';
		position: absolute;
		left: 0;
		bottom: 0;
		width: min(760px, 70vw);
		height: 70%;
		background: radial-gradient(80% 70% at 15% 75%, rgba(2, 6, 10, 0.62), transparent 70%);
		pointer-events: none;
		z-index: -1;
	}
	.chapter small {
		font-size: 11px;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--accent);
	}
	.chapter h2 {
		margin: 12px 0 16px;
		font-weight: 500;
		font-size: clamp(34px, 4.6vw, 64px);
		line-height: 1;
		letter-spacing: -0.035em;
		text-shadow: 0 2px 30px rgba(0, 0, 0, 0.6);
	}
	.chapter p {
		font-size: 17px;
		line-height: 1.55;
		color: rgba(236, 239, 232, 0.85);
		text-shadow: 0 1px 14px rgba(0, 0, 0, 0.8);
		max-width: 470px;
	}
	.cta {
		pointer-events: auto;
		align-self: flex-start;
		margin-top: 24px;
		padding: 13px 20px;
		border: 1px solid var(--accent);
		color: var(--ink);
		text-decoration: none;
		background: rgba(3, 9, 13, 0.4);
		backdrop-filter: blur(6px);
		transition: background 0.3s;
	}
	.cta:hover {
		background: rgba(255, 190, 120, 0.15);
	}
	.day {
		position: fixed;
		left: 50%;
		top: 72px;
		translate: -50% 0;
		z-index: 9;
		display: flex;
		gap: 2px;
		padding: 4px;
		border: 1px solid var(--line);
		background: rgba(3, 9, 13, 0.45);
		backdrop-filter: blur(8px);
		border-radius: 999px;
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.6s var(--ease);
	}
	.day.on {
		opacity: 1;
		pointer-events: auto;
	}
	.day button {
		display: flex;
		align-items: center;
		gap: 7px;
		padding: 6px 12px;
		border-radius: 999px;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: 12.5px;
		cursor: pointer;
		transition:
			background 0.4s,
			color 0.4s;
	}
	.day button b {
		display: none;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		opacity: 0.7;
	}
	.day button i {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentColor;
		opacity: 0.6;
	}
	.day button.act {
		background: rgba(255, 190, 120, 0.14);
		color: var(--ink);
	}
	.day button.act b {
		display: inline;
	}
	.day button.act i {
		background: var(--accent);
		box-shadow: 0 0 8px var(--accent);
		opacity: 1;
	}
	@media (max-width: 760px) {
		.day {
			top: auto;
			bottom: 14px;
		}
		.day button {
			min-height: 36px;
			padding: 6px 13px;
		}
		.day button span {
			display: none;
		}
		.day button.act span {
			display: inline;
		}
		.chapter {
			padding-bottom: 90px;
			background: linear-gradient(transparent 45%, rgba(3, 9, 13, 0.75) 80%);
		}
		.index.on.away {
			opacity: 0;
			pointer-events: none;
		}
	}
	.hero {
		position: fixed;
		left: var(--gutter);
		bottom: clamp(110px, 16vh, 170px);
		max-width: 640px;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.8s var(--ease);
	}
	.hero.on {
		opacity: 1;
	}
	h1 {
		font-weight: 500;
		font-size: clamp(44px, 7.2vw, 108px);
		line-height: 0.94;
		letter-spacing: -0.045em;
	}
	.w {
		display: inline-block;
		overflow: hidden;
		vertical-align: top;
		padding-bottom: 0.06em;
	}
	.w > span {
		display: inline-block;
		translate: 0 105%;
	}
	.hero.on .w > span {
		translate: 0 0;
		transition: translate 1.3s var(--ease) calc(var(--base) + var(--i) * 0.2s);
	}
	.hero p {
		margin-top: 22px;
		font-size: 17px;
		line-height: 1.5;
		color: var(--muted);
		max-width: 430px;
		opacity: 0;
		transition: opacity 1.2s var(--ease) calc(var(--base) + 1.2s);
	}
	.hero.on p {
		opacity: 1;
	}
	.index {
		position: fixed;
		right: var(--gutter);
		bottom: 24px;
		width: min(360px, calc(100vw - 2 * var(--gutter)));
		opacity: 0;
		translate: 0 12px;
		pointer-events: none;
		transition:
			opacity 0.7s var(--ease),
			translate 0.9s var(--ease);
	}
	.index.on {
		opacity: calc(1 - var(--inter, 0));
		translate: 0 0;
		pointer-events: auto;
	}
	h2 {
		font-size: 13px;
		font-weight: 400;
		color: var(--muted);
		margin-bottom: 8px;
	}
	ol {
		list-style: none;
		border-top: 1px solid var(--line);
		background: linear-gradient(90deg, rgba(3, 9, 13, 0), rgba(3, 9, 13, 0.35));
	}
	li a {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
		text-decoration: none;
		font-size: 15px;
		position: relative;
	}
	li a em {
		font-style: normal;
		font-size: 13px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		transition: color 0.3s;
	}
	li a::before {
		content: '';
		position: absolute;
		left: 0;
		bottom: -1px;
		height: 1px;
		width: 100%;
		background: var(--accent);
		box-shadow: 0 0 8px var(--accent);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.6s var(--ease);
	}
	li a:hover::before,
	li a:focus-visible::before {
		transform: scaleX(1);
	}
	li a:hover em {
		color: var(--accent);
	}
	.note {
		margin-top: 10px;
		font-size: 12px;
		color: var(--muted);
	}
	@media (max-width: 760px) {
		.hero {
			bottom: auto;
			top: 84px;
		}
		.hero p {
			font-size: 15px;
		}
		.index {
			bottom: 62px;
		}
		.ruler i.minor em {
			display: none;
		}
		.index ol {
			background: rgba(3, 9, 13, 0.6);
			backdrop-filter: blur(8px);
		}
		li a {
			padding: 10px 8px;
			font-size: 14px;
		}
		.note {
			display: none;
		}
	}
	@media (max-width: 760px) and (max-height: 720px) {
		h1 {
			font-size: 40px;
		}
		.hero {
			top: 72px;
		}
		.hero p {
			font-size: 14px;
		}
		li a {
			padding: 8px;
		}
	}
	@media (max-height: 760px) and (min-width: 761px) {
		h1 {
			font-size: clamp(40px, 5.6vw, 84px);
		}
		.hero {
			bottom: auto;
			top: 96px;
		}
	}
</style>
