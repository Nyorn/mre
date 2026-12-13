<script>
	import Viz from '#lib/Viz.svelte';
	let { data } = $props();
	const [first, ...rest] = $derived(data.list);
	const fmt = (d) => (d ? new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
</script>

<svelte:head>
	<title>Журнал о недвижимости в Болгарии · Sea Estate</title>
	<meta name="description" content="Покупка квартиры в Болгарии без воды: расходы сверх цены, налоги владельца, такса поддержки, города побережья. Цифры с источниками." />
	<meta property="og:title" content="Журнал Sea Estate" />
	<meta property="og:description" content="Покупка, налоги и города болгарского побережья: цифры с источниками." />
	{#if !data.list.length}<meta name="robots" content="noindex" />{/if}
</svelte:head>

<section class="mast">
	<Viz name="j-hero" cls="mast-img" eager alt="Терраса у моря, на столике открытый журнал и кофе" w={1920} h={823} />
	<div class="mast-in">
		<p class="k">Журнал Sea Estate</p>
		<h1>Всё, что нужно знать<br />до покупки у моря</h1>
		<p class="sub">Расходы, налоги, содержание и города побережья — коротко, с цифрами и ссылками на первоисточники.</p>
	</div>
</section>

<div class="wrap">
	{#if !data.list.length}
		<p class="lead">Первые статьи готовятся к публикации.</p>
	{/if}
	{#if first}
		<a class="feat" href="/zhurnal/{first.slug}">
			<div class="ph">{#if first.cover}<Viz name={first.cover} alt="" w={1600} h={1000} />{/if}</div>
			<div class="tx">
				<p class="meta"><span class="no">№ 01</span> · {first.tags[0] ?? 'статья'} · {first.mins} мин</p>
				<h2>{first.title}</h2>
				<p class="lead">{first.lead}</p>
				<span class="more">Читать <span aria-hidden="true">→</span></span>
			</div>
		</a>
	{/if}

	<ul class="grid">
		{#each rest as a, i}
			<li>
				<a href="/zhurnal/{a.slug}">
					<div class="ph">{#if a.cover}<Viz name={a.cover} alt="" w={1600} h={1000} />{/if}</div>
					<p class="meta"><span class="no">№ {String(i + 2).padStart(2, '0')}</span> · {a.tags[0] ?? 'статья'} · {a.mins} мин</p>
					<h3>{a.title}</h3>
					<p class="lead">{a.lead}</p>
				</a>
			</li>
		{/each}
	</ul>
	{#if !data.list.length}<p class="empty">Первые статьи готовятся.</p>{/if}
	<p class="note">Обложки — визуализации, созданные нейросетью. Цифры в статьях — из законов, тарифов и решений общин; источники в конце каждой статьи.</p>
</div>

<style>
	.mast {
		position: relative;
		height: min(78vh, 760px);
		min-height: 460px;
		color: #f6f1e8;
		overflow: hidden;
		background: #0b1a20;
	}
	.mast :global(figure.mast-img) {
		position: absolute;
		inset: 0;
	}
	.mast :global(figure.mast-img)::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgba(6, 14, 18, 0.72), rgba(6, 14, 18, 0.15) 60%), linear-gradient(to top, rgba(6, 14, 18, 0.55), transparent 45%);
	}
	.mast-in {
		position: absolute;
		left: var(--gutter);
		bottom: clamp(36px, 8vh, 80px);
		max-width: 760px;
		display: grid;
		gap: 18px;
	}
	.k {
		font-size: 13px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent);
	}
	h1 {
		font-family: var(--serif);
		font-weight: 450;
		font-size: clamp(40px, 6.4vw, 92px);
		line-height: 0.98;
		letter-spacing: -0.025em;
	}
	.sub {
		max-width: 520px;
		font-size: 17px;
		line-height: 1.55;
		color: rgba(246, 241, 232, 0.82);
	}
	.wrap {
		max-width: 1240px;
		margin: 0 auto;
		padding: clamp(48px, 8vw, 110px) var(--gutter) 120px;
	}
	a {
		text-decoration: none;
	}
	.ph {
		overflow: hidden;
		border-radius: 4px;
		background: var(--paper2);
	}
	.ph :global(img) {
		transition: transform 1.2s var(--ease);
	}
	a:hover .ph :global(img) {
		transform: scale(1.04);
	}
	.feat {
		display: grid;
		grid-template-columns: 1.35fr 1fr;
		gap: clamp(24px, 4vw, 64px);
		align-items: center;
		padding-bottom: clamp(48px, 7vw, 90px);
		border-bottom: 1px solid var(--rule);
	}
	.feat .ph {
		aspect-ratio: 16 / 10;
	}
	.meta {
		font-size: 13px;
		color: var(--ink-m);
		letter-spacing: 0.02em;
	}
	.no {
		color: var(--sea);
		font-variant-numeric: tabular-nums;
	}
	.feat h2 {
		font-family: var(--serif);
		font-weight: 500;
		font-size: clamp(30px, 3.4vw, 50px);
		line-height: 1.06;
		letter-spacing: -0.02em;
		margin: 14px 0 18px;
	}
	.lead {
		color: var(--ink-m);
		line-height: 1.6;
		font-size: 16.5px;
	}
	.more {
		display: inline-block;
		margin-top: 26px;
		padding-bottom: 3px;
		border-bottom: 1px solid currentColor;
		color: var(--sea);
	}
	.grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: clamp(36px, 5vw, 64px) clamp(24px, 3vw, 48px);
		padding-top: clamp(48px, 7vw, 90px);
	}
	.grid .ph {
		aspect-ratio: 16 / 10;
		margin-bottom: 18px;
	}
	.grid h3 {
		font-family: var(--serif);
		font-weight: 500;
		font-size: 25px;
		line-height: 1.15;
		letter-spacing: -0.01em;
		margin: 10px 0 10px;
	}
	.grid a:hover h3,
	.feat:hover h2 {
		color: var(--sea);
	}
	.empty,
	.note {
		margin-top: 64px;
		font-size: 13px;
		color: var(--ink-m);
	}
	@media (max-width: 820px) {
		.feat {
			grid-template-columns: 1fr;
		}
	}
</style>
