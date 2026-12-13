<script>
	import { stage } from '#lib/stage/state.svelte.js';
	import { reopenConsent, consent } from '#lib/consent.svelte.js';
	import { CONTACTS } from '#lib/contacts.js';
	let { data } = $props();
	$effect(() => {
		stage.dim = 0.86;
	});
	const choice = $derived(consent.value === 'all' ? 'статистика включена' : consent.value === 'necessary' ? 'только необходимые' : 'выбор не сделан');
</script>

<svelte:head>
	<title>Политика конфиденциальности и cookies · Sea Estate</title>
	<meta name="description" content="Какие данные собирает сайт Sea Estate, зачем, кому передаёт и как их удалить. Cookies и статистика — только с согласия." />
	<meta name="robots" content="noindex" />
</svelte:head>

<article class="page">
	<p class="kicker">Документы</p>
	<h1>Политика конфиденциальности</h1>
	{#if data.preview}<p class="draft">Черновик: перед запуском проверяет юрист. Реквизиты компании — ⟦от владельца⟧.</p>{/if}

	<section>
		<h2>Кто обрабатывает данные</h2>
		<p>
			Sea Estate{#if data.preview} — ⟦юридическое лицо, ЕИК, адрес⟧{/if}. По вопросам о данных пишите на
			<a href="mailto:{CONTACTS.email}">{CONTACTS.email}</a>{#if !data.preview} или звоните {CONTACTS.phones[0].text}{/if}.
		</p>
	</section>

	<section>
		<h2>Что мы собираем</h2>
		<ul>
			<li><b>Заявка с сайта:</b> имя, телефон или ник в мессенджере, ваш вопрос, выбранные варианты (цель, бюджет, формат показа) и страница, с которой отправлена заявка.</li>
			<li><b>Переписка в WhatsApp и Telegram</b>, если вы пишете нам туда сами. Эти сервисы обрабатывают данные по своим правилам.</li>
			<li><b>Статистика посещений</b> — только если вы нажали «Принять всё» (см. ниже).</li>
		</ul>
	</section>

	<section>
		<h2>Зачем и на каком основании</h2>
		<p>
			Чтобы ответить на запрос, подобрать объекты и подготовить сделку — это шаги по вашей просьбе до заключения договора
			(ст. 6(1)(b) GDPR). Статистика — на основании вашего согласия (ст. 6(1)(a)), его можно отозвать в любой момент.
		</p>
	</section>

	<section>
		<h2>Кому передаём</h2>
		<ul>
			<li>Netlify, Inc. — хостинг сайта и приём форм (США, стандартные договорные условия ЕС).</li>
			<li>Telegram — уведомление о новой заявке приходит нашим сотрудникам в Telegram.</li>
			<li>Google (Tag Manager, Analytics) и Matomo Cloud — статистика, только с согласия.</li>
			<li>Нотариус, банк, переводчик — только когда вы решили покупать, и только нужное для сделки.</li>
		</ul>
		<p>Данные не продаём и не передаём для чужой рекламы.</p>
	</section>

	<section>
		<h2>Сколько храним</h2>
		<p>Заявки и переписку — {data.preview ? '⟦2 года⟧' : 'не дольше 2 лет'} после последнего контакта, если не началась сделка. Документы по сделке — сколько требует закон Болгарии.</p>
	</section>

	<section>
		<h2>Ваши права</h2>
		<p>
			Узнать, какие данные у нас есть, исправить, удалить, ограничить обработку, возразить, получить копию. Напишите на
			<a href="mailto:{CONTACTS.email}">{CONTACTS.email}</a> — ответим в течение месяца. Жалобу можно подать в болгарскую
			Комиссию за защиту личных данных (КЗЛД, <a href="https://www.cpdp.bg" rel="noopener">cpdp.bg</a>) или в надзорный
			орган своей страны.
		</p>
	</section>

	<section id="cookies">
		<h2>Cookies и статистика</h2>
		<ul>
			<li><b>Необходимые</b> — запоминают ваш выбор по cookies (в хранилище браузера). Без них сайт не работает как надо.</li>
			<li><b>Статистика</b> — Google Tag Manager, Google Analytics, Matomo. Показывают, какие страницы читают и где неудобно. Загружаются только после «Принять всё».</li>
		</ul>
		<p class="now">Сейчас: <b>{choice}</b>.</p>
		<button class="cta" onclick={reopenConsent}>Изменить настройки cookies</button>
	</section>
</article>

<style>
	.page {
		max-width: 820px;
		padding: 140px var(--gutter) 120px;
		display: grid;
		gap: 30px;
	}
	.kicker {
		color: var(--accent);
		font-size: 14px;
	}
	h1 {
		font-size: clamp(36px, 5vw, 64px);
		font-weight: 500;
		line-height: 1;
		letter-spacing: -0.04em;
	}
	.draft {
		justify-self: start;
		font-size: 13px;
		color: var(--muted);
		border: 1px dashed rgba(236, 239, 232, 0.3);
		padding: 6px 10px;
	}
	section {
		display: grid;
		gap: 12px;
		scroll-margin-top: 90px;
	}
	h2 {
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.015em;
	}
	p,
	li {
		font-size: 16px;
		line-height: 1.6;
		color: rgba(236, 239, 232, 0.82);
	}
	ul {
		padding-left: 18px;
		display: grid;
		gap: 8px;
	}
	b {
		font-weight: 500;
		color: var(--ink);
	}
	a {
		text-underline-offset: 3px;
	}
	.cta {
		justify-self: start;
	}
</style>
