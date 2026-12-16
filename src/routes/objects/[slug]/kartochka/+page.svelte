<script>
	// A4 card for clients (WhatsApp / email). tools/make_pdf.py prints it to static/objects/<slug>/sea-estate-<slug>.pdf
	import Logo from '#lib/Logo.svelte';
	import { formatDistance } from '#lib/geo/math.js';
	import { buyCosts } from '#lib/data/costs.js';
	import { CONTACTS } from '#lib/contacts.js';

	let { data } = $props();
	const p = $derived(data.property);
	const eur = (n) => `${Math.round(n).toLocaleString('ru-RU')} €`;
	const price = $derived(p.price ? eur(p.price) : 'по запросу');
	const photos = $derived(p.media?.photos ?? []);
	// a calm spread: living room, bedroom, terrace if the plan knows them, else the first ones
	const pick = $derived.by(() => {
		const want = ['living', 'terrace', 'bed', 'bed1', 'bath'];
		const idx = [];
		for (const id of want) {
			const r = p.plan?.rooms?.find((x) => x.id === id);
			const i = r?.photos?.find((k) => !idx.includes(k));
			if (i !== undefined && photos[i]) idx.push(i);
		}
		for (let i = 0; idx.length < 6 && i < photos.length; i++) if (!idx.includes(i) && photos[i].group !== 'complex') idx.push(i);
		// the complex (pool) sells the flat: its first shot takes the 4th tile when there is one
		const ci = photos.findIndex((ph) => ph.group === 'complex');
		if (ci >= 0) idx.splice(3, 0, ci);
		return idx.slice(0, 6).map((i) => photos[i]);
	});
	const facts = $derived(
		[
			['Цена', price, p.price && p.area ? `${eur(p.price / p.area)} за м²` : null],
			['Площадь', p.area ? `${p.area} м²` : null],
			['Комнат', p.rooms ? `${p.rooms}` : null, p.rooms > 1 ? `${p.rooms - 1} ${p.rooms - 1 === 1 ? 'спальня' : p.rooms - 1 < 5 ? 'спальни' : 'спален'}` : null],
			['Этаж', p.floor],
			['До моря', formatDistance(p.sea.meters), p.ctx?.beach ? `пляж ${p.ctx.beach.min} мин пешком` : null],
			['Дом сдан', p.year ? `${p.year}` : null],
			['Поддержка', p.fee ? `${eur(p.fee)}` : null, p.fee ? 'в год' : null],
			['Аэропорт', formatDistance(p.airport.meters), p.airport.name]
		].filter((f) => f[1])
	);
	const costs = $derived(p.price ? buyCosts(p.price, p.place) : null);
	const near = $derived(
		[
			p.ctx?.beach ? ['Пляж', `${p.ctx.beach.min} мин${p.ctx.beach.direct ? ' через комплекс' : ''}`] : null,
			p.ctx?.centre ? [p.ctx.centre.name, `${p.ctx.centre.min} мин · ${(p.ctx.centre.walk / 1000).toFixed(1).replace('.', ',')} км`] : null,
			...(p.ctx?.pois ?? []).filter((q) => q.kind !== 'Ресторан').map((q) => [q.kind, `${q.min} мин`])
		].filter(Boolean)
	);
	const today = new Date().toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
</script>

<svelte:head>
	<title>{p.title} · карточка объекта · Sea Estate</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="pdf">
	<!-- 1 -->
	<section class="sheet">
		<header class="top">
			<Logo size={34} />
			<span class="site">sea-estate.com</span>
		</header>
		<figure class="map">
			<img src="/objects/{p.slug}/print/map.jpg" alt="" />
			<figcaption>Расположение на 3D-модели побережья · {p.place}</figcaption>
		</figure>
		<p class="kick">{p.place} · {p.type}</p>
		<h1>{p.title}</h1>
		<p class="line">{p.line}</p>
		<dl class="facts">
			{#each facts as [k, v, s]}
				<div><dt>{k}</dt><dd>{v}</dd>{#if s}<small>{s}</small>{/if}</div>
			{/each}
		</dl>
		<div class="cols c1">
			<div>
				{#if p.highlights?.length}
					<h2>Главное</h2>
					<ul class="hl">
						{#each p.highlights as h}<li>{h}</li>{/each}
					</ul>
				{/if}
			</div>
			<div>
				{#if near.length}
					<h2>Рядом пешком</h2>
					<ul class="near">{#each near.slice(0, 5) as [k, v]}<li><span>{k}</span><em>{v}</em></li>{/each}</ul>
				{/if}
			</div>
		</div>
		<footer class="foot"><span>Цены и площади по документам и объявлению владельца, {today}</span><span>1 / 3</span></footer>
	</section>

	<!-- 2 -->
	<section class="sheet">
		<div class="grid">
			{#each pick as ph}
				<img src={ph.src.replace(/\/([^/]+)\.webp$/, '/print/$1.jpg')} alt="" />
			{/each}
		</div>
		<div class="cols">
			<div>
				<h2>О квартире</h2>
				<p class="desc">{p.description}</p>
			</div>
			<div>
				{#if p.layout?.length}
					<h2>Планировка</h2>
					<ul class="list">{#each p.layout as x}<li>{x}</li>{/each}</ul>
				{/if}
				{#if p.complex?.length}
					<h2>В комплексе</h2>
					<p class="tags">{p.complex.join(' · ')}</p>
				{/if}
				{#if p.features?.length}
					<h2>Дом</h2>
					<p class="tags">{p.features.join(' · ')}</p>
				{/if}
			</div>
		</div>
		<footer class="foot"><span>{p.title}</span><span>2 / 3</span></footer>
	</section>

	<!-- 3 -->
	<section class="sheet">
		<div class="cols">
			<div>
				{#if costs}
					<h2>Расходы при покупке</h2>
					<table>
						<tbody>
							<tr class="base"><th>Цена</th><td>{eur(p.price)}</td></tr>
							{#each costs.rows as r (r.k)}
								<tr><th>{r.name}<small>{r.note}</small></th><td>{r.v ? eur(r.v) : '0 €'}</td></tr>
							{/each}
							<tr class="sum"><th>Итого с расходами</th><td>{eur(p.price + costs.total)}</td></tr>
						</tbody>
					</table>
					<p class="fine">Расчёт по официальным тарифам Болгарии; точную сумму назовёт нотариус перед сделкой.</p>
				{/if}
			</div>
			<div>
				{#if p.ctx?.climate?.length}
					<h2>Погода по месяцам</h2>
					<table class="clim">
						<thead><tr><th></th><th>Воздух днём</th><th>Море</th><th>Солнце</th></tr></thead>
						<tbody>
							{#each p.ctx.climate as c}
								<tr class:sw={c.sea >= 21}><th>{c.m}</th><td>{Math.round(c.air)}°</td><td>{Math.round(c.sea)}°</td><td>{Math.round(c.sun)} ч</td></tr>
							{/each}
						</tbody>
					</table>
					<p class="fine">Средние многолетние значения; выделены месяцы, когда море теплее 21°.</p>
				{/if}
			</div>
		</div>

		<div class="contact">
			<div class="qr">
				{@html data.qr}
			</div>
			<div>
				<h2>Посмотреть вживую или по видеосвязи</h2>
				<p>3D-модель, вид с террасы, маршрут до моря и все фото доступны по QR-коду или на <b>{data.url.replace('https://', '')}</b></p>
				<ul class="tel">
					{#each CONTACTS.phones as c}<li>{c.text}<small>{c.label}</small></li>{/each}
					{#if CONTACTS.email}<li>{CONTACTS.email}<small>Почта · пишите также в WhatsApp и Telegram</small></li>{/if}
				</ul>
				<p class="fine">Для покупателя без комиссии. Проверяем документы и сопровождаем сделку до получения ключей.</p>
			</div>
		</div>
		<footer class="foot"><span>Sea Estate · недвижимость у моря, Болгария</span><span>3 / 3</span></footer>
	</section>
</div>

<style>
	:global(html:has(.pdf)),
	:global(body:has(.pdf)) {
		background: #e9e6df;
		color: #13232b;
	}
	@page {
		size: A4;
		margin: 0;
	}
	.pdf {
		--ink: #13232b;
		--muted: #5d6b70;
		--line: #d9d4ca;
		--accent: #b5732f;
		font-family: 'Onest', system-ui, sans-serif;
		color: var(--ink);
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
		display: grid;
		justify-content: center;
		gap: 24px;
		padding: 24px 0;
	}
	.sheet {
		width: 210mm;
		height: 297mm;
		padding: 14mm 15mm 12mm;
		background: #fbfaf7;
		position: relative;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		box-shadow: 0 4px 30px rgba(0, 0, 0, 0.12);
	}
	/* the A4 card opened on a phone (link from the object page): scale the sheets to the screen */
	@media screen and (max-width: 820px) {
		.sheet {
			zoom: 0.95;
		}
	}
	@media screen and (max-width: 600px) {
		.sheet {
			zoom: 0.7;
		}
	}
	@media screen and (max-width: 430px) {
		.sheet {
			zoom: 0.47;
		}
	}
	@media print {
		:global(html:has(.pdf)),
		:global(body:has(.pdf)) {
			background: #fbfaf7;
		}
		.pdf {
			display: block;
			padding: 0;
		}
		.sheet {
			box-shadow: none;
			break-after: page;
		}
		.sheet:last-child {
			break-after: auto;
		}
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 7mm;
		color: var(--ink);
	}
	.site {
		font-size: 12px;
		letter-spacing: 0.08em;
		color: var(--muted);
	}
	.map {
		margin: 0 -15mm;
		position: relative;
	}
	.map img {
		display: block;
		width: 100%;
		height: 84mm;
		object-fit: cover;
	}
	.map figcaption {
		position: absolute;
		left: 15mm;
		bottom: 3mm;
		font-size: 10px;
		color: rgba(255, 255, 255, 0.85);
		letter-spacing: 0.04em;
	}
	.kick {
		margin-top: 7mm;
		font-size: 12px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--accent);
	}
	h1 {
		font-size: 34px;
		line-height: 1.04;
		font-weight: 500;
		letter-spacing: -0.02em;
		margin: 3mm 0 4mm;
	}
	.line {
		font-size: 16px;
		line-height: 1.45;
		color: var(--muted);
		max-width: 150mm;
	}
	.facts {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		margin: 7mm 0 0;
		border-top: 1px solid var(--line);
	}
	.facts div {
		padding: 3mm 3mm 3mm 0;
		border-bottom: 1px solid var(--line);
	}
	dt {
		font-size: 10.5px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	dd {
		margin: 1.5mm 0 0;
		font-size: 19px;
		font-weight: 500;
	}
	.facts small {
		display: block;
		font-size: 11px;
		color: var(--muted);
		margin-top: 0.5mm;
	}
	.c1 {
		margin-top: 7mm;
	}
	.hl {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 2.5mm;
		font-size: 14px;
	}
	.hl li::before {
		content: '';
		display: inline-block;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent);
		margin: 0 3mm 1px 0;
	}
	.foot {
		margin-top: auto;
		display: flex;
		justify-content: space-between;
		font-size: 9.5px;
		color: var(--muted);
		padding-top: 4mm;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 2.5mm;
	}
	.grid img {
		width: 100%;
		aspect-ratio: 3 / 3.6;
		object-fit: cover;
		display: block;
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 9mm;
		margin-top: 8mm;
	}
	h2 {
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--accent);
		font-weight: 600;
		margin: 0 0 3mm;
	}
	.cols > div > h2:not(:first-child) {
		margin-top: 6mm;
	}
	.desc {
		font-size: 13px;
		line-height: 1.6;
	}
	.list {
		padding-left: 4mm;
		margin: 0;
		font-size: 12.5px;
		line-height: 1.55;
	}
	.tags {
		font-size: 12.5px;
		line-height: 1.55;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 12.5px;
	}
	th,
	td {
		text-align: left;
		padding: 2.4mm 0;
		border-bottom: 1px solid var(--line);
		vertical-align: top;
		font-weight: 400;
	}
	td {
		text-align: right;
		white-space: nowrap;
		padding-left: 3mm;
	}
	th small {
		display: block;
		color: var(--muted);
		font-size: 10.5px;
	}
	tr.base th,
	tr.base td,
	tr.sum th,
	tr.sum td {
		font-weight: 600;
	}
	tr.sum th,
	tr.sum td {
		border-bottom: 0;
		border-top: 1.5px solid var(--ink);
		font-size: 14px;
	}
	.fine {
		font-size: 10.5px;
		color: var(--muted);
		line-height: 1.5;
		margin-top: 3mm;
	}
	.clim th,
	.clim td {
		padding: 1.4mm 0;
		font-size: 11.5px;
		text-align: right;
	}
	.clim th:first-child {
		text-align: left;
		color: var(--muted);
	}
	.clim thead th {
		font-size: 9.5px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.clim tr.sw td:nth-child(3) {
		color: var(--accent);
		font-weight: 600;
	}
	.near {
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: 12.5px;
	}
	.near li {
		display: flex;
		justify-content: space-between;
		padding: 2.2mm 0;
		border-bottom: 1px solid var(--line);
	}
	.near em {
		font-style: normal;
		color: var(--muted);
	}
	.contact {
		margin-top: auto;
		display: grid;
		grid-template-columns: 38mm 1fr;
		gap: 8mm;
		align-items: start;
		padding: 8mm;
		background: #06131a;
		color: #f1ede4;
	}
	.contact h2 {
		color: #e7a86a;
	}
	.qr {
		background: #fbfaf7;
		padding: 3mm;
	}
	.qr :global(svg) {
		display: block;
		width: 100%;
		height: auto;
	}
	.contact p {
		font-size: 12.5px;
		line-height: 1.5;
	}
	.contact .fine {
		color: rgba(241, 237, 228, 0.6);
	}
	.tel {
		list-style: none;
		padding: 0;
		margin: 4mm 0 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 2.5mm 6mm;
		font-size: 14px;
		font-weight: 500;
	}
	.tel small {
		display: block;
		font-size: 10px;
		font-weight: 400;
		color: rgba(241, 237, 228, 0.6);
	}
</style>
