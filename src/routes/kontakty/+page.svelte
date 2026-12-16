<script>
	import Viz from '#lib/Viz.svelte';
	import { stage } from '#lib/stage/state.svelte.js';
	import LeadForm from '#lib/LeadForm.svelte';
	import { CONTACTS, phoneLabel } from '#lib/contacts.js';
	import { lang, pick } from '#lib/i18n/index.svelte.js';
	const DICT = {
		ru: {
			title: 'Связаться · Sea Estate',
			ogTitle: 'Связаться с Sea Estate',
			ogDesc: 'Вопрос по объекту или по покупке в Болгарии? Ответим в течение рабочего дня.',
			desc: 'Вопрос по объекту или по покупке недвижимости в Болгарии? Оставьте контакт, ответим в течение рабочего дня.',
			kicker: 'Связаться',
			h1: 'Напишите, что ищете',
			lead: 'Ответим в течение рабочего дня по телефону, в WhatsApp или Telegram.',
			mail: 'Почта',
			alt: 'Терраса с видом на море вечером',
			viz: 'визуализация'
		},
		en: {
			title: 'Contact · Sea Estate',
			ogTitle: 'Contact Sea Estate',
			ogDesc: 'A question about a property or about buying in Bulgaria? We will reply within a working day.',
			desc: 'A question about a property or about buying property in Bulgaria? Leave your contact details and we will reply within a working day.',
			kicker: 'Contact',
			h1: 'Tell us what you are looking for',
			lead: 'We will reply within a working day by phone, on WhatsApp or on Telegram.',
			mail: 'Email',
			alt: 'Terrace with a sea view in the evening',
			viz: 'visualisation'
		},
		bg: {
			title: 'Контакти · Sea Estate',
			ogTitle: 'Свържете се със Sea Estate',
			ogDesc: 'Имате въпрос за имот или за покупка в България? Ще отговорим в рамките на един работен ден.',
			desc: 'Имате въпрос за имот или за покупка на недвижим имот в България? Оставете контакт и ще отговорим в рамките на един работен ден.',
			kicker: 'Контакти',
			h1: 'Пишете ни какво търсите',
			lead: 'Ще отговорим в рамките на един работен ден по телефона, в WhatsApp или Telegram.',
			mail: 'Имейл',
			alt: 'Тераса с изглед към морето вечер',
			viz: 'визуализация'
		}
	};
	const T = $derived(pick(DICT));
	$effect(() => {
		stage.dim = 0.7;
	});
</script>

<svelte:head>
	<title>{T.title}</title>
	<meta property="og:title" content={T.ogTitle} />
	<meta property="og:description" content={T.ogDesc} />
	<meta name="description" content={T.desc} />
</svelte:head>

<article class="page">
	<p class="kicker">{T.kicker}</p>
	<h1>{T.h1}</h1>
	<p class="lead">{T.lead}</p>
	<div class="form"><LeadForm subject="Страница контактов" /></div>
	<ul class="contacts">
		{#each CONTACTS.phones as c}<li><span>{phoneLabel(c, lang())}</span><a href="tel:{c.tel}">{c.text}</a></li>{/each}
		{#if CONTACTS.email}<li><span>{T.mail}</span><a href="mailto:{CONTACTS.email}">{CONTACTS.email}</a></li>{/if}
	</ul>
</article>
<Viz name="terrace-evening" cls="side" alt={T.alt} w={1817} h={2272} caption={T.viz} />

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
