<script>
	import { onMount } from 'svelte';
	import { stage, sceneRef } from './state.svelte.js';
	import { metersBetween } from '#lib/geo/math.js';
	import { PLACES, AIRPORTS, placeText } from '#lib/geo/places.js';
	import { COAST_VB, COAST_PATHS } from './coast-path.js';
	import { lang, path, L, F, pick, LOCALE } from '#lib/i18n/index.svelte.js';
	import { localProp } from '#lib/i18n/props.js';
	import { placeName } from '#lib/i18n/places.js';

	const DICT = {
		ru: {
			airport: (km, a) => `${km} км до аэропорта ${a}`,
			onRequest: 'цена по запросу',
			toSea: 'до моря',
			demo: ' (демо)',
			count: (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'объект' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'объекта' : 'объектов'}`,
			pinsNav: 'Объекты на карте',
			loading: 'Собираем побережье',
			country: 'Болгария',
			hintExplore: 'Колесо: ближе · правая кнопка: поворот',
			hintStory: 'Колесо: время суток · потяните карту, чтобы исследовать её самому',
			back: 'Вернуться к истории',
			explore: 'Исследовать карту',
			view: 'Ракурс',
			tiltUp: 'Наклонить выше',
			tiltDown: 'Наклонить ниже',
			left: 'Повернуть влево',
			right: 'Повернуть вправо',
			dial: 'Перетащите, чтобы вращать и наклонять',
			north: 'С',
			zoomIn: 'Ближе',
			zoomOut: 'Дальше',
			soundOff: 'Выключить звук моря',
			soundOnAria: 'Включить звук моря',
			soundLabel: 'Звук моря',
			soundBtn: 'Включить звук',
			skip: 'Пропустить'
		},
		en: {
			airport: (km, a) => `${km} km to ${a} Airport`,
			onRequest: 'price on request',
			toSea: 'to the sea',
			demo: ' (demo)',
			count: (n) => `${n} ${n === 1 ? 'property' : 'properties'}`,
			pinsNav: 'Properties on the map',
			loading: 'Loading the coast',
			country: 'Bulgaria',
			hintExplore: 'Scroll: zoom · right button: rotate',
			hintStory: 'Scroll: time of day · drag the map to explore it yourself',
			back: 'Back to the story',
			explore: 'Explore the map',
			view: 'View',
			tiltUp: 'Tilt up',
			tiltDown: 'Tilt down',
			left: 'Rotate left',
			right: 'Rotate right',
			dial: 'Drag to rotate and tilt',
			north: 'N',
			zoomIn: 'Zoom in',
			zoomOut: 'Zoom out',
			soundOff: 'Turn off the sound of the sea',
			soundOnAria: 'Turn on the sound of the sea',
			soundLabel: 'Sound of the sea',
			soundBtn: 'Turn on sound',
			skip: 'Skip'
		},
		bg: {
			airport: (km, a) => `${km} км до летище ${a}`,
			onRequest: 'цена при запитване',
			toSea: 'до морето',
			demo: ' (демо)',
			count: (n) => `${n} ${n === 1 ? 'обект' : 'обекта'}`,
			pinsNav: 'Обекти на картата',
			loading: 'Подготвяме брега',
			country: 'България',
			hintExplore: 'Колелце: приближаване · десен бутон: завъртане',
			hintStory: 'Колелце: време от денонощието · плъзнете картата, за да я разгледате сами',
			back: 'Обратно към историята',
			explore: 'Разгледайте картата',
			view: 'Ракурс',
			tiltUp: 'Наклон нагоре',
			tiltDown: 'Наклон надолу',
			left: 'Завъртане наляво',
			right: 'Завъртане надясно',
			dial: 'Плъзнете, за да въртите и накланяте',
			north: 'С',
			zoomIn: 'Приближаване',
			zoomOut: 'Отдалечаване',
			soundOff: 'Изключване на звука на морето',
			soundOnAria: 'Включване на звука на морето',
			soundLabel: 'Звук на морето',
			soundBtn: 'Включване на звука',
			skip: 'Пропускане'
		}
	};
	const T = $derived(pick(DICT));

	// nearest airport per place (language-free), then labels in the current language
	const placeAir = PLACES.map((pl) => AIRPORTS.map((a) => ({ a, m: metersBetween([pl.lat, pl.lon], [a.lat, a.lon]) })).sort((x, y) => x.m - y.m)[0]);
	const placeInfo = $derived(
		PLACES.map((pl, i) => {
			const lg = lang(), ap = placeAir[i];
			return { ...pl, ...placeText(pl, lg), name: placeName(pl.name, lg), airport: T.airport(Math.max(1, Math.round(ap.m / 1000)), placeName(ap.a.name, lg)) };
		})
	);
	/** the page with the coast story and the free map */
	const MAP = '/poberezhe';
	let hover = $state(-1);
	let cardEl = $state();
	let compassEl = $state();
	let amb = null;
	let soundOn = $state(false);
	// phones: the round sound button sits under the header — hide it once the page scrolls, or it floats over text
	let sy = $state(0);
	let vh = $state(800);
	async function toggleSound() {
		if (!amb) amb = (await import('./ambient.js')).createAmbient();
		soundOn = amb.toggle();
	}
	$effect(() => {
		const d = stage.day, p = path();
		amb?.setNight(p === MAP ? Math.min(1, Math.max(0, (d - 0.72) / 0.2)) : 0);
	});

	let { properties } = $props();

	let canvas;
	let pinsEl;
	let tapeEl;
	let horizonEl;
	let coordsEl;
	let townsEl;
	let now = $state(null);
	const clock = $derived(now ? new Intl.DateTimeFormat(LOCALE[lang()], { timeZone: 'Europe/Sofia', hour: '2-digit', minute: '2-digit' }).format(now) : '');
	let tapeValue = $state('');
	let horizonDrawn = $state(false);

	const showPins = $derived(stage.phase === 'over' && path() === MAP && !stage.sheet);
	// a story chapter's text is on screen (phones: keep map labels out of the lower half)
	const storyText = $derived(showPins && stage.day > 0.05 && !stage.explore);
	const pinPlaces = new Set(properties.map((p) => p.place));
	// one map label per town; several objects there open as a small list
	const groups = $derived.by(() => {
		const g = new Map();
		properties.forEach((p, i) => {
			if (p.hidden) return; // unlisted (demo): reachable by link only
			if (!g.has(p.place)) g.set(p.place, { place: p.place, idx: i, items: [] });
			g.get(p.place).items.push(p);
		});
		return [...g.values()];
	});
	let openGroup = $state(null);
	// round sums read better short: 116 тыс. € / 116k € / 116 хил. €
	const fmtPrice = (n) => (n ? `${Math.round(n / 1000)}${{ ru: '\u00a0тыс.', en: 'k', bg: '\u00a0хил.' }[lang()]}\u00a0€` : T.onRequest);
	// same rounding as geo/math.js formatDistance, in the current language
	const fmtDist = (m) => {
		const f = F();
		if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} ${f.m}`;
		const d = m < 10000 ? 1 : 0;
		return `${f.num(m / 1000, { minimumFractionDigits: d, maximumFractionDigits: d })} ${f.km}`;
	};
	const showSkip = $derived(stage.phase === 'intro' || stage.phase === 'turn');
	const slugFromPath = (p) => (p.startsWith('/objects/') ? p.slice(9).replace(/[/]$/, '') : null);

	// per-frame label writes: only touch the DOM when a value actually changes (no style recalcs at 60 fps for nothing)
	function css(el, k, v) {
		const c = (el.__css ??= {});
		if (c[k] === v) return;
		c[k] = v;
		if (k[0] === '-') el.style.setProperty(k, v);
		else el.style[k] = v;
	}
	// page text marked data-avoid (titles, controls) keeps map labels from sitting under it
	let avoid = [], avoidN = 0;
	function readAvoid() {
		avoid = [];
		for (const e of document.querySelectorAll('[data-avoid]')) {
			const r = e.getBoundingClientRect();
			if (r.width && r.bottom > 0 && r.top < innerHeight) avoid.push({ l: r.left - 14, r: r.right + 14, t: r.top - 10, b: r.bottom + 10 });
		}
	}
	const covered = (x, y, hw = 30) => avoid.some((r) => x + hw > r.l && x - hw < r.r && y > r.t && y < r.b);
	function layoutPins(frame) {
		if (!pinsEl) return;
		const els = pinsEl.children;
		const order = groups.map((g, i) => i).filter((i) => frame.pins[groups[i].idx]?.vis).sort((a, b) => frame.pins[groups[b].idx].y - frame.pins[groups[a].idx].y);
		const placed = (lastPlaced = []);
		const shown = new Set();
		for (const i of order) {
			const f = frame.pins[groups[i].idx], el = els[i];
			if (!el) continue;
			const w = el.__w || (el.__w = el.querySelector('.label').offsetWidth + 2);
			const h = 30;
			let lift = 0;
			const hit = (top) => placed.some((r) => !(f.x + w / 2 < r.l || f.x - w / 2 > r.r || top + h < r.t || top > r.b));
			while (hit(f.y - h - lift) && lift < 400) lift += h + 4;
			const top = f.y - h - lift;
			// page text/buttons (data-avoid) on narrow screens: slide the label to the right of its stem instead
			const hitA = (l) => avoid.some((r) => !(l + w < r.l || l > r.r || top + h < r.t || top > r.b));
			let dx = 0;
			if (hitA(f.x - w / 2) && f.x + w + 8 < innerWidth && !hitA(f.x + 6)) dx = w / 2 + 6;
			placed.push({ l: f.x - w / 2 + dx - 6, r: f.x + w / 2 + dx + 6, t: top - 2, b: top + h + 2 });
			css(el, 'transform', `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px)`);
			css(el, '--lift', `${lift}px`);
			css(el, '--dx', `${dx.toFixed(0)}px`);
			css(el, 'visibility', 'visible');
			shown.add(i);
		}
		for (let i = 0; i < els.length; i++) if (!shown.has(i)) css(els[i], 'visibility', 'hidden');
	}

	let lastPlaced = [];
	let ctxEl;
	let n = 0;
	function onFrame(frame) {
		if (import.meta.env.DEV) window.__frame = frame;
		if (avoidN++ % 12 === 0) readAvoid(); // read at the start of the frame, before any label writes
		if (showPins) layoutPins(frame);
		if (compassEl) compassEl.style.setProperty('--az', `${180 - (frame.view.az * 180) / Math.PI}deg`);
		if (cardEl && hover >= 0) {
			const f = frame.towns[hover];
			cardEl.style.transform = `translate(${Math.min(f.x + 14, innerWidth - 300)}px, ${f.y + 14}px)`;
		}
		if (townsEl && stage.phase === 'over') {
			const placed = [];
			for (let i = 0; i < frame.towns.length; i++) {
				const f = frame.towns[i], el = townsEl.children[i];
				css(el, 'transform', `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px)`);
				const range = f.tier <= 1 ? 1e9 : f.tier === 2 ? 430 : 260;
				const pinned = pinPlaces.has(f.name);
				const w2 = (el.__w || (el.__w = el.offsetWidth)) / 2 + 6;
				const overlap = placed.some((r) => Math.abs(r.x - f.x) < r.w + w2 && Math.abs(r.y - f.y) < 16);
				if (f.vis && f.d < range && !pinned && !overlap) placed.push({ x: f.x, y: f.y, w: w2 });
				else {
					css(el, 'visibility', 'hidden');
					continue;
				}
				const hw = el.__w / 2 + 8; // cached: reading offsetWidth here forced a layout per label per frame
				const clash = showPins && lastPlaced.some((r) => !(f.x + hw < r.l || f.x - hw > r.r || f.y + 10 < r.t || f.y - 10 > r.b + 8));
				css(el, 'visibility', f.vis && !clash && !covered(f.x, f.y, hw) ? 'visible' : 'hidden');
			}
		}
		if (tapeEl) {
			css(tapeEl, 'transform', `translate(${frame.tape.x.toFixed(1)}px, ${frame.tape.y.toFixed(1)}px)`);
			css(tapeEl, 'opacity', frame.tape.vis ? '1' : '0');
		}
		if (ctxEl) {
			const L = stage.phase === 'object' ? frame.ctx : [];
			if (ctxEl.children.length !== L.length || ctxEl.__lang !== curLang) {
				ctxEl.__lang = curLang;
				ctxEl.replaceChildren(
					...L.map((l) => {
						const d = document.createElement('div');
						d.className = 'cl ' + l.kind;
						const b = document.createElement('b');
						b.textContent = l.text;
						d.append(b);
						if (l.sub) {
							const s = document.createElement('span');
							s.textContent = l.sub;
							d.append(s);
						}
						return d;
					})
				);
			}
			L.forEach((l, i) => {
				const el = ctxEl.children[i];
				css(el, 'transform', `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px)`);
				css(el, 'opacity', l.vis && !covered(l.x, l.y, 40) ? '' : '0');
			});
		}
		if (horizonEl && stage.phase === 'intro') css(horizonEl, 'top', `${Math.round(frame.horizonY)}px`);
		if (coordsEl && n++ % 6 === 0) {
			const [la, lo] = frame.latlon;
			const t = `${la.toFixed(2)}° N · ${lo.toFixed(2)}° E`;
			if (coordsEl.textContent !== t) coordsEl.textContent = t;
		}
	}

	function countTape(meters) {
		const t0 = performance.now(), dur = 1100;
		const step = (t) => {
			const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3;
			tapeValue = fmtDist(Math.max(10, meters * e));
			if (k < 1) requestAnimationFrame(step);
		};
		requestAnimationFrame(step);
	}

	async function routeChanged(path, first) {
		const api = sceneRef.api;
		if (!api) return;
		const slug = slugFromPath(path);
		if (slug) {
			if (first) await api.intro({ skip: true });
			await api.focus(slug);
			const p = properties.find((x) => x.slug === slug);
			if (p && api.phase() === 'object') countTape(p.sea.meters);
		} else if (path === MAP && first) {
			const seen = sessionStorage.getItem('se-intro') === '1';
			sessionStorage.setItem('se-intro', '1');
			if (!seen) requestAnimationFrame(() => (horizonDrawn = true));
			await api.intro({ skip: seen });
		} else if (first) {
			await api.intro({ skip: true });
		} else {
			await api.overview();
		}
	}

	function hasWebGL() {
		try {
			const c = document.createElement('canvas');
			return !!(c.getContext('webgl2') || c.getContext('webgl'));
		} catch {
			return false;
		}
	}

	let lastPath = null;
	const matchMediaCoarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
	$effect(() => {
		const p = path();
		if (!stage.ready || p === lastPath) return;
		const first = lastPath === null;
		lastPath = p;
		sceneRef.api?.setControls(p === MAP);
		stage.explore = false;
		routeChanged(p, first);
	});

	// language switch: 3D context labels get re-made, cached label widths are measured again
	let curLang = 'ru';
	$effect(() => {
		const lg = lang();
		if (stage.ready) sceneRef.api?.setLang?.(lg);
		if (lg === curLang) return;
		curLang = lg;
		for (const el of townsEl?.children ?? []) el.__w = 0;
		for (const el of pinsEl?.children ?? []) el.__w = 0;
	});

	$effect(() => {
		const d = stage.day;
		if (stage.ready) sceneRef.api?.setDay(d);
	});

	onMount(() => {
		const tickClock = () => (now = new Date());
		tickClock();
		const ci = setInterval(tickClock, 15000);

		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
		let disposed = false;
		const onMove = (e) => sceneRef.api?.setPointer(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);

		if (!hasWebGL()) {
			stage.webgl = false;
			stage.phase = 'over';
			stage.ready = true;
		} else {
			import('./coast-scene.js')
				.then(({ createCoastScene }) =>
					createCoastScene({
						canvas,
						properties,
						lang: lang(),
						reduce,
						mobile,
						onFrame,
						onPhase: (p) => {
							stage.phase = p;
							if (p !== 'flying') stage.veil = false; // failsafe: any end of the flight lifts the veil
						},
						onVeil: (v) => (stage.veil = v),
						onInteract: () => (stage.explore = true),
						onProgress: (v) => (prog = v)
					})
				)
				.then((api) => {
					if (disposed) return api.destroy();
					sceneRef.api = api;
					if (import.meta.env.DEV) window.__se = { api, stage };
					canvas.addEventListener('webglcontextlost', () => {
						stage.webgl = false;
						stage.phase = 'over';
					});
					stage.ready = true;
				})
				.catch((err) => {
					console.error('[stage]', err);
					stage.webgl = false;
					stage.phase = 'over';
					stage.ready = true;
				});
		}
		addEventListener('pointermove', onMove);
		const onKey = (e) => {
			if (e.key === 'Escape' && showSkip) sceneRef.api?.skipIntro();
		};
		addEventListener('keydown', onKey);
		return () => {
			disposed = true;
			clearInterval(ci);
			removeEventListener('pointermove', onMove);
			removeEventListener('keydown', onKey);
			sceneRef.api?.destroy();
			sceneRef.api = null;
		};
	});

	// loader: real progress from the scene + a gentle creep so it never looks frozen
	let prog = $state(0), shown = $state(0), minDone = $state(false);
	onMount(() => {
		const t0 = performance.now();
		let raf;
		const tick = () => {
			const target = stage.ready ? 1 : Math.max(prog, Math.min(0.92, (performance.now() - t0) / 9000));
			shown += (target - shown) * 0.08;
			if (shown < 0.999) raf = requestAnimationFrame(tick);
			else shown = 1;
		};
		raf = requestAnimationFrame(tick);
		const mt = setTimeout(() => (minDone = true), 1100);
		return () => (cancelAnimationFrame(raf), clearTimeout(mt));
	});
	const loaderOff = $derived(stage.ready && minDone && shown > 0.97);
	$effect(() => {
		if (!loaderOff) return;
		const t = setTimeout(() => (stage.curtain = false), 1400); // the curtain's fade
		return () => clearTimeout(t);
	});

	const current = $derived(localProp(properties.find((x) => x.slug === slugFromPath(path())), lang()));
</script>

<svelte:window bind:scrollY={sy} bind:innerHeight={vh} />

<div class="stage" class:fallback={!stage.webgl} aria-hidden="true">
	<canvas bind:this={canvas}></canvas>
	<div class="dim" style:opacity={stage.dim}></div>
	<!-- title veil over the approach flight: the coarse map and streaming relief stay out of sight -->
	<div class="veil" class:on={stage.veil}>
		{#if current}
			<div class="vcard">
				<small>{current.place}</small>
				<b>{current.title}</b>
				<i></i>
			</div>
		{/if}
	</div>
</div>

<div class="curtain" class:off={loaderOff || stage.cover} aria-hidden="true">
	<div class="loader" style:--p={shown}>
		<svg viewBox={COAST_VB} class="coast">
			{#each COAST_PATHS as d}
				<path {d} class="ghost" />
			{/each}
			{#each COAST_PATHS as d, i}
				<path {d} pathLength="1" style:--d={i / COAST_PATHS.length} />
			{/each}
		</svg>
		<div class="lbl">
			<span class="brand">Sea Estate</span>
			<span class="meta">{T.loading} · <b>{Math.round(shown * 100)}%</b></span>
			<i class="bar"><i></i></i>
		</div>
	</div>
</div>

<div
	class="horizon"
	class:drawn={horizonDrawn}
	class:gone={stage.phase !== 'intro'}
	bind:this={horizonEl}
	aria-hidden="true"
></div>

<div class="towns" class:on={showPins} class:story={storyText} style:--inter={stage.inter} bind:this={townsEl}>
	{#each placeInfo as t, i}<button
			class="t{t.tier}"
			tabindex={showPins ? 0 : -1}
			onpointerenter={() => (hover = i)}
			onpointerleave={() => (hover = -1)}
			onfocus={() => (hover = i)}
			onblur={() => (hover = -1)}
			onclick={() => sceneRef.api?.flyToPlace(t.lat, t.lon)}>{t.name}</button
		>{/each}
</div>

{#if showPins && hover >= 0}
	{@const t = placeInfo[hover]}
	<aside class="card" bind:this={cardEl} aria-live="polite">
		<small>{t.kind}</small>
		<h3>{t.name}</h3>
		<p>{t.about}</p>
		{#if t.tier}<small class="ap">✈ {t.airport}</small>{/if}
	</aside>
{/if}

<nav class="pins" class:on={showPins} class:story={storyText} style:--inter={stage.inter} bind:this={pinsEl} aria-label={T.pinsNav}>
	{#each groups as g (g.place)}
		{#if g.items.length === 1}
			<a class="pin" href={L('/objects/' + g.items[0].slug)} tabindex={showPins ? 0 : -1}>
				<span class="stem"></span>
				<span class="label">{placeName(g.place, lang())}</span>
			</a>
		{:else}
			<div class="pin multi" class:open={openGroup === g.place} role="group" aria-label="{placeName(g.place, lang())}: {T.count(g.items.length)}" onpointerleave={(e) => e.pointerType === 'mouse' && (openGroup = null)}>
				<span class="stem"></span>
				<button class="label" tabindex={showPins ? 0 : -1} aria-expanded={openGroup === g.place} onpointerenter={(e) => e.pointerType === 'mouse' && (openGroup = g.place)} onclick={() => (openGroup = openGroup === g.place ? null : g.place)}>{placeName(g.place, lang())} <em>· {g.items.length}</em></button>
				<ul class="plist">
					{#each g.items as p (p.slug)}
						{@const lp = localProp(p, lang())}
						<li><a href={L('/objects/' + p.slug)} tabindex={openGroup === g.place ? 0 : -1} onclick={() => (openGroup = null)}><span>{lp.title}{#if p.demo}{T.demo}{/if}</span><small>{[fmtPrice(p.price), p.area && `${p.area} ${F().m}²`, p.sea?.meters && `${F().dist(p.sea.meters)} ${T.toSea}`].filter(Boolean).join(' · ')}</small></a></li>
					{/each}
				</ul>
			</div>
		{/if}
	{/each}
</nav>

<div class="ctx" class:on={stage.phase === 'object' && stage.dim < 0.3 && !stage.cine} bind:this={ctxEl} aria-hidden="true"></div>

<div class="tape" class:on={stage.phase === 'object' && current && !stage.cine} bind:this={tapeEl} aria-hidden="true">
	<b>{tapeValue}</b> {T.toSea}
</div>

<p class="ticker" class:off={path() !== MAP || stage.sheet} aria-hidden="true">
	<span bind:this={coordsEl}>43.20° N · 27.91° E</span> · {T.country} {clock}
</p>

{#if showPins && stage.webgl}
	<div class="mapctl">
		{#if stage.explore}
			<span>{T.hintExplore}</span>
			<button onclick={() => { stage.explore = false; sceneRef.api?.resetView(); }}>{T.back}</button>
		{:else}
			<span>{T.hintStory}</span>
			<button class="mob" aria-label={T.explore} onclick={() => { stage.explore = true; sceneRef.api?.explore(); }}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3" /></svg>
			</button>
		{/if}
	</div>
	<div class="compass" class:ex={stage.explore} aria-label={T.view}>
		<button aria-label={T.tiltUp} onclick={() => sceneRef.api?.orbit(0, -0.18)}>▲</button>
		<div class="row">
			<button aria-label={T.left} onclick={() => sceneRef.api?.orbit(-0.4, 0)}>⟲</button>
			<div
				class="dial"
				bind:this={compassEl}
				role="slider"
				tabindex="0"
				aria-valuenow="0"
				aria-label={T.dial}
				onpointerdown={(e) => {
					e.currentTarget.setPointerCapture(e.pointerId);
					let lx = e.clientX, ly = e.clientY;
					const mv = (ev) => {
						sceneRef.api?.orbit((ev.clientX - lx) * 0.012, (ly - ev.clientY) * -0.008);
						lx = ev.clientX;
						ly = ev.clientY;
					};
					const up = () => {
						e.currentTarget?.removeEventListener('pointermove', mv);
						removeEventListener('pointerup', up);
					};
					e.currentTarget.addEventListener('pointermove', mv);
					addEventListener('pointerup', up);
				}}
				ondblclick={() => { stage.explore = false; sceneRef.api?.resetView(); }}
			>
				<span class="n">{T.north}</span>
			</div>
			<button aria-label={T.right} onclick={() => sceneRef.api?.orbit(0.4, 0)}>⟳</button>
		</div>
		<button aria-label={T.tiltDown} onclick={() => sceneRef.api?.orbit(0, 0.18)}>▼</button>
		<div class="row zoom">
			<button aria-label={T.zoomIn} onclick={() => sceneRef.api?.zoom(0.7)}>+</button>
			<button aria-label={T.zoomOut} onclick={() => sceneRef.api?.zoom(1.4)}>−</button>
		</div>
	</div>
{/if}

{#if stage.webgl}
	<button class="sound" class:on={soundOn} class:cine={stage.cine} class:away={sy > vh * 0.35} onclick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? T.soundOff : T.soundOnAria}>
		<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>{soundOn ? T.soundLabel : T.soundBtn}
	</button>
{/if}

{#if showSkip}
	<button class="skip" onclick={() => sceneRef.api?.skipIntro()}>{T.skip}</button>
{/if}

<style>
	.stage {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: radial-gradient(120% 80% at 80% 30%, #3a2b2b 0%, #0d1d24 45%, var(--ground) 100%);
	}
	canvas {
		width: 100%;
		height: 100%;
		display: block;
	}
	.fallback canvas {
		display: none;
	}
	.veil {
		position: absolute;
		inset: 0;
		z-index: 2;
		display: grid;
		place-items: center;
		pointer-events: none;
		opacity: 0;
		background: radial-gradient(90% 70% at 50% 50%, rgba(8, 16, 22, 0.9), #04090d 100%);
		transition: opacity 1.4s var(--ease);
	}
	.veil.on {
		opacity: 1;
		transition: opacity 0.45s ease-out;
	}
	.vcard {
		display: grid;
		justify-items: center;
		gap: 10px;
		padding: 0 var(--gutter);
		text-align: center;
		translate: 0 8px;
		transition: translate 1.4s var(--ease);
	}
	.veil.on .vcard {
		translate: 0 0;
	}
	.vcard small {
		color: var(--accent);
		font-size: 13px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	.vcard b {
		max-width: 16em;
		font-size: clamp(24px, 3.2vw, 40px);
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: -0.03em;
		text-wrap: balance;
	}
	.vcard i {
		display: block;
		width: 120px;
		height: 1px;
		margin-top: 8px;
		background: linear-gradient(90deg, transparent, var(--accent), transparent);
		background-size: 200% 100%;
		animation: vsweep 1.6s linear infinite;
	}
	@keyframes vsweep {
		from { background-position: 100% 0; }
		to { background-position: -100% 0; }
	}
	.stage::after,
	.stage::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
	}
	.stage::after {
		background: radial-gradient(130% 100% at 50% 42%, transparent 50%, rgba(2, 6, 9, 0.6) 100%);
	}
	.stage::before {
		z-index: 2;
		opacity: 0.07;
		background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
	}
	.towns {
		position: fixed;
		inset: 0;
		z-index: 3;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.8s var(--ease);
	}
	.towns.on {
		opacity: 1;
	}
	.sound {
		position: fixed;
		left: 50%;
		translate: -50% 0;
		top: 22px;
		z-index: 21;
		display: flex;
		align-items: center;
		gap: 9px;
		padding: 6px 2px;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: 12px;
		letter-spacing: 0.06em;
		cursor: pointer;
		text-shadow: 0 1px 8px rgba(0, 0, 0, 0.9);
		transition: opacity 0.9s var(--ease);
	}
	.sound.cine {
		opacity: 0;
		pointer-events: none;
	}
	.sound:hover,
	.sound.on {
		color: var(--ink);
	}
	.bars {
		display: flex;
		align-items: flex-end;
		gap: 2px;
		height: 12px;
	}
	.bars i {
		width: 2px;
		height: 3px;
		background: currentColor;
	}
	.sound.on .bars i {
		background: var(--accent);
		animation: eq 1.1s ease-in-out infinite alternate;
	}
	.sound.on .bars i:nth-child(2) {
		animation-delay: -0.4s;
	}
	.sound.on .bars i:nth-child(3) {
		animation-delay: -0.8s;
	}
	.sound.on .bars i:nth-child(4) {
		animation-delay: -0.2s;
	}
	@keyframes eq {
		from {
			height: 3px;
		}
		to {
			height: 12px;
		}
	}
	.mapctl {
		position: fixed;
		left: 50%;
		bottom: 20px;
		translate: -50% 0;
		z-index: 6;
		font-size: 12px;
		color: var(--muted);
		white-space: nowrap;
		display: flex;
		gap: 14px;
		align-items: center;
		text-shadow: 0 1px 8px rgba(0, 0, 0, 0.9);
	}
	.mapctl button {
		color: var(--ink);
		border: 1px solid var(--line);
		background: rgba(3, 9, 13, 0.55);
		backdrop-filter: blur(6px);
		padding: 7px 12px;
		border-radius: 2px;
		font-size: 13px;
	}
	.mapctl button.mob {
		display: none;
	}
	.mapctl button:hover {
		border-color: var(--accent);
	}
	.compass {
		position: fixed;
		right: var(--gutter);
		top: 96px;
		z-index: 6;
		display: grid;
		justify-items: center;
		gap: 4px;
		user-select: none;
	}
	.compass .zoom {
		margin-top: 6px;
	}
	.compass .zoom button {
		font-size: 16px;
		line-height: 1;
	}
	.compass .row {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.compass button {
		width: 28px;
		height: 28px;
		color: var(--ink);
		background: rgba(3, 9, 13, 0.5);
		border: 1px solid var(--line);
		border-radius: 50%;
		font-size: 12px;
		backdrop-filter: blur(6px);
	}
	.compass button:hover {
		border-color: var(--accent);
	}
	.dial {
		width: 58px;
		height: 58px;
		border-radius: 50%;
		border: 1px solid var(--line);
		background:
			repeating-conic-gradient(from 0deg, rgba(236, 239, 232, 0.35) 0 1deg, transparent 1deg 30deg),
			radial-gradient(circle, rgba(3, 9, 13, 0.35) 55%, rgba(3, 9, 13, 0.6));
		backdrop-filter: blur(6px);
		cursor: grab;
		position: relative;
		rotate: var(--az, 0deg);
		touch-action: none;
	}
	.dial .n {
		position: absolute;
		left: 50%;
		top: 3px;
		translate: -50% 0;
		font-size: 10px;
		font-weight: 600;
		color: var(--accent);
	}
	.card {
		position: fixed;
		left: 0;
		top: 0;
		z-index: 7;
		width: 280px;
		padding: 14px 16px;
		background: rgba(6, 13, 18, 0.82);
		border: 1px solid var(--line);
		border-left: 2px solid var(--accent);
		backdrop-filter: blur(10px);
		pointer-events: none;
		animation: cardIn 0.25s var(--ease);
	}
	@keyframes cardIn {
		from {
			opacity: 0;
			translate: 0 6px;
		}
	}
	.card small {
		font-size: 10.5px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.card h3 {
		margin: 4px 0 6px;
		font-size: 20px;
		font-weight: 400;
		color: var(--ink);
	}
	.card p {
		margin: 0 0 10px;
		font-size: 13.5px;
		line-height: 1.45;
		color: rgba(236, 239, 232, 0.82);
	}
	.card .ap {
		letter-spacing: 0.04em;
		text-transform: none;
		color: var(--accent);
	}
	.towns button:hover,
	.towns button:focus-visible {
		color: var(--accent);
		outline: none;
	}
	.towns .t1 {
		font-size: 12.5px;
		letter-spacing: 0.24em;
		color: rgba(236, 239, 232, 0.8);
		font-weight: 500;
	}
	.towns .t0 {
		font-size: 15px;
		letter-spacing: 0.55em;
		font-style: italic;
		text-transform: uppercase;
		color: rgba(200, 225, 230, 0.5);
		font-weight: 300;
	}
	.towns .t3 {
		text-transform: none;
		letter-spacing: 0.04em;
		font-style: italic;
		font-size: 12px;
	}
	.towns button {
		pointer-events: auto;
		cursor: pointer;
		background: none;
		border: 0;
		padding: 4px 6px;
		font-family: inherit;
		position: absolute;
		left: 0;
		top: 0;
		translate: -50% -50%;
		font-size: 10.5px;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: rgba(236, 239, 232, 0.55);
		text-shadow: 0 1px 8px rgba(0, 0, 0, 0.9);
		white-space: nowrap;
		visibility: hidden;
	}
	.dim {
		position: absolute;
		inset: 0;
		background: var(--ground);
		pointer-events: none;
		transition: opacity 0.9s var(--ease);
	}
	.curtain {
		position: fixed;
		inset: 0;
		z-index: 40;
		background: #03090d;
		transition: opacity 1.4s var(--ease);
		pointer-events: none;
	}
	.towns.on,
	.pins.on {
		opacity: calc(1 - var(--inter, 0) * 0.85) !important;
	}
	@media (max-width: 760px) {
		.towns.story,
		.pins.story {
			mask-image: linear-gradient(#000 40%, transparent 54%);
		}
	}
	.ctx {
		position: fixed;
		inset: 0;
		z-index: 3;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.8s var(--ease);
	}
	.ctx.on {
		opacity: 1;
		transition-delay: 1.4s;
	}
	.ctx :global(.cl) {
		position: absolute;
		left: 0;
		top: 0;
		display: grid;
		gap: 1px;
		padding-left: 12px;
		translate: -6px -50%;
		font-size: 12px;
		white-space: nowrap;
		color: var(--ink);
		text-shadow: 0 1px 10px rgba(0, 0, 0, 0.9);
		transition: opacity 0.4s;
	}
	.ctx :global(.cl)::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		width: 6px;
		height: 6px;
		margin-top: -3px;
		border-radius: 50%;
		background: var(--ink);
		box-shadow: 0 0 10px rgba(255, 210, 150, 0.8);
	}
	.ctx :global(.cl span) {
		font-size: 11px;
		color: var(--muted);
	}
	.ctx :global(.cl.beach) {
		font-size: 14px;
	}
	.ctx :global(.cl.beach b) {
		color: #ffd29a;
		font-weight: 500;
	}
	.ctx :global(.cl.beach::before) {
		background: #ffd29a;
		width: 8px;
		height: 8px;
		margin-top: -4px;
	}
	.ctx :global(.cl.complex) {
		translate: -50% -100%;
		padding: 0 0 14px;
		justify-items: center;
		font-size: 13px;
		letter-spacing: 0.04em;
	}
	.ctx :global(.cl.complex::before) {
		left: 50%;
		top: auto;
		bottom: 0;
		width: 1px;
		height: 12px;
		margin: 0;
		border-radius: 0;
		background: rgba(255, 220, 170, 0.7);
	}
	@media (max-width: 760px) {
		.ctx :global(.cl.poi) {
			display: none;
		}
	}
	.curtain.off {
		opacity: 0;
	}
	.loader {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		transition:
			opacity 0.8s var(--ease),
			scale 1.6s var(--ease);
	}
	.curtain.off .loader {
		opacity: 0;
		scale: 1.25;
	}
	@media (max-width: 760px) {
		/* the home headline sits over the loader's top: keep the coast drawing below it */
		.coast {
			height: 42vh !important;
			margin-top: 20vh;
		}
	}
	.coast {
		height: min(62vh, 560px);
		overflow: visible;
		filter: drop-shadow(0 0 10px rgba(255, 196, 130, 0.45));
	}
	.coast path {
		fill: none;
		stroke: #f1c48d;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 1;
		/* each piece of coast draws in turn, north to south, following the real progress */
		stroke-dashoffset: calc(1 - clamp(0, (var(--p) * 1.15 - var(--d)) * 6, 1));
		opacity: calc(0.35 + 0.65 * clamp(0, (var(--p) * 1.15 - var(--d)) * 6, 1));
	}
	.coast path {
		stroke-width: 1.4;
	}
	.coast path.ghost {
		stroke: rgba(241, 196, 141, 0.14);
		stroke-dasharray: none;
		stroke-dashoffset: 0;
		opacity: 1;
	}
	.lbl {
		position: absolute;
		left: 50%;
		bottom: max(9vh, 56px);
		translate: -50% 0;
		display: grid;
		justify-items: center;
		gap: 10px;
		color: var(--ink);
	}
	.brand {
		font-size: 13px;
		letter-spacing: 0.32em;
		text-transform: uppercase;
	}
	.meta {
		font-size: 12px;
		color: var(--muted);
		letter-spacing: 0.04em;
	}
	.meta b {
		font-weight: 400;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
	}
	.bar {
		width: 160px;
		height: 1px;
		background: rgba(255, 255, 255, 0.12);
		overflow: hidden;
	}
	.bar i {
		display: block;
		height: 100%;
		width: 100%;
		background: var(--accent);
		transform-origin: left;
		scale: var(--p) 1;
	}
	.loader::after {
		/* slow swell of light behind the coast */
		content: '';
		position: absolute;
		width: 60vmin;
		height: 60vmin;
		border-radius: 50%;
		background: radial-gradient(closest-side, rgba(240, 170, 110, 0.12), transparent);
		animation: swell 3.2s ease-in-out infinite;
		z-index: -1;
	}
	@keyframes swell {
		50% {
			scale: 1.25;
			opacity: 0.6;
		}
	}
	.horizon {
		position: fixed;
		left: 0;
		right: 0;
		height: 1px;
		z-index: 2;
		background: linear-gradient(90deg, transparent, var(--accent) 20%, #fff2dc 55%, var(--accent) 85%, transparent);
		box-shadow: 0 0 14px var(--accent);
		transform: scaleX(0);
		transform-origin: left;
		opacity: 0.85;
		pointer-events: none;
		transition:
			transform 1.8s var(--ease) 0.5s,
			opacity 1.2s var(--ease);
	}
	.horizon.drawn {
		transform: scaleX(1);
	}
	.horizon.gone {
		opacity: 0;
	}
	.pins {
		position: fixed;
		inset: 0;
		z-index: 4;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.6s var(--ease);
	}
	.pins.on {
		opacity: 1;
	}
	.pins.on .pin {
		pointer-events: auto;
	}
	.pin {
		position: absolute;
		left: 0;
		top: 0;
		visibility: hidden;
		text-decoration: none;
		--lift: 0px;
		--dx: 0px;
	}
	.stem {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 1px;
		height: calc(8px + var(--lift));
		background: linear-gradient(to top, var(--accent), rgba(255, 199, 122, 0.25));
	}
	.label {
		position: absolute;
		left: 0;
		bottom: calc(8px + var(--lift));
		translate: calc(-50% + var(--dx)) 0;
		font-size: 13px;
		white-space: nowrap;
		padding: 6px 10px 6px 20px;
		background: rgba(3, 9, 13, 0.55);
		backdrop-filter: blur(6px);
		border: 1px solid var(--line);
		border-radius: 2px;
		transition: border-color 0.3s;
	}
	.label::before {
		content: '';
		position: absolute;
		left: 9px;
		top: 50%;
		width: 5px;
		height: 5px;
		margin-top: -2.5px;
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 8px var(--accent);
	}
	.pin:hover .label,
	.pin:focus-visible .label,
	.pin.open .label {
		border-color: var(--accent);
	}
	button.label {
		color: inherit;
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}
	.label em {
		font-style: normal;
		color: var(--accent);
	}
	.plist {
		position: absolute;
		left: 0;
		bottom: calc(8px + var(--lift) + 36px);
		translate: -50% 6px;
		margin: 0;
		padding: 4px;
		list-style: none;
		display: grid;
		gap: 2px;
		width: max-content;
		max-width: min(320px, 86vw);
		background: rgba(3, 9, 13, 0.72);
		backdrop-filter: blur(10px);
		border: 1px solid var(--line);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.25s,
			translate 0.25s,
			visibility 0s 0.25s;
	}
	.pin.open .plist {
		opacity: 1;
		visibility: visible;
		translate: -50% 0;
		transition:
			opacity 0.25s,
			translate 0.25s;
	}
	.plist a {
		display: grid;
		gap: 2px;
		padding: 8px 12px;
		text-decoration: none;
		color: var(--ink);
		font-size: 13px;
		border-left: 2px solid transparent;
	}
	.plist a:hover,
	.plist a:focus-visible {
		background: rgba(255, 210, 154, 0.08);
		border-left-color: var(--accent);
	}
	.plist small {
		font-size: 11px;
		color: var(--muted);
	}
	.tape {
		position: fixed;
		left: 0;
		top: 0;
		z-index: 3;
		translate: -50% -50%;
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		color: var(--accent);
		white-space: nowrap;
		text-shadow: 0 0 12px rgba(0, 0, 0, 0.85);
		pointer-events: none;
		visibility: hidden;
	}
	.tape.on {
		visibility: visible;
	}
	.tape b {
		font-size: 22px;
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	.ticker {
		position: fixed;
		left: var(--gutter);
		bottom: 20px;
		z-index: 3;
		font-size: 12px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}
	.skip {
		position: fixed;
		right: var(--gutter);
		bottom: 20px;
		z-index: 41;
		font-size: 13px;
		color: var(--muted);
		border-bottom: 1px solid var(--line);
		padding: 4px 0;
	}
	.skip:hover {
		color: var(--ink);
		border-color: var(--ink);
	}
	.ticker.off {
		display: none;
	}
	@media (max-width: 760px) {
		.sound {
			font-size: 0;
			gap: 0;
			/* next to the map button under the header: the header nav (with Журнал) reaches 160 px on phones */
			top: 66px;
			left: auto;
			right: calc(var(--gutter) + 46px);
			translate: none;
			width: 32px;
			height: 32px;
			padding: 0;
			justify-content: center;
			border: 1px solid var(--line);
			border-radius: 50%;
			background: rgba(3, 9, 13, 0.35);
			backdrop-filter: blur(6px);
			transition: opacity 0.4s;
		}
		.sound.away {
			opacity: 0;
			pointer-events: none;
		}
		.mapctl {
			left: auto;
			right: var(--gutter);
			translate: none;
			bottom: auto;
			top: 64px;
		}
		.mapctl span {
			display: none;
		}
		.compass {
			display: none;
			top: auto;
			bottom: 24px;
		}
		.compass.ex {
			display: grid;
		}
		.compass button {
			width: 38px;
			height: 38px;
			font-size: 14px;
		}
		.compass .dial {
			width: 50px;
			height: 50px;
		}
		.mapctl button.mob {
			display: grid;
			place-items: center;
			width: 38px;
			height: 38px;
			padding: 0;
			border-radius: 50%;
		}
		.mapctl button.mob svg {
			width: 18px;
			height: 18px;
			fill: none;
			stroke: currentColor;
			stroke-width: 1.4;
			stroke-linecap: round;
		}
		.compass {
			right: auto;
			left: var(--gutter);
		}
		.ticker {
			display: none;
		}
	}
</style>
