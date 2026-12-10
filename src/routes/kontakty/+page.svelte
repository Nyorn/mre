<script>
	import Viz from '#lib/Viz.svelte';
	import { stage } from '#lib/stage/state.svelte.js';
	import LeadForm from '#lib/LeadForm.svelte';
	import { CONTACTS } from '#lib/contacts.js';
	$effect(() => {
		stage.dim = 0.7;
	});
</script>

<svelte:head>
	<title>Связаться · Sea Estate</title>
	<meta property="og:title" content="Связаться с Sea Estate" />
	<meta property="og:description" content="Вопрос по объекту или по покупке в Болгарии? Ответим в течение рабочего дня." />
	<meta name="description" content="Вопрос по объекту или по покупке недвижимости в Болгарии? Оставьте контакт, ответим в течение рабочего дня." />
</svelte:head>

<article class="page">
	<p class="kicker">Связаться</p>
	<h1>Напишите, что ищете</h1>
	<p class="lead">Ответим в течение рабочего дня по телефону, в WhatsApp или Telegram.</p>
	<div class="form"><LeadForm subject="Страница контактов" /></div>
	<ul class="contacts">
		{#each CONTACTS.phones as c}<li><span>{c.label}</span><a href="tel:{c.tel}">{c.text}</a></li>{/each}
		<li><span>Почта</span><a href="mailto:{CONTACTS.email}">{CONTACTS.email}</a></li>
	</ul>
</article>
<Viz name="terrace-evening" cls="side" alt="Терраса с видом на море вечером" w={1817} h={2272} caption="визуализация" />

<style>
	.page {
		max-width: 820px;
		padding: 140px var(--gutter) 120px;
		display: grid;
		gap: 24px;
	}
	.kicker {
		color: var(--accent);
		font-size: 14px;
	}
	h1 {
		font-size: clamp(40px, 6vw, 84px);
		font-weight: 500;
		line-height: 0.95;
		letter-spacing: -0.045em;
	}
	.lead {
		font-size: 19px;
		line-height: 1.5;
		color: var(--muted);
		max-width: 560px;
	}
	.form {
		margin-top: 24px;
	}
	.contacts {
		list-style: none;
		border-top: 1px solid var(--line);
		margin-top: 16px;
	}
	.contacts li {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 0;
		border-bottom: 1px solid var(--line);
		font-size: 17px;
	}
	.contacts span {
		color: var(--muted);
		font-size: 14px;
	}
	.contacts a {
		text-decoration: none;
	}
	.contacts a:hover {
		color: var(--accent);
	}
	/* wide screens: the photo stands to the right of the form, fading into the page */
	:global(figure.viz.side) {
		display: none;
	}
	@media (min-width: 1200px) {
		:global(figure.viz.side) {
			display: block;
			position: fixed;
			top: 0;
			right: 0;
			bottom: 0;
			width: min(40vw, 720px);
			z-index: 0;
			mask-image: linear-gradient(to right, transparent, #000 30%);
		}
	}
</style>
