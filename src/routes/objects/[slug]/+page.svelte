<script>
	import { onMount } from 'svelte';
	import { stage, sceneRef } from '#lib/stage/state.svelte.js';
	import { formatDistance } from '#lib/geo/math.js';
	import LeadForm from '#lib/LeadForm.svelte';
	import Messengers from '#lib/Messengers.svelte';
	import FloorPlan from '#lib/FloorPlan.svelte';
	import BuyCosts from '#lib/BuyCosts.svelte';
	import Climate from '#lib/Climate.svelte';
	import { track, trackOnce } from '#lib/track.js';

	let { data } = $props();
	const p = $derived(data.property);
	const arrived = $derived(stage.phase === 'object' || !stage.webgl);
	const eur = (n) => `${n.toLocaleString('ru-RU')} €`;
	const price = $derived(p.price ? eur(p.price) : 'по запросу');
	const facts = $derived(
		[
			['До моря', formatDistance(p.sea.meters), p.ctx?.beach ? `пляж: ${p.ctx.beach.min} мин пешком ${p.ctx.beach.direct ? 'через комплекс' : 'по улицам'}` : null],
			['Цена', price, p.price && p.area ? `${eur(Math.round(p.price / p.area))} за м²` : null],
			['Площадь', p.area ? `${p.area} м²` : null],
			['Комнат', p.rooms ? `${p.rooms} · ${p.rooms - 1} ${p.rooms - 1 === 1 ? 'спальня' : 'спальни'}` : null],
			['Этаж', p.floor],
			['Дом сдан', p.year ? `${p.year}` : null],
			['Поддержка', p.fee ? `${eur(p.fee)} в год` : null],
			['До аэропорта', `${formatDistance(p.airport.meters)}, ${p.airport.name}`]
		].filter((f) => f[1])
	);
	const photos = $derived(p.media?.photos ?? []);
	// apartment shots vs complex common areas (pool, garden): one lightbox, two blocks on the page
	const flat = $derived(photos.map((ph, i) => ({ ph, i })).filter((x) => x.ph.group !== 'complex'));
	const common = $derived(photos.map((ph, i) => ({ ph, i })).filter((x) => x.ph.group === 'complex'));
	const waText = $derived(`Здравствуйте! Интересует «${p.title}» (${p.place}${p.price ? `, ${eur(p.price)}` : ''}). Можно договориться о показе?`);
	// transfer costs over the price: local tax 2–2.5 % + notary ~1 % + registry 0.1 % (verify with the notary)
	let open = $state(-1);
	$effect(() => {
		if (open >= 0) trackOnce('photos_open', { object: p.slug });
	});
	let tourOn = $state(false);
	function step(d) {
		open = (open + d + photos.length) % photos.length;
	}
	function onKey(e) {
		if (open < 0) return;
		if (e.key === 'Escape') open = -1;
		if (e.key === 'ArrowRight') step(1);
		if (e.key === 'ArrowLeft') step(-1);
	}
	let sx = 0;
	// sunrise from the terrace: real times/azimuths for this spot, month by month
	const sun = $derived(p.ctx?.sun ?? []);
	let month = $state(new Date().getMonth());
	// sunrise and the walk play as film scenes: the page steps away, title cards instead (?look=none: plain)
	let kino = $state(true);
	onMount(() => (kino = new URLSearchParams(location.search).get('look') !== 'none'));
	let atSea = $state(false);
	const cine = $derived(kino && (playing || walkT >= 0));
	// terrace: a held shot, not a timed one — the page steps back but the way out stays
	const terr = $derived(kino && viewOn);
	const DIRW = { С: 'север', СВ: 'северо-восток', В: 'восток', ЮВ: 'юго-восток', Ю: 'юг' };
	$effect(() => {
		stage.cine = cine || terr;
		return () => (stage.cine = false);
	});
	const MONTH = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
	let playing = $state(false);
	const compass = (az) => ['С', 'СВ', 'В', 'ЮВ', 'Ю'][Math.round(az / 45)] ?? '';
	// sun over the day: NOAA solar position for this spot, mid-month, Bulgarian local time (EET/EEST)
	let hour = $state(null);
	function sunAt(m, h) {
		const r = Math.PI / 180, tz = m >= 3 && m <= 9 ? 3 : 2;
		const doy = (Date.UTC(2026, m, 15) - Date.UTC(2026, 0, 0)) / 864e5;
		const ut = h - tz, g = ((2 * Math.PI) / 365) * (doy - 1 + (ut - 12) / 24);
		const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
		const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
		const ha = ((ut * 60 + eqt + 4 * p.lon) / 4 - 180) * r, la = p.lat * r;
		const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha)) / r;
		const az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / r + 540) % 360;
		return { el, az };
	}
	const hhmm = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
	const sunNow = $derived(hour === null ? null : sunAt(month, hour));
	$effect(() => {
		if (!arrived || !sun.length || playing) return;
		if (sunNow) sceneRef.api?.objectSunAt(sunNow.az, sunNow.el);
		else sceneRef.api?.objectSun(sun[month].az);
	});
	// terrace view
	const floorN = $derived(parseInt(p.floor) || 2);
	let viewOn = $state(false);
	let viewBusy = $state(false);
	let photoOn = $state(false);
	// owner preview of a concept 360° panorama: /objects/<slug>?pano=360 (not linked anywhere, labelled as a visualisation)
	let concept = $state(false);
	// the side clip is hidden on phones (display:none still downloads an autoplay video): mount it only on wide screens, after arrival
	let wide = $state(false);
	onMount(() => (wide = !matchMedia('(max-width: 760px)').matches));
	onMount(() => (concept = new URLSearchParams(location.search).get('pano') === '360' && !!p.panoConcept));
	const panoUse = $derived(concept ? p.panoConcept : (p.pano ?? null));
	let conceptStarted = false;
	// fetch the terrace photo/panorama as soon as the page has arrived, so the dissolve never waits on the network
	$effect(() => {
		if (arrived && stage.ready && panoUse) sceneRef.api?.preloadPano?.(panoUse);
	});
	$effect(() => {
		if (concept && arrived && stage.ready && !conceptStarted) {
			conceptStarted = true;
			// wait for the detailed relief to settle, then take the owner up to the terrace
			Promise.resolve(sceneRef.api?.detailReady?.()).then(() => setTimeout(() => terrace(true), 600));
		}
	});
	async function terrace(on) {
		if (viewBusy) return;
		if (on && !concept) track('terrace_view', { object: p.slug });
		viewBusy = true;
		viewOn = on;
		if (!on) photoOn = false;
		const ok = await sceneRef.api?.terraceView(on, { floor: floorN, az: p.viewAz ?? null, pano: panoUse, onPhoto: (v) => {
				photoOn = v && viewOn;
				// the photo is a daytime shot: bring the model around it to midday so the edges match
				if (photoOn && (hour === null || hour < 9 || hour > 17)) hour = 13;
			} });
		if (on && ok === false) viewOn = false;
		viewBusy = false;
	}
	let walkT = $state(-1);
	async function walkToSea() {
		if (walkT >= 0) return;
		track('walk_to_sea', { object: p.slug });
		walkT = 0;
		atSea = false;
		await sceneRef.api?.walkToSea((k, s) => ((walkT = k), s === 'sea' && (atSea = true)));
		atSea = false;
		walkT = -1;
	}
	async function playSunrise() {
		if (playing) return;
		track('sunrise_play', { object: p.slug });
		hour = null;
		playing = true;
		await sceneRef.api?.objectSun(sun[month].az, { play: true });
		playing = false;
	}
	const jsonLd = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'RealEstateListing',
			name: p.title,
			image: photos.slice(0, 6).map((ph) => `https://sea-estate.com${ph.src}`),
			...(p.price ? { offers: { '@type': 'Offer', price: p.price, priceCurrency: 'EUR' } } : {}),
			description: p.description,
			url: `https://sea-estate.com/objects/${p.slug}`,
			about: {
				'@type': 'Accommodation',
				name: p.title,
				geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lon },
				...(p.area ? { floorSize: { '@type': 'QuantitativeValue', value: p.area, unitCode: 'MTK' } } : {}),
				...(p.rooms ? { numberOfRooms: p.rooms } : {}),
				address: { '@type': 'PostalAddress', addressLocality: p.place, addressCountry: 'BG' }
			}
		})
	);

	let y = $state(0);
	let vh = $state(800);
	$effect(() => {
		stage.dim = Math.min(0.72, (y / vh) * 0.8);
		sceneRef.api?.setPaused(y > vh * 1.6);
	});
	$effect(() => () => {
		stage.dim = 0;
		sceneRef.api?.setPaused(false);
	});
</script>

<svelte:window bind:scrollY={y} bind:innerHeight={vh} onkeydown={onKey} />

<svelte:head>
	<title>{p.title}, {formatDistance(p.sea.meters)} до моря · Sea Estate</title>
	<meta name="description" content="{p.title}, {p.place}. {p.area ? `${p.area} м², ` : ''}{price}. {p.line} До моря {formatDistance(p.sea.meters)}." />
	{#if p.noindex}<meta name="robots" content="noindex, nofollow" />{/if}
	<meta property="og:type" content="article" />
	<meta property="og:title" content="{p.title}, {price}, {formatDistance(p.sea.meters)} до моря" />
	<meta property="og:description" content="{p.place}. {p.line}" />
	<meta property="og:image" content="https://sea-estate.com/og/{p.slug}.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="{p.title}: 3D-макет комплекса у моря и фото квартиры" />
	<meta name="twitter:image" content="https://sea-estate.com/og/{p.slug}.jpg" />
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<article class:cine class:terr>
	<section class="first" class:on={arrived} class:walking={walkT >= 0} class:viewing={viewOn}>
		<a class="link-quiet back" href="/">← Всё побережье</a>
		<div class="head" data-avoid>
			{#if p.demo}<span class="demo-tag">Демо-объект, данные условные</span>{/if}
			<p class="place">{p.place}</p>
			<h1>{p.title}</h1>
			<p class="line">{p.line}</p>
			{#if p.price}<p class="price">{price}{#if p.area}<span> · {p.area} м²</span>{/if}</p>{/if}
		</div>
		{#if sun.length}
			<div class="sunrise" aria-label="Рассвет с террасы" data-avoid>
				<p class="sr-h">Рассвет из моря · <b>{sun[month].time}</b> <span>{sun[month].m}, азимут {Math.round(sun[month].az)}° {compass(sun[month].az)}</span></p>
				<div class="months" role="radiogroup" aria-label="Месяц">
					{#each sun as s, i}
						<button role="radio" aria-checked={i === month} class:act={i === month} onclick={() => (month = i)} style:--h="{Math.max(0, (8 * 60 - (+s.time.slice(0, 2) * 60 + +s.time.slice(3))) / 160)}">
							<i></i><span>{s.m}</span>
						</button>
					{/each}
				</div>
				<div class="acts">
					<button class="play-sun" onclick={playSunrise} disabled={playing || walkT >= 0}>{playing ? 'Солнце встаёт…' : '▶ Смотреть рассвет на макете'}</button>
					{#if p.ctx?.beach}
						<button class="play-sun" onclick={walkToSea} disabled={walkT >= 0 || playing || viewOn}>Пройти до моря · {p.ctx.beach.min} мин</button>
					{/if}
					<button class="play-sun tbtn" onclick={() => terrace(!viewOn)} disabled={walkT >= 0 || playing || viewBusy}>{viewOn ? '← К комплексу' : `Вид с террасы · ${floorN} этаж`}</button>
				</div>
				<label class="day">
					<span>Солнце днём · <b>{hour === null ? 'тени по часам' : hhmm(hour)}</b>{#if sunNow}<i> · {sunNow.el > 0 ? `высота ${Math.round(sunNow.el)}°` : 'солнце за горизонтом'}</i>{/if}</span>
					<input type="range" min="5" max="21" step="0.25" value={hour ?? 7} oninput={(e) => (hour = +e.currentTarget.value)} aria-label="Время суток" />
				</label>
			</div>
		{/if}
		{#if viewOn}
			<p class="viewnote">
				{#if photoOn}
					{#if concept}
						Визуализация: настоящий кадр с террасы в центре, остальное достроено нейросетью. Так будет выглядеть панорама 360°, снятая с этой террасы. Потяните, чтобы осмотреться.
					{:else if p.demo}
						Вид с {floorN} этажа: в центре — визуализация вида с террасы (демо), по краям — модель по рельефу и застройке OpenStreetMap. У реального объекта здесь будет настоящее фото.
					{:else}
						Вид с {floorN} этажа: в центре — настоящее фото с террасы ({p.pano.note}), по краям — модель по рельефу и застройке OpenStreetMap.
					{/if}
				{:else}
					Вид с {floorN} этажа{p.viewAz != null ? '' : ' в сторону моря'}: модель по рельефу и застройке OpenStreetMap, а не фото.{#if !p.pano} Настоящий вид можно посмотреть в видео ниже.{/if}
				{/if}
			</p>
		{/if}
		{#if walkT >= 0 && p.ctx?.beach}
			<div class="walkhud" aria-live="polite">
				<b>{Math.floor((walkT * p.ctx.beach.min * 60) / 60)}:{String(Math.floor((walkT * p.ctx.beach.min * 60) % 60)).padStart(2, '0')}</b>
				<span>{Math.round(walkT * p.ctx.beach.walk)} м из {p.ctx.beach.walk} · пешком до моря</span>
				<i style:scale="{walkT} 1"></i>
			</div>
		{/if}
		{#if p.media?.view}
			<figure class="view">
				{#if wide && arrived}
					<video src={p.media.view.src} poster={p.media.view.poster} autoplay muted loop playsinline preload="metadata"></video>
				{:else}
					<img class="vposter" src={p.media.view.poster} alt="" loading="lazy" />
				{/if}
				<figcaption>Вид с террасы · реальная съёмка</figcaption>
			</figure>
		{/if}
		<a class="scroll" href="#details">Подробнее <span aria-hidden="true">↓</span></a>
	</section>

	<div class="sheet" id="details">
		<section class="facts" aria-label="Главное">
			<dl>
				{#each facts as [k, v, sub]}
					<div><dt>{k}</dt><dd>{v}{#if sub}<small>{sub}</small>{/if}</dd></div>
				{/each}
			</dl>
			<p class="fine">Расстояния по прямой, по береговой линии OpenStreetMap.</p>
		</section>

		<section class="block">
			<h2>Об объекте</h2>
			<p class="lead">{p.description}</p>
			{#if p.layout}
				<ul class="near">
					{#each p.layout as h}<li>{h}</li>{/each}
				</ul>
			{/if}
		</section>

		{#if p.plan}
			<section class="block planb">
				<h2>Планировка</h2>
				<FloorPlan plan={p.plan} {photos} onOpen={(i) => (open = i)} />
			</section>
		{/if}

		{#if flat.length}
			<section class="gallery" aria-label="Фотографии">
				<h2>Фото <span>{flat.length}</span></h2>
				{#if p.demo}<p class="viz">Визуализации, созданные нейросетью для демонстрации подачи. Это не фото реального объекта.</p>{/if}
				<div class="grid">
					{#each flat as { ph, i }, k}
						<button class:wide={k === 0} onclick={() => (open = i)} aria-label="Открыть фото {k + 1}">
							<img src={k === 0 ? ph.src : ph.thumb} alt="{p.title}, фото {k + 1}" width={ph.w} height={ph.h} loading={k < 3 ? 'eager' : 'lazy'} decoding="async" />
						</button>
					{/each}
				</div>
			</section>
		{/if}

		{#if p.media?.tour}
			<section class="block">
				<h2>Видео-обход</h2>
				<div class="tour">
					{#if tourOn}
						<!-- svelte-ignore a11y_media_has_caption -->
						<video src={p.media.tour.src} poster={p.media.tour.poster} controls autoplay playsinline></video>
					{:else}
						<button class="play" onclick={() => ((tourOn = true), track('tour_play', { object: p.slug }))} style:background-image="url({p.media.tour.poster})">
							<span>▶ Смотреть обход квартиры{#if p.media.tour.dur} · {Math.floor(p.media.tour.dur / 60)}:{String(p.media.tour.dur % 60).padStart(2, '0')}{/if}</span>
						</button>
					{/if}
				</div>
			</section>
		{/if}

		{#if p.complex}
			<section class="block">
				<h2>Комплекс</h2>
				{#if common.length}
					<div class="cgrid">
						{#each common as { ph, i }, k}
							<button class:wide={k === 0} onclick={() => (open = i)} aria-label="Открыть фото комплекса {k + 1}">
								<img src={k === 0 ? ph.src : ph.thumb} alt="{p.place}, территория комплекса, фото {k + 1}" width={ph.w} height={ph.h} loading="lazy" decoding="async" />
							</button>
						{/each}
					</div>
				{/if}
				<ul class="chips">
					{#each p.complex as h}<li>{h}</li>{/each}
				</ul>
				{#if p.features}
					<ul class="chips quiet">
						{#each p.features as h}<li>{h}</li>{/each}
					</ul>
				{/if}
			</section>
		{/if}

		{#if p.ctx?.pois?.length}
			<section class="block">
				<h2>Рядом пешком</h2>
				<figure class="where">
					<img src="/objects/{p.slug}/print/map.jpg" alt="3D-макет: {p.title} на карте, путь до моря" loading="lazy" width="1200" height="630" />
					<figcaption>Макет по рельефу и OpenStreetMap: комплекс подсвечен, светлая линия — пешая дорога до моря.</figcaption>
				</figure>
				<ul class="near walk">
					{#if p.ctx.beach?.direct}<li><span>Пляж</span><em>≈ {p.ctx.beach.min} мин через территорию комплекса · {p.ctx.beach.straight} м по прямой; в обход по улицам {p.ctx.beach.streets.min} мин</em></li>{:else if p.ctx.beach}<li><span>Пляж</span><em>{p.ctx.beach.min} мин · {p.ctx.beach.walk} м по улицам, {p.ctx.beach.straight} м по прямой</em></li>{/if}
					{#each p.ctx.pois.filter((q) => q.kind !== 'Ресторан') as q}
						<li><span>{q.kind}</span><em>{q.min} мин · {q.walk < 1000 ? `${Math.round(q.walk / 10) * 10} м` : `${(q.walk / 1000).toFixed(1)} км`}</em></li>
					{/each}
					{#if p.ctx.centre}<li><span>{p.ctx.centre.name}</span><em>{p.ctx.centre.min} мин · {(p.ctx.centre.walk / 1000).toFixed(1)} км</em></li>{/if}
				</ul>
				<p class="fine">Пешие маршруты по OpenStreetMap. Рестораны и магазины внутри комплекса на карте не отмечены.{#if p.ctx.beach?.direct}{' '}Прохода к пляжу через комплекс на карте тоже нет, поэтому время до пляжа посчитано по прямой.{/if}</p>
			</section>
		{/if}

		<section class="block">
			<h2>Чем хорош</h2>
			<ul class="near">
				{#each p.highlights as h}<li>{h}</li>{/each}
			</ul>
		</section>

		{#if p.price}
			<section class="block">
				<h2>Сколько стоит покупка</h2>
				<BuyCosts price={p.price} place={p.place} fee={p.fee} commission={p.highlights?.some((h) => /без комисси/i.test(h)) ? 0 : (p.commission ?? 0)} />
			</section>
		{/if}

		{#if p.ctx?.climate}
			<section class="block">
				<h2>Море по месяцам</h2>
				<Climate climate={p.ctx.climate} src={p.ctx.climateSrc} />
			</section>
		{/if}

		<section class="block">
			<h2>Покупка</h2>
			<ul class="near">
				<li>Запросим нотариальный акт собственника и справку об обременениях, прежде чем вы что-то заплатите</li>
				{#if p.fee}<li>Проверим, что по таксе поддержки ({eur(p.fee)} в год) нет долгов перед комплексом</li>{/if}
				<li>Оформим ЛНЧ и банковский счёт, если покупаете из-за рубежа</li>
				<li>Подписать у нотариуса можно лично или по доверенности, приезжать необязательно</li>
			</ul>
			<a class="link-quiet" href="/kak-kupit">Как купить недвижимость в Болгарии →</a>
		</section>

		<section class="block" id="lead">
			<h2>Показ или видеозвонок</h2>
			<div class="leadbox">
				<p class="lead">Покажем квартиру вживую или по видео и ответим на вопросы по документам. Обычно отвечаем в течение рабочего дня.</p>
				<LeadForm subject={p.title} ask={['visit', 'purpose']} waText={waText} />
			</div>
			{#if p.pdf}
				<a class="link-quiet pdfdl" href={p.pdf} download onclick={() => track('pdf_download', { object: p.slug })}>Карточка объекта в PDF · 3 страницы, удобно переслать →</a>
			{/if}
		</section>
	</div>
</article>

{#if kino && playing}
	<div class="titlecard" aria-hidden="true">
		<b>{sun[month]?.time}</b>
		<span><em>{MONTH[month]}</em><i class="sep"> · </i>солнце встаёт над морем</span>
	</div>
{:else if terr}
	{#key viewOn}
		<div class="titlecard up" aria-hidden="true">
			<b>{floorN} этаж</b>
			<span>вид с террасы<i class="sep"> · </i><em>{p.viewAz != null ? `на ${DIRW[compass(p.viewAz)] ?? 'море'}` : 'на море'}</em></span>
		</div>
	{/key}
{:else if kino && walkT >= 0 && p.ctx?.beach}
	{#if atSea}
		<div class="titlecard sea" aria-live="polite">
			<b>{p.ctx.beach.min} мин</b>
			<span>от двери до моря · {p.ctx.beach.walk} м пешком</span>
		</div>
	{:else}
		<div class="walkcard" aria-live="polite">
			<b>{Math.floor((walkT * p.ctx.beach.min * 60) / 60)}:{String(Math.floor((walkT * p.ctx.beach.min * 60) % 60)).padStart(2, '0')}</b>
			<span>{Math.round(walkT * p.ctx.beach.walk)} м · пешком до моря</span>
			<i style:scale="{walkT} 1"></i>
		</div>
	{/if}
{/if}

{#if open >= 0}
	<div
		class="lightbox"
		role="dialog"
		aria-modal="true"
		aria-label="Фото {open + 1} из {photos.length}"
		ontouchstart={(e) => (sx = e.touches[0].clientX)}
		ontouchend={(e) => {
			const dx = e.changedTouches[0].clientX - sx;
			if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
		}}
	>
		<button class="bg" aria-label="Закрыть" onclick={() => (open = -1)}></button>
		<img src={photos[open].src} alt="{p.title}, фото {open + 1}" />
		<button class="nav prev" aria-label="Предыдущее" onclick={() => step(-1)}>←</button>
		<button class="nav next" aria-label="Следующее" onclick={() => step(1)}>→</button>
		<button class="x" aria-label="Закрыть" onclick={() => (open = -1)}>✕</button>
		<span class="cnt">{open + 1} / {photos.length}{#if p.demo} · визуализация{/if}</span>
	</div>
{/if}

<div class="sticky" class:cine={cine || terr}>
	<Messengers compact text={waText} where="sticky {p.slug}" />
	<a class="cta" href="#lead"><span>Записаться<span class="opt"> на показ</span></span><span class="arr">→</span></a>
</div>

<style>
	.first.viewing {
		touch-action: pan-y; /* horizontal swipes turn the 360° view, vertical ones still scroll */
	}
	.first {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding: 96px var(--gutter) 56px;
		position: relative;
	}
	.back {
		position: absolute;
		top: 84px;
		left: var(--gutter);
	}
	/* demo object: the marking must be impossible to miss */
	.demo-tag {
		display: inline-block;
		align-self: flex-start;
		justify-self: start;
		margin-bottom: 14px;
		padding: 5px 10px;
		border: 1px solid var(--accent);
		border-radius: 3px;
		background: rgba(3, 9, 13, 0.6);
		color: var(--accent);
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.head {
		max-width: 680px;
		display: grid;
		gap: 12px;
		justify-items: start;
		opacity: 0;
		translate: 0 24px;
		transition:
			opacity 0.9s var(--ease),
			translate 1.1s var(--ease);
	}
	.first.on .head {
		opacity: 1;
		translate: 0 0;
	}
	.first.viewing .head,
	.first.viewing .view,
	.first.viewing .scroll {
		opacity: 0 !important;
		transition: opacity 0.6s;
	}
	.day {
		display: grid;
		gap: 4px;
		width: min(100%, 380px);
		font-size: 12px;
		color: var(--muted);
		pointer-events: auto;
	}
	.day b {
		font-weight: 400;
		color: #ffd29a;
		font-variant-numeric: tabular-nums;
	}
	.day i {
		font-style: normal;
	}
	.day input {
		width: 100%;
		accent-color: #ffd29a;
	}
	.viewnote {
		position: fixed;
		left: 50%;
		bottom: 30px;
		translate: -50% 0;
		z-index: 12;
		max-width: min(560px, calc(100vw - 32px));
		padding: 10px 16px;
		font-size: 12px;
		color: var(--muted);
		text-align: center;
		background: rgba(3, 9, 13, 0.55);
		backdrop-filter: blur(8px);
		border: 1px solid var(--line);
	}
	.first.walking .head,
	.first.walking .sunrise,
	.first.walking .scroll,
	.first.walking .view {
		opacity: 0 !important;
		transition: opacity 0.6s;
	}
	.place {
		color: var(--accent);
		font-size: 14px;
	}
	h1 {
		font-size: clamp(40px, 6vw, 88px);
		font-weight: 500;
		line-height: 0.95;
		letter-spacing: -0.045em;
		text-wrap: balance;
	}
	.line {
		font-size: 18px;
		color: var(--muted);
		max-width: 460px;
	}
	.scroll {
		margin-top: 32px;
		font-size: 13px;
		color: var(--muted);
		text-decoration: none;
		align-self: flex-start;
	}
	.where {
		margin: 0 0 18px;
	}
	.where img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 1200 / 630;
		object-fit: cover;
		border: 1px solid var(--line);
	}
	.where figcaption {
		margin-top: 6px;
		font-size: 12px;
		color: var(--muted);
	}
	.sheet {
		background: linear-gradient(180deg, rgba(6, 19, 26, 0.86), var(--sheet) 240px);
		backdrop-filter: blur(10px);
		border-top: 1px solid var(--line);
		padding: 56px var(--gutter) 140px;
		display: grid;
		gap: 72px;
	}
	.sheet > section {
		max-width: 1080px;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		border-top: 1px solid var(--line);
	}
	dl div {
		padding: 16px 16px 16px 0;
		border-bottom: 1px solid var(--line);
	}
	dt {
		font-size: 12px;
		color: var(--muted);
	}
	dd {
		margin-top: 4px;
		font-size: 19px;
		font-variant-numeric: tabular-nums;
	}
	dl div:first-child dd {
		color: var(--accent);
	}
	.fine {
		margin-top: 10px;
		font-size: 12px;
		color: var(--muted);
	}
	.block {
		display: grid;
		grid-template-columns: minmax(140px, 260px) minmax(0, 640px);
		gap: 16px 40px;
		align-items: start;
	}
	.block > :not(h2) {
		grid-column: 2;
	}
	h2 {
		font-size: 14px;
		font-weight: 400;
		color: var(--muted);
		padding-top: 4px;
	}
	.leadbox {
		display: grid;
		gap: 24px;
	}
	.lead {
		font-size: 20px;
		line-height: 1.5;
		letter-spacing: -0.01em;
		text-wrap: pretty;
	}
	.price {
		font-size: 22px;
		font-variant-numeric: tabular-nums;
	}
	.price span {
		color: var(--muted);
	}
	.sunrise {
		margin-top: 22px;
		display: grid;
		gap: 10px;
		justify-items: start;
		opacity: 0;
		transition: opacity 0.9s 0.6s var(--ease);
	}
	.first.on .sunrise {
		opacity: 1;
	}
	.sr-h {
		font-size: 14px;
		color: var(--muted);
	}
	.sr-h b {
		font-weight: 400;
		font-size: 20px;
		color: #ffd29a;
		font-variant-numeric: tabular-nums;
	}
	.sr-h span {
		font-size: 12px;
	}
	.months {
		display: flex;
		gap: 3px;
		align-items: flex-end;
	}
	.months button {
		display: grid;
		justify-items: center;
		gap: 4px;
		width: 30px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: 10px;
		cursor: pointer;
	}
	.months i {
		width: 4px;
		height: calc(8px + var(--h) * 26px);
		border-radius: 2px;
		background: rgba(255, 210, 154, 0.35);
		transition: background 0.3s;
	}
	.months button.act {
		color: var(--ink);
	}
	.months button.act i,
	.months button:hover i {
		background: #ffd29a;
		box-shadow: 0 0 10px rgba(255, 190, 120, 0.7);
	}
	.play-sun {
		pointer-events: auto;
		padding: 9px 14px;
		border: 1px solid rgba(255, 210, 154, 0.5);
		background: rgba(3, 9, 13, 0.45);
		backdrop-filter: blur(6px);
		color: var(--ink);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}
	.play-sun:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.walkhud {
		position: fixed;
		left: 50%;
		bottom: 36px;
		translate: -50% 0;
		z-index: 12;
		display: grid;
		justify-items: center;
		gap: 4px;
		padding: 12px 22px 14px;
		background: rgba(3, 9, 13, 0.55);
		backdrop-filter: blur(8px);
		border: 1px solid var(--line);
		text-shadow: 0 1px 10px rgba(0, 0, 0, 0.7);
		overflow: hidden;
	}
	.walkhud b {
		font-weight: 400;
		font-size: 34px;
		font-variant-numeric: tabular-nums;
		color: #ffd29a;
	}
	.walkhud span {
		font-size: 12px;
		color: var(--muted);
	}
	.walkhud i {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 2px;
		background: #ffd29a;
		transform-origin: left;
	}
	@media (min-width: 761px) {
		.planb {
			grid-template-columns: minmax(140px, 260px) minmax(0, 900px);
		}
	}
	.near.walk li {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	.near.walk em {
		font-style: normal;
		color: var(--muted);
		font-size: 14px;
		text-align: right;
	}
	.view {
		position: absolute;
		right: var(--gutter);
		bottom: 56px;
		width: min(220px, 26vw);
		margin: 0;
		opacity: 0;
		translate: 0 24px;
		transition:
			opacity 0.9s 0.3s var(--ease),
			translate 1.1s 0.3s var(--ease);
	}
	.first.on .view {
		opacity: 1;
		translate: 0 0;
	}
	.view video,
	.view .vposter {
		width: 100%;
		aspect-ratio: 9 / 13;
		object-fit: cover;
		display: block;
		border: 1px solid var(--line);
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
	}
	.view figcaption {
		margin-top: 8px;
		font-size: 12px;
		color: var(--muted);
	}
	dl small {
		display: block;
		margin-top: 2px;
		font-variant-numeric: normal;
		font-size: 12px;
		color: var(--muted);
	}
	.gallery {
		max-width: 1280px !important;
	}
	.gallery h2 span {
		margin-left: 6px;
		opacity: 0.6;
	}
	.grid {
		margin-top: 16px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
		grid-auto-flow: dense;
		gap: 8px;
	}
	.grid button {
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
		overflow: hidden;
		aspect-ratio: 3 / 4;
	}
	.grid button.wide {
		grid-column: span 2;
		grid-row: span 2;
	}
	.grid img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: scale 0.6s var(--ease);
	}
	.grid button:hover img {
		scale: 1.04;
	}
	/* complex common areas: a compact strip of the same tiles */
	.cgrid {
		margin-bottom: 18px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
		grid-auto-flow: dense;
		gap: 6px;
	}
	.cgrid button {
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
		overflow: hidden;
		aspect-ratio: 3 / 4;
	}
	.cgrid button.wide {
		grid-column: span 2;
		grid-row: span 2;
	}
	.cgrid img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: scale 0.6s var(--ease);
	}
	.cgrid button:hover img {
		scale: 1.04;
	}
	.tour {
		max-width: 420px;
	}
	.tour video,
	.play {
		width: 100%;
		aspect-ratio: 9 / 16;
		display: block;
		background: #000 center / cover;
		border: 1px solid var(--line);
	}
	.play {
		position: relative;
		cursor: pointer;
		color: var(--ink);
		font: inherit;
	}
	.play span {
		position: absolute;
		left: 50%;
		top: 50%;
		translate: -50% -50%;
		white-space: nowrap;
		padding: 12px 18px;
		border: 1px solid var(--accent);
		background: rgba(3, 9, 13, 0.6);
		backdrop-filter: blur(6px);
		font-size: 14px;
	}
	.chips {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chips li {
		padding: 8px 14px;
		border: 1px solid var(--line);
		border-radius: 999px;
		font-size: 15px;
	}
	.chips.quiet li {
		font-size: 13px;
		color: var(--muted);
	}
	.lightbox {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: grid;
		place-items: center;
		background: rgba(2, 6, 9, 0.94);
	}
	.lightbox .bg {
		position: absolute;
		inset: 0;
		border: 0;
		background: none;
		cursor: zoom-out;
	}
	.lightbox img {
		position: relative;
		max-width: 92vw;
		max-height: 88vh;
		object-fit: contain;
		pointer-events: none;
	}
	.lightbox .nav,
	.lightbox .x {
		position: absolute;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		border: 1px solid var(--line);
		background: rgba(3, 9, 13, 0.6);
		color: var(--ink);
		font-size: 18px;
		cursor: pointer;
	}
	.lightbox .prev {
		left: var(--gutter);
	}
	.lightbox .next {
		right: var(--gutter);
	}
	.lightbox .x {
		top: 20px;
		right: var(--gutter);
	}
	.lightbox .cnt {
		position: absolute;
		bottom: 22px;
		font-size: 13px;
		color: var(--muted);
	}
	.near {
		list-style: none;
		border-top: 1px solid var(--line);
	}
	.near li {
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
		font-size: 17px;
	}
	.sticky {
		position: fixed;
		right: var(--gutter);
		bottom: 20px;
		z-index: 15;
		display: flex;
		align-items: center;
		gap: 10px;
	}
	@media (max-width: 760px) {
		/* phones: the first screen is the 3D object itself (upper half) with a compact title under it;
		   the sunrise chart and the film buttons follow on scroll, over the still-visible scene */
		.first {
			display: grid;
			grid-template-rows: 100svh auto;
			align-content: start;
			padding-top: 0;
			padding-bottom: 72px;
		}
		.first > .head,
		.first > .scroll {
			grid-row: 1;
			grid-column: 1;
			align-self: end;
		}
		.first > .head {
			margin-bottom: 92px; /* clears the fixed messengers + «Записаться» bar */
			gap: 8px;
		}
		.first > .scroll {
			display: none; /* the fixed bar sits there; the page scrolls naturally */
		}
		.first > .sunrise,
		.first > .view {
			grid-row: 2;
			grid-column: 1;
		}
		h1 {
			font-size: clamp(32px, 9.4vw, 40px);
		}
		.line {
			font-size: 16px;
		}
		/* phones: the object sits above the text — a soft scrim from mid-screen keeps the title readable */
		.first::before {
			content: '';
			position: absolute;
			inset: 0;
			pointer-events: none;
			background: linear-gradient(to bottom, transparent 0, transparent 44svh, rgba(4, 10, 14, 0.62) 64svh, rgba(4, 10, 14, 0.88) 92svh, rgba(4, 10, 14, 0.9) 100%);
			transition: opacity 0.8s var(--ease);
		}
		.first.walking::before,
		.first.viewing::before {
			opacity: 0;
		}
		.first > * {
			position: relative;
		}
		.first > .back {
			position: absolute;
		}
		.line {
			text-shadow: 0 1px 12px rgba(0, 0, 0, 0.6);
		}
		.block {
			grid-template-columns: 1fr;
		}
		.months button {
			width: 24px;
		}
		.viewnote {
			top: 64px;
			bottom: auto;
			width: calc(100vw - 32px);
			font-size: 11px;
		}
		.walkhud {
			bottom: 92px;
			width: max-content;
			max-width: calc(100vw - 2 * var(--gutter));
		}
		.sunrise {
			margin-top: 14px;
		}
		.view {
			display: none; /* the clip is in the tour below; on phones the map needs this space */
		}
		.view figcaption {
			font-size: 10px;
		}
		.grid {
			grid-template-columns: repeat(2, 1fr);
			gap: 6px;
		}
		.lightbox .nav {
			bottom: 16px;
		}
		.lightbox .prev {
			left: 16px;
		}
		.lightbox .next {
			right: 16px;
		}
		.block > :not(h2) {
			grid-column: 1;
		}
		.sticky {
			left: var(--gutter);
			bottom: max(12px, env(safe-area-inset-bottom));
		}
		/* one row on every phone: messengers + a CTA that takes the rest of the width */
		.sticky :global(.cta) {
			flex: 1;
			min-width: 0;
			gap: 10px;
			padding: 14px 16px;
			white-space: nowrap;
		}
		.sticky :global(.cta span:first-child) {
			overflow: hidden;
			text-overflow: ellipsis;
		}
	}
	@media (max-width: 380px) {
		.sticky .opt {
			display: none; /* «Записаться» alone fits narrow phones without an ellipsis */
		}
	}
	@media (max-width: 760px) {
		.lead {
			font-size: 18px;
		}
	}
	.pdfdl {
		display: inline-block;
		margin-top: 22px;
	}
	article {
		transition: opacity 1s var(--ease);
	}
	article.cine {
		opacity: 0;
		pointer-events: none;
	}
	.titlecard {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 24vh;
		z-index: 30;
		display: grid;
		justify-items: center;
		gap: 10px;
		color: #f4ece0;
		text-shadow: 0 2px 24px rgba(0, 0, 0, 0.6);
		animation: tc 9s var(--ease) both;
		pointer-events: none;
	}
	.titlecard b {
		font-size: clamp(44px, 6vw, 88px);
		font-weight: 300;
		letter-spacing: -0.03em;
		font-variant-numeric: tabular-nums;
	}
	.titlecard span {
		font-size: 13px;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		opacity: 0.8;
	}
	@keyframes tc {
		0%, 25% { opacity: 0; translate: 0 10px; }
		38%, 85% { opacity: 1; translate: 0 0; }
		100% { opacity: 0; }
	}
	.titlecard.sea {
		animation-duration: 4.2s;
	}
	.walkcard {
		position: fixed;
		left: 50%;
		bottom: calc(var(--bars, 11vh) + 28px);
		translate: -50% 0;
		z-index: 30;
		display: grid;
		justify-items: center;
		gap: 6px;
		color: #f4ece0;
		text-shadow: 0 2px 18px rgba(0, 0, 0, 0.7);
		pointer-events: none;
		white-space: nowrap;
		animation: wc 1.2s var(--ease) 1.6s both;
	}
	.walkcard b {
		font-size: clamp(30px, 3.4vw, 46px);
		font-weight: 300;
		font-variant-numeric: tabular-nums;
	}
	.walkcard span {
		font-size: 12px;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		opacity: 0.8;
	}
	.walkcard i {
		display: block;
		width: 180px;
		height: 1px;
		background: #ffc77a;
		transform-origin: left;
	}
	@keyframes wc {
		from { opacity: 0; }
		to { opacity: 1; }
	}
	@media (max-width: 760px) {
		.walkcard {
			--bars: 7vh;
		}
		.titlecard {
			bottom: 20vh;
			padding: 0 20px;
			text-align: center;
		}
	}
	.sticky {
		transition: opacity 0.9s var(--ease);
	}
	.sticky.cine {
		opacity: 0;
		pointer-events: none;
	}
	.titlecard em,
	.titlecard .sep {
		font-style: normal;
	}
	@media (max-width: 760px) {
		.titlecard span {
			letter-spacing: 0.16em;
		}
		.titlecard em {
			display: block;
			margin-bottom: 4px;
		}
		.titlecard .sep {
			display: none;
		}
	}
	/* terrace: only the way back and the caption stay */
	article.terr .back,
	article.terr .sr-h,
	article.terr .months,
	article.terr .day,
	article.terr .play-sun:not(.tbtn) {
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.6s;
	}
	article.terr .viewnote {
		max-width: 640px;
		color: rgba(244, 236, 224, 0.75);
	}
	/* terrace: the way back sits low, the title goes up into the sky */
	.titlecard.up {
		bottom: auto;
		top: 21vh;
	}
	@media (max-width: 760px) {
		.titlecard.up {
			top: auto;
			bottom: 11vh;
		}
	}
	.viz {
		margin: -6px 0 14px;
		font-size: 13px;
		color: var(--muted);
	}
</style>
