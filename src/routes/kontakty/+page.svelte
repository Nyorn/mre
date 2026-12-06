<script>
	import { stage } from '#lib/stage/state.svelte.js';
	import LeadForm from '#lib/LeadForm.svelte';
	$effect(() => {
		stage.dim = 0.7;
	});
</script>

<svelte:head>
	<title>Связаться · Sea Estate</title>
	<meta property="og:title" content="Связаться с Sea Estate" />
	<meta property="og:description" content="Вопрос по объекту или по покупке в Болгарии — ответим в течение рабочего дня." />
	<meta name="description" content="Вопрос по объекту или по покупке в Болгарии — оставьте контакт, ответим в течение рабочего дня." />
</svelte:head>

<article class="page">
	<p class="kicker">Связаться</p>
	<h1>Напишите, что ищете</h1>
	<p class="lead">Город, бюджет, для жизни или для аренды. Ответим в течение рабочего дня — по телефону, в WhatsApp или Telegram.</p>
	<div class="form"><LeadForm subject="Страница контактов" /></div>
	<ul class="contacts">
		<li><span>Болгария</span><a href="tel:+359895340006">+359 895 340 006</a></li>
		<li><span>Болгария</span><a href="tel:+359877580966">+359 877 580 966</a></li>
		<li><span>Украина</span><a href="tel:+380930535525">+38 093 053 55 25</a></li>
		<li><span>Почта</span><a href="mailto:sales@sea-estate.com">sales@sea-estate.com</a></li>
	</ul>
</article>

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
</style>
