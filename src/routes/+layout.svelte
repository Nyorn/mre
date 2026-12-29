<script>
	import '../app.css';
	import { page } from '$app/state';
	import Stage from '#lib/stage/Stage.svelte';
	import Logo from '#lib/Logo.svelte';
	import CookieBanner from '#lib/CookieBanner.svelte';
	import SiteFooter from '#lib/SiteFooter.svelte';
	import { stage } from '#lib/stage/state.svelte.js';
	import { onMount } from 'svelte';
	import { trackContactLinks } from '#lib/track.js';
	import { countVisit } from '#lib/count.js';
	import { lang, path, L, pick, LANGS, LANG_SHORT, LANG_NAME, OG_LOCALE, localize } from '#lib/i18n/index.svelte.js';
	onMount(trackContactLinks);
	onMount(countVisit);

	let { data, children } = $props();
	let y = $state(0);
	let langsOpen = $state(false);
	const home = $derived(path() === '/');
	// the home page has no 3D: the stage starts with the first page that needs it and then stays (paused under the home page)
	let staged = $state(false);
	$effect(() => {
		if (!home) staged = true;
	});
	// <html lang> is set on the server for the first page; keep it right after client-side language switches
	$effect(() => {
		document.documentElement.lang = lang();
	});
	// printable cards (/objects/<slug>/kartochka): page only, no 3D stage / header / banner
	const bare = $derived(page.url.pathname.endsWith('/kartochka'));
	const T = $derived(
		pick({
			ru: { objects: 'Объекты', services: 'Услуги', buy: 'Как купить', journal: 'Журнал', contact: 'Связаться', skip: 'К содержанию', home: 'Sea Estate, на главную', main: 'Основное', langs: 'Язык сайта' },
			en: { objects: 'Properties', services: 'Services', buy: 'How to buy', journal: 'Journal', contact: 'Contact', skip: 'Skip to content', home: 'Sea Estate, home', main: 'Main', langs: 'Site language' },
			bg: { objects: 'Имоти', services: 'Услуги', buy: 'Как да купите', journal: 'Журнал', contact: 'Контакти', skip: 'Към съдържанието', home: 'Sea Estate, начало', main: 'Основно', langs: 'Език на сайта' }
		})
	);
	// the journal is Russian-only for now
	const nav = $derived([
		{ href: '/#obekty', label: T.objects },
		{ href: '/#uslugi', label: T.services },
		{ href: '/kak-kupit', label: T.buy },
		...(data.journal && lang() === 'ru' ? [{ href: '/zhurnal', label: T.journal, extra: true }] : []),
		{ href: '/kontakty', label: T.contact }
	]);
	const isActive = (href) => (href === '/#obekty' ? path().startsWith('/objects') : href.startsWith('/#') ? false : path().startsWith(href));
	// pages that exist in every language (the journal and printable cards are Russian-only)
	const multilingual = $derived(!path().startsWith('/zhurnal') && !bare);
	const abs = (p) => `https://sea-estate.com${p === '/' ? '' : p}`;
</script>

<svelte:head>
	<link rel="canonical" href={abs(page.url.pathname)} />
	{#if multilingual}
		{#each LANGS as l}<link rel="alternate" hreflang={l} href={abs(localize(path(), l))} />{/each}
		<link rel="alternate" hreflang="x-default" href={abs(path())} />
	{/if}
	<meta property="og:site_name" content="Sea Estate" />
	<meta property="og:locale" content={OG_LOCALE[lang()]} />
	<meta property="og:url" content="https://sea-estate.com{page.url.pathname === '/' ? '' : page.url.pathname}" />
	<meta name="twitter:card" content="summary_large_image" />
	{#if !path().startsWith('/objects/')}
		<meta property="og:type" content="website" />
		<meta property="og:image" content="https://sea-estate.com/og/home.jpg" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta name="twitter:image" content="https://sea-estate.com/og/home.jpg" />
	{/if}
</svelte:head>

<a class="skip-link" href="#main">{T.skip}</a>

<svelte:window bind:scrollY={y} />

{#if bare}
	<main id="main">{@render children()}</main>
{:else}
{#if staged || !home}<Stage properties={data.properties ?? []} />{/if}

<header class:solid={(y > 40 && path() !== '/poberezhe') || path() === '/kontakty' || stage.sheet} class:cine={stage.cine && !home}>
	<a class="mark" href={L('/')} aria-label={T.home}><Logo /></a>
	<nav aria-label={T.main}>
		<ul>
			{#each nav as item}
				<li class:extra={item.extra}>
					<a href={L(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>
						<span>{item.label}</span><span aria-hidden="true">{item.label}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	{#if multilingual}
		<nav class="langs" class:open={langsOpen} aria-label={T.langs}>
			{#each LANGS as l}
				<a
					href={localize(path(), l)}
					hreflang={l}
					lang={l}
					title={LANG_NAME[l]}
					aria-current={l === lang() ? 'true' : undefined}
					onclick={(e) => {
						// phones: the current language is a toggle that opens the other two
						if (l === lang() && matchMedia('(max-width: 760px)').matches) {
							e.preventDefault();
							langsOpen = !langsOpen;
						} else langsOpen = false;
					}}>{LANG_SHORT[l]}</a
				>
			{/each}
		</nav>
	{/if}
</header>

<main id="main">
	{@render children()}
</main>

{#if !home && path() !== '/poberezhe'}
	<div class="sitefoot"><SiteFooter /></div>
{/if}

<CookieBanner />
{/if}

<style>
	.skip-link {
		position: fixed;
		left: 12px;
		top: -60px;
		z-index: 60;
		background: var(--ink);
		color: var(--ground);
		padding: 8px 12px;
	}
	.skip-link:focus {
		top: 12px;
	}
	header {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 20;
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		padding: 22px var(--gutter);
		pointer-events: none;
		transition:
			background-color 0.4s var(--ease),
			opacity 0.9s var(--ease);
	}
	header.solid {
		background: var(--bar, rgba(6, 19, 26, 0.82));
		backdrop-filter: blur(10px);
		border-bottom: 1px solid var(--line);
		padding-block: 16px;
	}
	header > * {
		pointer-events: auto;
	}
	.mark {
		text-decoration: none;
		display: flex;
		margin-top: -5px;
	}
	ul {
		list-style: none;
		display: flex;
		gap: 26px;
		font-size: 14px;
	}
	nav a {
		text-decoration: none;
		position: relative;
		display: inline-block;
		overflow: hidden;
		vertical-align: top;
	}
	nav a span {
		display: block;
		transition: translate 0.45s var(--ease);
	}
	nav a span + span {
		position: absolute;
		inset: 0;
		translate: 0 100%;
		color: var(--accent);
	}
	nav a:hover span:first-child {
		translate: 0 -100%;
	}
	nav a:hover span + span {
		translate: 0 0;
	}
	nav a[aria-current='page']::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 1px;
		background: var(--accent);
	}
	header > nav:first-of-type {
		margin-left: auto;
	}
	nav a,
	.mark {
		white-space: nowrap;
	}
	.langs {
		display: flex;
		gap: 2px;
		margin-left: 22px;
		margin-top: -3px;
	}
	.langs a {
		font-size: 11.5px;
		letter-spacing: 0.06em;
		padding: 4px 5px;
		color: var(--muted);
		overflow: visible;
	}
	.langs a:hover {
		color: var(--accent);
	}
	.langs a[aria-current] {
		color: var(--ink);
		box-shadow: inset 0 -1px 0 var(--accent);
	}
	main {
		position: relative;
		z-index: 5;
	}
	.sitefoot {
		position: relative;
		z-index: 5;
		padding: 0 var(--gutter);
	}
	/* object pages keep a sticky CTA bottom-right: leave room under the footer */
	:global(body:has(.sticky)) .sitefoot {
		padding-bottom: 84px;
	}
	@media (max-width: 760px) {
		ul {
			gap: 16px;
			font-size: 13px;
		}
		nav li:first-child,
		nav li:nth-child(2) {
			display: none;
		}
		.langs {
			margin-left: 10px;
			flex-direction: column;
			position: relative;
		}
		.langs a {
			order: 1;
		}
		.langs a[aria-current] {
			order: 0;
		}
		.langs a[aria-current]::after {
			content: ' ▾';
			font-size: 9px;
		}
		.langs:not(.open) a:not([aria-current]) {
			display: none;
		}
		.langs.open {
			background: var(--bar, rgba(6, 19, 26, 0.9));
			outline: 1px solid var(--line);
		}
	}
	/* the journal moves to the footer: four links do not fit next to the logo */
	@media (max-width: 480px) {
		nav li.extra {
			display: none;
		}
	}
	/* narrow phones (≤380px): the wordmark touched «Как купить» */
	@media (max-width: 380px) {
		ul {
			gap: 12px;
			font-size: 12.5px;
		}
		header {
			gap: 10px;
		}
	}
	header.cine {
		opacity: 0;
		pointer-events: none;
	}
</style>
