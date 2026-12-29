<script>
	import { stage } from '#lib/stage/state.svelte.js';
	import { lang, L, pick, F } from '#lib/i18n/index.svelte.js';
	import { localProp } from '#lib/i18n/props.js';

	const lc = (s) => s[0].toLowerCase() + s.slice(1);
	const ruPlural = (n, one, few, many) => {
		const a = n % 10, b = n % 100;
		return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
	};
	const DICT = {
		ru: {
			metaTitle: 'Побережье Болгарии в 3D · Sea Estate',
			ogDesc: 'Квартиры и дома у Чёрного моря. Подбираем жильё, проверяем документы и сопровождаем сделку до получения ключей.',
			metaDesc: 'Квартиры и дома у Чёрного моря в Болгарии. Подбираем жильё под ваши пожелания, проверяем документы, помогаем с ЛНЧ и сопровождаем сделку до получения ключей. У каждого объекта указано расстояние до моря.',
			words: ['Болгарское', 'побережье', 'ближе,', 'чем', 'кажется'],
			heroP: 'Квартиры и дома у Чёрного моря. Подбираем жильё под ваши пожелания, проверяем документы и сопровождаем сделку от первого знакомства до получения ключей.',
			heroCta: 'Подобрать жильё',
			c1k: 'День · выбор берега',
			c1h: 'Поможем выбрать город',
			c1p: 'Побережье Болгарии тянется на 378 км. На севере скалы и тихие бухты, в центре курорты и марины, на юге длинные пляжи и старые города. Расскажите, как собираетесь жить у моря, и мы предложим одно-два подходящих места.',
			c2k: 'Закат · расстояние до моря',
			c2h: 'Сколько на самом деле идти до моря',
			c2p: '«Первой линией» в объявлениях называют даже дом через три улицы. Поэтому у каждого нашего объекта указано расстояние до воды по прямой и время до пляжа пешком.',
			proof: (t, place, d, n) => `Например, ${lc(t)} в ${place === 'Обзор' ? 'Обзоре' : place}: ${d} до воды и ${n} ${ruPlural(n, 'минута', 'минуты', 'минут')} до пляжа.`,
			c3k: 'Ночь · до ключей',
			c3h: 'Документы проверим сами',
			c3p: 'Проверим собственника и обременения, оформим ЛНЧ и счёт в банке, договоримся с нотариусом и проследим за регистрацией. Приезжать необязательно: подписать можно по нотариальной доверенности. После сделки переоформим коммунальные договоры и, если нужно, поможем сдавать квартиру.',
			c3cta: 'Как проходит покупка →',
			demo: 'демо',
			toSea: 'до моря',
			sunrise: 'Солнце встаёт прямо из моря: на востоке здесь только вода',
			ruler: 'Метры до воды считаем по реальной береговой линии',
			houses: 'домов на макете',
			roadLights: 'огней на дорогах',
			lighthouses: 'маяка зажигаются',
			lightsOn: 'Побережье включает огни',
			dayAria: 'Время суток на макете',
			day: ['Рассвет', 'День', 'Закат', 'Ночь'],
			hide: 'Скрыть',
			objects: 'Объекты',
			mapH: 'Объекты на карте',
			demoP: ' (демо)',
			note: 'Цены и площади взяты из документов, расстояния до моря посчитаны по карте.'
		},
		en: {
			metaTitle: 'The Bulgarian coast in 3D · Sea Estate',
			ogDesc: 'Apartments and houses on the Black Sea. We find you a home, check the documents and see the purchase through until you get the keys.',
			metaDesc: 'Apartments and houses on the Black Sea coast of Bulgaria. We find a home that fits what you want, check the documents, help with your LNCh and see the purchase through until you get the keys. Every listing shows the distance to the sea.',
			words: ['The', 'Bulgarian', 'coast', 'is', 'closer', 'than', 'you', 'think'],
			heroP: 'Apartments and houses on the Black Sea. We find a home that fits what you want, check the documents and see the purchase through, from our first conversation to the day you get the keys.',
			heroCta: 'Find a home',
			c1k: 'Day · choosing the coast',
			c1h: 'We’ll help you choose a town',
			c1p: 'Bulgaria’s coast runs for 378 km. The north has cliffs and quiet bays, the centre has resorts and marinas, and the south has long beaches and old towns. Tell us how you plan to live by the sea and we’ll suggest one or two places that suit you.',
			c2k: 'Sunset · distance to the sea',
			c2h: 'How far it really is to the sea',
			c2p: 'Listings call a building “first line” even when it is three streets back. That’s why every property we list shows the straight-line distance to the water and the walking time to the beach.',
			proof: (t, place, d, n) => `For example, the ${lc(t)} in ${place}: ${d} to the water and ${n} ${n === 1 ? 'minute’s' : 'minutes’'} walk to the beach.`,
			c3k: 'Night · to the keys',
			c3h: 'We check the documents ourselves',
			c3p: 'We check the owner and any encumbrances, sort out your LNCh and a bank account, arrange the notary and follow the registration through. You don’t have to travel: you can sign with a notarised power of attorney. After the purchase we transfer the utility contracts to you and, if you need it, help you let the apartment.',
			c3cta: 'How buying works →',
			demo: 'demo',
			toSea: 'to the sea',
			sunrise: 'The sun rises straight out of the sea: to the east there is only water',
			ruler: 'We measure the metres to the water along the real coastline',
			houses: 'houses on the model',
			roadLights: 'lights on the roads',
			lighthouses: 'lighthouses come on',
			lightsOn: 'The coast turns its lights on',
			dayAria: 'Time of day on the model',
			day: ['Sunrise', 'Day', 'Sunset', 'Night'],
			hide: 'Hide',
			objects: 'Properties',
			mapH: 'Properties on the map',
			demoP: ' (demo)',
			note: 'Prices and floor areas come from the documents; distances to the sea are measured on the map.'
		},
		bg: {
			metaTitle: 'Българското крайбрежие в 3D · Sea Estate',
			ogDesc: 'Апартаменти и къщи на Черно море. Подбираме жилище, проверяваме документите и ви съпровождаме в сделката до получаването на ключовете.',
			metaDesc: 'Апартаменти и къщи на Черноморието в България. Подбираме жилище според вашите желания, проверяваме документите, помагаме с ЛНЧ и ви съпровождаме в сделката до получаването на ключовете. При всеки имот е посочено разстоянието до морето.',
			words: ['Българското', 'крайбрежие', 'е', 'по-близо,', 'отколкото', 'изглежда'],
			heroP: 'Апартаменти и къщи на Черно море. Подбираме жилище според вашите желания, проверяваме документите и ви съпровождаме в сделката от първия разговор до получаването на ключовете.',
			heroCta: 'Подбор на жилище',
			c1k: 'Ден · избор на бряг',
			c1h: 'Ще ви помогнем да изберете град',
			c1p: 'Българското крайбрежие е дълго 378 км. На север има скали и тихи заливи, в центъра курорти и яхтени пристанища, на юг дълги плажове и стари градове. Разкажете ни как смятате да живеете край морето и ще ви предложим едно-две подходящи места.',
			c2k: 'Залез · разстояние до морето',
			c2h: 'Колко всъщност се върви до морето',
			c2p: 'В обявите наричат „първа линия“ дори сграда през три улици. Затова при всеки наш имот е посочено разстоянието до водата по права линия и времето пеша до плажа.',
			proof: (t, place, d, n) => `Например ${lc(t)} в ${place}: ${d} до водата и ${n} ${n === 1 ? 'минута' : 'минути'} пеша до плажа.`,
			c3k: 'Нощ · до ключовете',
			c3h: 'Документите проверяваме сами',
			c3p: 'Проверяваме собственика и тежестите, вадим ЛНЧ и банкова сметка, уговаряме нотариуса и следим вписването. Не е задължително да идвате: можете да подпишете с нотариално заверено пълномощно. След сделката прехвърляме договорите за комунални услуги и, ако е нужно, помагаме с отдаването на апартамента под наем.',
			c3cta: 'Как протича покупката →',
			demo: 'демо',
			toSea: 'до морето',
			sunrise: 'Слънцето изгрява направо от морето: на изток тук има само вода',
			ruler: 'Метрите до водата смятаме по реалната брегова линия',
			houses: 'сгради на макета',
			roadLights: 'светлини по пътищата',
			lighthouses: 'фара светват',
			lightsOn: 'Крайбрежието запалва светлините си',
			dayAria: 'Време от денонощието на макета',
			day: ['Изгрев', 'Ден', 'Залез', 'Нощ'],
			hide: 'Скрий',
			objects: 'Имоти',
			mapH: 'Имоти на картата',
			demoP: ' (демо)',
			note: 'Цените и площите са взети от документите, разстоянията до морето са измерени по картата.'
		}
	};

	let { data } = $props();
	const T = $derived(pick(DICT));
	const f = $derived(F());
	// the nearest real object proves the "metres, not words" line with its own numbers
	const listed = $derived(data.properties.filter((p) => !p.hidden));
	const proof = $derived([...listed].filter((p) => p.ctx?.beach && !p.demo).sort((a, b) => a.sea.meters - b.sea.meters)[0]);
	const proofL = $derived(proof && localProp(proof, lang()));
	let storyEl = $state();
	/** 0..1: how far the page has scrolled past the story into the info sheet */
	let past = $state(0);
	const listOn = $derived(stage.phase === 'over' || !stage.webgl);
	let scrolled = $state(0);
	let listOpen = $state(false);
	$effect(() => {
		if (!stage.explore) listOpen = false;
	});
	// the headline is painted with the loader (over the curtain) and stays put as the scene appears behind it:
	// readable at once on slow phones, and the page's largest text paints in ~1 s instead of after the 3D load
	let early = $state(stage.phase === 'loading'); // true in the prerendered HTML: the words animate before JS
	$effect(() => {
		if (stage.phase === 'loading' && scrolled < 0.08) early = true;
	});
	const heroOn = $derived(
		((['intro', 'turn', 'over'].includes(stage.phase) && !stage.explore) || !stage.webgl) && scrolled < 0.08
	);
	const DAY = [
		{ time: '06:10', at: 0 },
		{ time: '13:00', at: 0.34 },
		{ time: '19:40', at: 0.68 },
		{ time: '23:30', at: 1 }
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
	// time of day follows the story only; the info sheet below keeps the night and dims it
	const storyMax = () => (storyEl ? storyEl.offsetTop + storyEl.offsetHeight - innerHeight : 0);
	function onScroll() {
		const max = storyMax();
		scrolled = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
		past = max > 0 ? Math.min(1, Math.max(0, (scrollY - max) / (innerHeight * 0.6))) : 0;
		stage.day = scrolled;
		stage.dim = past * 0.84;
		stage.sheet = past > 0.05;
	}
	function jump(at) {
		scrollTo({ top: at * storyMax(), behavior: 'smooth' });
	}
	$effect(() => {
		stage.dim = 0;
		onScroll();
		return () => {
			stage.day = 0;
			stage.dim = 0;
			stage.sheet = false;
		};
	});
</script>

<svelte:head>
	<title>{T.metaTitle}</title>
	<meta property="og:title" content={T.metaTitle} />
	<meta property="og:description" content={T.ogDesc} />
	<meta name="description" content={T.metaDesc} />
	<meta name="robots" content="noindex, follow" />
</svelte:head>

<section class="hero" class:early class:loading={stage.curtain} class:on={heroOn || (stage.explore && scrolled < 0.08)} class:aside={stage.explore} style:--base={stage.phase === 'intro' ? '0.9s' : '0.05s'} aria-labelledby="h">
	<h1 id="h" data-avoid={heroOn ? '' : undefined}>
		{#each T.words as w, i}
			<span class="w" style:--i={i}><span>{w}</span></span>{' '}
		{/each}
	</h1>
	<p data-avoid={heroOn ? "" : undefined}>{T.heroP}</p>
	<a class="cta hcta" href={L('/#zayavka')} data-avoid={heroOn ? "" : undefined}>{T.heroCta}</a>
</section>

<svelte:window onscroll={onScroll} onresize={onScroll} />

<div class="story" bind:this={storyEl} class:on={stage.phase === 'over' || !stage.webgl} class:aside={stage.explore}>
	<div class="gap" aria-hidden="true"></div>
	<section class="chapter c1" aria-labelledby="c1">
		<small>{T.c1k}</small>
		<h2 id="c1" data-avoid>{T.c1h}</h2>
		<p>{T.c1p}</p>
	</section>
	<div class="gap" aria-hidden="true"></div>
	<section class="chapter c2" aria-labelledby="c2">
		<small>{T.c2k}</small>
		<h2 id="c2" data-avoid>{T.c2h}</h2>
		<p>
			{T.c2p}{#if proofL}{' '}{T.proof(proofL.title, proofL.place, f.dist(proofL.sea.meters), proofL.ctx.beach.min)}{/if}
		</p>
	</section>
	<div class="gap" aria-hidden="true"></div>
	<section class="chapter c3" aria-labelledby="c3">
		<small>{T.c3k}</small>
		<h2 id="c3" data-avoid>{T.c3h}</h2>
		<p>{T.c3p}</p>
		<a class="cta" href={L('/kak-kupit')}>{T.c3cta}</a>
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
		<span>{T.sunrise}</span>
	</div>
	<div class="it ruler" style:opacity={bell(i1)} style:--t={i1}>
		<div class="scale">
			{#each [['0', 0], [f.dist(100), 0.1], [f.dist(250), 0.25], [f.dist(500), 0.5], [f.dist(1000), 1]] as [l, x]}
				<i style:left="{x * 100}%" class:hit={i1 * 1.6 - 0.25 > x} class:minor={x === 0.1}><em>{l}</em></i>
			{/each}
			<s style:scale="{Math.min(1, Math.max(0, i1 * 1.6 - 0.25))} 1"></s>
		</div>
		<b class="clock">{lerpTime('13:00', '19:40', i1)}</b>
		<span>{T.ruler}</span>
	</div>
	<div class="it lights" style:opacity={bell(i2)} style:--t={i2}>
		<div class="counts">
			<p><b>{f.num(Math.round(66688 * Math.min(1, i2 * 1.7)))}</b><span>{T.houses}</span></p>
			<p><b>{f.num(Math.round(2600 * Math.min(1, Math.max(0, i2 * 1.7 - 0.15))))}</b><span>{T.roadLights}</span></p>
			<p><b>4</b><span>{T.lighthouses}</span></p>
		</div>
		<b class="clock">{lerpTime('19:40', '23:30', i2)}</b>
		<span>{T.lightsOn}</span>
	</div>
</div>

<nav class="day" class:on={stage.phase === 'over' && stage.webgl && !stage.explore && past < 0.3} aria-label={T.dayAria}>
	{#each DAY as d, i}
		<button class:act={i === active} aria-pressed={i === active} aria-label="{T.day[i]}, {d.time}" onclick={() => jump(d.at)}>
			<i></i><span>{T.day[i]}</span><b>{d.time}</b>
		</button>
	{/each}
</nav>

<section class="index" class:on={listOn} style:--inter={interAmt} class:away={scrolled > 0.08 && !stage.explore} class:gone={past > 0.05} class:aside={stage.explore && !listOpen} id="objects" aria-labelledby="objh" data-avoid={listOn && scrolled <= 0.08 ? "" : undefined}>
	{#if stage.explore}<button class="tab" onclick={() => (listOpen = !listOpen)} aria-expanded={listOpen}>{listOpen ? T.hide : T.objects}</button>{/if}
	<h2 id="objh">{T.mapH}</h2>
	<ol>
		{#each listed as p (p.slug)}
			<li>
				<a href={L(`/objects/${p.slug}`)}>
					<span class="t">{localProp(p, lang()).title}{#if p.demo}{T.demoP}{/if}</span>
					<em>{f.dist(p.sea.meters)} {T.toSea}</em>
				</a>
			</li>
		{/each}
	</ol>
	<p class="note">{T.note}</p>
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
		color: var(--ink);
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
			background: linear-gradient(transparent 22%, rgba(3, 9, 13, 0.62) 42%, rgba(3, 9, 13, 0.82) 75%); /* text starts high on phones: night city lights washed out the first lines */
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
		max-width: 720px;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.8s var(--ease);
	}
	.hero.on,
	.hero.loading {
		opacity: 1;
	}
	/* <main> is a stacking context (z 5) under the loader curtain (z 40): while the home page loads, lift it over */
	:global(main:has(.hero.early.loading)) {
		z-index: 41;
	}
	/* …but only the headline shows over the curtain; the rest waits for the scene */
	:global(main:has(.hero.early.loading) > :not(.hero)),
	.hero.loading .hcta {
		opacity: 0 !important;
		pointer-events: none;
	}
	.hero.loading {
		transition: none;
	}
	/* early words rise and fade in unclipped: a clipped first paint would make the browser
	   measure only a sliver of the headline as the page's largest text */
	.hero.early .w {
		overflow: visible;
	}
	.hero.early .w > span {
		animation: w-in 1.1s var(--ease) calc(0.1s + var(--i) * 0.12s) both;
	}
	/* 0.01, not 0: the browser skips text first painted fully transparent and may not count it until a later repaint */
	@keyframes w-in {
		from {
			opacity: 0.01;
			translate: 0 0.45em;
		}
		to {
			opacity: 1;
			translate: 0 0;
		}
	}
	.hero.early.loading p {
		animation: p-in 1.2s var(--ease) 0.9s both;
	}
	@keyframes p-in {
		from {
			opacity: 0.01;
		}
		to {
			opacity: 1;
		}
	}
	h1 {
		font-weight: 500;
		font-size: clamp(38px, 5.2vw, 80px);
		line-height: 0.98;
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
	.hero .sub2 {
		margin-top: 14px;
		font-size: clamp(20px, 2.2vw, 30px);
		letter-spacing: -0.02em;
		color: var(--accent);
		max-width: none;
	}
	.hero .sub2 + p {
		margin-top: 12px;
	}
	.hcta {
		display: inline-block;
		opacity: 0;
		transition:
			opacity 1.2s var(--ease) calc(var(--base) + 1.4s),
			background 0.3s;
	}
	.hero.on .hcta {
		opacity: 1;
	}
	.hero:not(.on) .hcta {
		pointer-events: none;
	}
	.index.on.gone {
		opacity: 0;
		pointer-events: none;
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
