<script>
	import Viz from '#lib/Viz.svelte';
	let { data } = $props();
	const a = $derived(data.a);
	const fmt = (d) => (d ? new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
	const url = $derived(`https://sea-estate.com/zhurnal/${a.slug}`);
	const ld = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'Article',
			headline: a.title,
			description: a.description,
			datePublished: a.date,
			dateModified: a.updated,
			inLanguage: 'ru',
			mainEntityOfPage: url,
			image: a.cover ? `https://sea-estate.com/viz/${a.cover}-1920.webp` : undefined,
			author: { '@type': 'Organization', name: 'Sea Estate' },
			publisher: { '@type': 'Organization', name: 'Sea Estate', url: 'https://sea-estate.com' }
		}).replace(/</g, '\\u003c')
	);
	let prog = $state(0), active = $state('');
	function onScroll() {
		const el = document.querySelector('.body');
		if (!el) return;
		const r = el.getBoundingClientRect();
		prog = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
		let cur = '';
		for (const h of el.querySelectorAll('h2[id]')) if (h.getBoundingClientRect().top < innerHeight * 0.3) cur = h.id;
		active = cur;
	}
</script>

<svelte:window onscroll={onScroll} />

<svelte:head>
	<title>{a.title} · Журнал Sea Estate</title>
	<meta name="description" content={a.description} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={a.title} />
	<meta property="og:description" content={a.description} />
	{#if a.draft}<meta name="robots" content="noindex" />{/if}
	{@html `<script type="application/ld+json">${ld}</script>`}
</svelte:head>

<div class="bar" style:transform="scaleX({prog})" aria-hidden="true"></div>

<header class="top">
	{#if a.cover}<Viz name={a.cover} cls="cover" eager alt="" w={1600} h={1000} />{/if}
	<div class="top-in">
		<nav class="crumbs" aria-label="Навигация"><a href="/zhurnal">Журнал</a> <span aria-hidden="true">/</span> {a.tags[0] ?? 'статья'}</nav>
		<h1>{a.title}</h1>
		<p class="lead">{a.lead}</p>
		<p class="meta">{a.mins} мин чтения{#if a.updated} · обновлено {fmt(a.updated)}{/if}</p>
	</div>
</header>

<div class="cols">
	<aside class="toc" aria-label="Содержание">
		<p class="toc-h">Содержание</p>
		<ol>
			{#each a.toc as h}
				<li><a href="#{h.id}" class:on={active === h.id}>{h.t}</a></li>
			{/each}
		</ol>
	</aside>
	<article class="body">
		{#if a.draft}
			<p class="draft">Черновик: отмеченные места ещё проверяются по первоисточникам, перед публикацией текст читает юрист.</p>
		{/if}
		{@html a.html}
		<div class="cta">
			<p class="cta-k">Sea Estate</p>
			<p class="cta-t">Подберём квартиру у моря и ещё до первого просмотра посчитаем все расходы под ваш бюджет.</p>
			<div class="cta-b">
				<a class="btn" href="/kontakty">Задать вопрос <span aria-hidden="true">→</span></a>
				<a class="ln" href="/">Смотреть объекты на карте</a>
			</div>
		</div>
	</article>
</div>

{#if data.more.length}
	<section class="more">
		<p class="more-h">Ещё в журнале</p>
		<ul>
			{#each data.more as m}
				<li>
					<a href="/zhurnal/{m.slug}">
						<div class="ph">{#if m.cover}<Viz name={m.cover} alt="" w={1600} h={1000} />{/if}</div>
						<h3>{m.title}</h3>
						<p>{m.mins} мин</p>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.bar {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		height: 2px;
		background: var(--accent);
		transform-origin: 0 50%;
		z-index: 60;
	}
	.top {
		position: relative;
		min-height: min(82vh, 780px);
		display: flex;
		align-items: flex-end;
		color: #f6f1e8;
		background: #0b1a20;
		overflow: hidden;
	}
	.top :global(figure.cover) {
		position: absolute;
		inset: 0;
	}
	.top :global(figure.cover)::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, rgba(6, 14, 18, 0.88), rgba(6, 14, 18, 0.35) 55%, rgba(6, 14, 18, 0.25));
	}
	.top-in {
		position: relative;
		max-width: 920px;
		padding: 140px var(--gutter) clamp(40px, 7vh, 72px);
		display: grid;
		gap: 18px;
	}
	.crumbs {
		font-size: 13px;
		letter-spacing: 0.06em;
		color: var(--accent);
	}
	.crumbs a {
		color: inherit;
	}
	h1 {
		font-family: var(--serif);
		font-weight: 480;
		font-size: clamp(34px, 5vw, 70px);
		line-height: 1.02;
		letter-spacing: -0.022em;
	}
	.lead {
		font-family: var(--serif);
		font-size: clamp(18px, 1.6vw, 21px);
		line-height: 1.5;
		color: rgba(246, 241, 232, 0.86);
		max-width: 720px;
	}
	.meta {
		font-size: 13px;
		color: rgba(246, 241, 232, 0.6);
	}
	.cols {
		max-width: 1180px;
		margin: 0 auto;
		padding: clamp(48px, 7vw, 96px) var(--gutter) 40px;
		display: grid;
		grid-template-columns: 240px minmax(0, 700px);
		gap: clamp(32px, 6vw, 96px);
		justify-content: center;
	}
	.toc {
		position: sticky;
		top: 110px;
		align-self: start;
		font-size: 14px;
	}
	.toc-h {
		font-size: 12px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-m);
		margin-bottom: 14px;
	}
	.toc ol {
		list-style: none;
		display: grid;
		gap: 10px;
		border-left: 1px solid var(--rule);
	}
	.toc a {
		display: block;
		padding-left: 14px;
		margin-left: -1px;
		border-left: 2px solid transparent;
		color: var(--ink-m);
		text-decoration: none;
		line-height: 1.35;
		transition: color 0.3s, border-color 0.3s;
	}
	.toc a:hover,
	.toc a.on {
		color: var(--ink-d);
		border-left-color: var(--sea);
	}
	.draft {
		font-size: 14px;
		line-height: 1.5;
		padding: 12px 16px;
		margin-bottom: 36px;
		border-left: 3px solid #c98a2b;
		background: #f7e8cf;
		color: #5a4118;
	}
	.body {
		font-family: var(--serif);
		font-size: 19px;
		line-height: 1.72;
		color: #222b2e;
	}
	.body :global(h2) {
		font-family: var(--serif);
		font-weight: 540;
		font-size: clamp(26px, 2.5vw, 33px);
		line-height: 1.15;
		letter-spacing: -0.015em;
		margin: 2.2em 0 0.7em;
		color: var(--ink-d);
		scroll-margin-top: 100px;
	}
	.body :global(h3) {
		font-family: Onest, system-ui, sans-serif;
		font-weight: 600;
		font-size: 18px;
		margin: 1.8em 0 0.5em;
		scroll-margin-top: 100px;
	}
	.body :global(p),
	.body :global(ul),
	.body :global(ol) {
		margin: 0 0 1.05em;
	}
	.body :global(ul),
	.body :global(ol) {
		padding-left: 1.3em;
	}
	.body :global(li) {
		margin-bottom: 0.4em;
	}
	.body :global(li::marker) {
		color: var(--sea);
	}
	.body :global(a) {
		color: var(--sea);
		text-decoration-thickness: 1px;
		text-underline-offset: 3px;
	}
	.body :global(strong) {
		font-weight: 620;
		color: var(--ink-d);
	}
	.body :global(blockquote) {
		margin: 1.6em 0;
		padding: 0.2em 0 0.2em 1.1em;
		border-left: 3px solid var(--accent);
		font-style: italic;
	}
	.body :global(.tbl) {
		margin: 1.6em 0 1.8em;
		overflow-x: auto;
		font-family: Onest, system-ui, sans-serif;
		font-size: 15px;
		line-height: 1.45;
	}
	.body :global(table) {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	.body :global(th) {
		text-align: left;
		font-weight: 600;
		font-size: 13px;
		letter-spacing: 0.02em;
		color: var(--ink-m);
		border-bottom: 1.5px solid var(--ink-d);
		padding: 8px 12px 8px 0;
	}
	.body :global(td) {
		border-bottom: 1px solid var(--rule);
		padding: 10px 12px 10px 0;
		vertical-align: top;
	}
	@media (min-width: 761px) {
		.body :global(td:not(:first-child)) {
			white-space: nowrap;
		}
	}
	.body :global(mark.chk) {
		font-family: Onest, system-ui, sans-serif;
		font-size: 11px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		background: #f2d9a7;
		color: #5a4118;
		padding: 1px 5px;
		border-radius: 3px;
		vertical-align: 2px;
	}
	/* the sources list reads as small print */
	.body :global(h2#istochniki ~ ul) {
		font-family: Onest, system-ui, sans-serif;
		font-size: 14px;
		line-height: 1.5;
		color: var(--ink-m);
		word-break: break-word;
	}
	.cta {
		margin-top: 64px;
		padding: clamp(28px, 4vw, 44px);
		background: #0d1d23;
		color: #f1ece3;
		border-radius: 6px;
		font-family: Onest, system-ui, sans-serif;
		display: grid;
		gap: 14px;
	}
	.cta-k {
		font-size: 12px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent);
	}
	.cta-t {
		font-family: var(--serif);
		font-size: clamp(22px, 2.2vw, 28px);
		line-height: 1.25;
	}
	.cta-b {
		display: flex;
		flex-wrap: wrap;
		gap: 14px 28px;
		align-items: center;
		margin-top: 8px;
	}
	.btn {
		background: #f1ece3;
		color: #0d1d23;
		padding: 13px 20px;
		text-decoration: none;
		font-size: 15px;
	}
	.ln {
		color: #f1ece3;
		font-size: 15px;
		text-underline-offset: 4px;
	}
	.more {
		max-width: 1180px;
		margin: 0 auto;
		padding: 40px var(--gutter) 120px;
		border-top: 1px solid var(--rule);
	}
	.more-h {
		font-size: 12px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-m);
		margin: 24px 0 28px;
	}
	.more ul {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 40px;
	}
	.more a {
		text-decoration: none;
	}
	.more .ph {
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border-radius: 4px;
		margin-bottom: 14px;
	}
	.more h3 {
		font-family: var(--serif);
		font-weight: 500;
		font-size: 22px;
		line-height: 1.2;
	}
	.more a:hover h3 {
		color: var(--sea);
	}
	.more p {
		font-size: 13px;
		color: var(--ink-m);
		margin-top: 6px;
	}
	@media (max-width: 900px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
		.toc {
			display: none;
		}
		.body {
			font-size: 18px;
		}
	}
</style>
