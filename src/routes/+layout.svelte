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
	onMount(trackContactLinks);

	let { data, children } = $props();
	let y = $state(0);
	// printable cards (/objects/<slug>/kartochka): page only, no 3D stage / header / banner
	const bare = $derived(page.url.pathname.endsWith('/kartochka'));
	const nav = $derived([
		{ href: '/', label: 'Объекты' },
		{ href: '/#uslugi', label: 'Услуги' },
		{ href: '/kak-kupit', label: 'Как купить' },
		...(data.journal ? [{ href: '/zhurnal', label: 'Журнал' }] : []),
		{ href: '/kontakty', label: 'Связаться' }
	]);
	const isActive = (href) => (href.startsWith('/#') ? false : href === '/' ? page.url.pathname === '/' || page.url.pathname.startsWith('/objects') : page.url.pathname.startsWith(href));
</script>

<svelte:head>
	<link rel="canonical" href="https://sea-estate.com{page.url.pathname === '/' ? '' : page.url.pathname}" />
	<meta property="og:site_name" content="Sea Estate" />
	<meta property="og:locale" content="ru_RU" />
	<meta property="og:url" content="https://sea-estate.com{page.url.pathname === '/' ? '' : page.url.pathname}" />
	<meta name="twitter:card" content="summary_large_image" />
	{#if !page.url.pathname.startsWith('/objects/')}
		<meta property="og:type" content="website" />
		<meta property="og:image" content="https://sea-estate.com/og/home.jpg" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta name="twitter:image" content="https://sea-estate.com/og/home.jpg" />
	{/if}
</svelte:head>

<a class="skip-link" href="#main">К содержанию</a>

<svelte:window bind:scrollY={y} />

{#if bare}
	<main id="main">{@render children()}</main>
{:else}
<Stage properties={data.properties ?? []} />

<header class:solid={(y > 40 && page.url.pathname !== '/') || stage.sheet} class:cine={stage.cine}>
	<a class="mark" href="/" aria-label="Sea Estate, на главную"><Logo /></a>
	<nav aria-label="Основное">
		<ul>
			{#each nav as item}
				<li>
					<a href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}>
						<span>{item.label}</span><span aria-hidden="true">{item.label}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</header>

<main id="main">
	{@render children()}
</main>

{#if page.url.pathname !== '/'}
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
		background: rgba(6, 19, 26, 0.82);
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
