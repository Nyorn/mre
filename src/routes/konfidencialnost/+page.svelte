<script>
	import { stage } from '#lib/stage/state.svelte.js';
	import { reopenConsent, consent } from '#lib/consent.svelte.js';
	import { CONTACTS, waLink } from '#lib/contacts.js';
	import { pick } from '#lib/i18n/index.svelte.js';
	let { data } = $props();
	// while the mailbox is off (CONTACTS.email = null) data requests go to WhatsApp: «email» → «message us on»
	const viaWa = (s) => s.replace(/\bemail$/, 'message us on').replace(/\bEmail$/, 'Message us on');
	$effect(() => {
		stage.dim = 0.86;
	});
	// legal draft: ⟦…⟧ are placeholders for the owner / lawyer, keep them as they are in every language
	const DICT = {
		ru: {
			title: 'Политика конфиденциальности и cookies · Sea Estate',
			desc: 'Какие данные собирает сайт Sea Estate, зачем, кому передаёт и как их удалить. Cookies и статистика: только с согласия.',
			kicker: 'Документы',
			h1: 'Политика конфиденциальности',
			draft: 'Черновик: перед запуском проверяет юрист. Реквизиты компании: ⟦от владельца⟧.',
			whoH: 'Кто обрабатывает данные',
			whoEntity: ', ⟦юридическое лицо, ЕИК, адрес⟧',
			whoWrite: 'По вопросам о данных пишите на',
			whoCall: 'или звоните',
			whatH: 'Что мы собираем',
			what: [
				['Заявка с сайта:', 'имя, телефон или ник в мессенджере, ваш вопрос, выбранные варианты (цель, бюджет, формат показа) и страница, с которой отправлена заявка.'],
				['Переписка в WhatsApp и Telegram,', 'если вы пишете нам туда сами. Эти сервисы обрабатывают данные по своим правилам.'],
				['Статистика посещений:', 'только если вы нажали «Принять всё» (см. ниже).'],
				['Анонимный счётчик сайта:', 'считаем только число визитов, источник перехода (например, сайт объявлений) и нажатия на кнопки связи. Без cookies, без IP-адреса и без данных о вас, поэтому согласие не нужно.']
			],
			whyH: 'Зачем и на каком основании',
			why: 'Чтобы ответить на запрос, подобрать объекты и подготовить сделку. Это шаги по вашей просьбе до заключения договора (ст. 6(1)(b) GDPR). Статистику собираем на основании вашего согласия (ст. 6(1)(a)), его можно отозвать в любой момент.',
			toH: 'Кому передаём',
			to: [
				'Netlify, Inc.: хостинг сайта и приём форм (США, стандартные договорные условия ЕС).',
				'Telegram: уведомление о новой заявке приходит нашим сотрудникам в Telegram.',
				'Google (Tag Manager, Analytics) и Matomo Cloud: статистика, только с согласия.',
				'Нотариус, банк, переводчик: только когда вы решили покупать, и только нужное для сделки.'
			],
			noSale: 'Данные не продаём и не передаём для чужой рекламы.',
			keepH: 'Сколько храним',
			keepA: 'Заявки и переписку храним',
			keepDraft: '⟦2 года⟧',
			keepLive: 'не дольше 2 лет',
			keepB: 'после последнего контакта, если не началась сделка. Документы по сделке храним столько, сколько требует закон Болгарии.',
			rightsH: 'Ваши права',
			rightsA: 'Узнать, какие данные у нас есть, исправить, удалить, ограничить обработку, возразить, получить копию. Напишите на',
			rightsB: ', ответим в течение месяца. Жалобу можно подать в болгарскую Комиссию по защите личных данных (КЗЛД,',
			rightsC: ') или в надзорный орган своей страны.',
			cookiesH: 'Cookies и статистика',
			cookies: [
				['Необходимые', 'запоминают ваш выбор по cookies (в хранилище браузера). Без них сайт не работает как надо.'],
				['Статистика:', 'Google Tag Manager, Google Analytics, Matomo. Показывают, какие страницы читают и где неудобно. Загружаются только после «Принять всё».']
			],
			now: 'Сейчас:',
			all: 'статистика включена',
			necessary: 'только необходимые',
			none: 'выбор не сделан',
			change: 'Изменить настройки cookies'
		},
		en: {
			title: 'Privacy and cookie policy · Sea Estate',
			desc: 'What data the Sea Estate website collects, why, who we share it with and how to have it deleted. Cookies and statistics only with your consent.',
			kicker: 'Documents',
			h1: 'Privacy policy',
			draft: 'Draft: a lawyer will review it before launch. Company details: ⟦from the owner⟧.',
			whoH: 'Who processes your data',
			whoEntity: ', ⟦legal entity, UIC (ЕИК), address⟧',
			whoWrite: 'For questions about your data, email',
			whoCall: 'or call',
			whatH: 'What we collect',
			what: [
				['Enquiries from the website:', 'your name, phone number or messenger username, your question, the options you chose (purpose, budget, viewing format) and the page the enquiry was sent from.'],
				['WhatsApp and Telegram messages,', 'if you write to us there yourself. These services process data under their own rules.'],
				['Visit statistics:', 'only if you clicked “Accept all” (see below).'],
				['Anonymous site counter:', 'we only count visits, the referring source (e.g. a listings site) and clicks on the contact buttons. No cookies, no IP address, nothing about you, so no consent is needed.']
			],
			whyH: 'Why and on what legal basis',
			why: 'To answer your enquiry, find suitable properties and prepare the purchase. These are steps taken at your request before entering into a contract (Art. 6(1)(b) GDPR). Statistics are based on your consent (Art. 6(1)(a)), which you can withdraw at any time.',
			toH: 'Who we share data with',
			to: [
				'Netlify, Inc.: website hosting and form handling (USA, EU Standard Contractual Clauses).',
				'Telegram: our staff receive a notification about each new enquiry in Telegram.',
				'Google (Tag Manager, Analytics) and Matomo Cloud: statistics, only with your consent.',
				'Notary, bank, translator: only once you have decided to buy, and only what the purchase requires.'
			],
			noSale: 'We do not sell your data or share it for other companies’ advertising.',
			keepH: 'How long we keep data',
			keepA: 'We keep enquiries and messages for',
			keepDraft: '⟦2 years⟧',
			keepLive: 'no longer than 2 years',
			keepB: 'after the last contact, unless a purchase has started. Documents relating to a purchase are kept for as long as Bulgarian law requires.',
			rightsH: 'Your rights',
			rightsA: 'You can find out what data we hold, have it corrected or deleted, restrict processing, object, and get a copy. Email',
			rightsB: 'and we will reply within one month. You can lodge a complaint with the Bulgarian Commission for Personal Data Protection (CPDP,',
			rightsC: ') or with the supervisory authority in your country.',
			cookiesH: 'Cookies and statistics',
			cookies: [
				['Necessary:', 'they remember your cookie choice (in browser storage). Without them the site does not work properly.'],
				['Statistics:', 'Google Tag Manager, Google Analytics, Matomo. They show which pages people read and where the site is hard to use. They load only after “Accept all”.']
			],
			now: 'Current setting:',
			all: 'statistics on',
			necessary: 'necessary only',
			none: 'no choice made',
			change: 'Change cookie settings'
		},
		bg: {
			title: 'Политика за поверителност и бисквитки · Sea Estate',
			desc: 'Какви данни събира сайтът на Sea Estate, защо, на кого ги предава и как да ги изтриете. Бисквитки и статистика само с вашето съгласие.',
			kicker: 'Документи',
			h1: 'Политика за поверителност',
			draft: 'Чернова: преди пускането се проверява от юрист. Данни на фирмата: ⟦от собственика⟧.',
			whoH: 'Кой обработва данните',
			whoEntity: ', ⟦юридическо лице, ЕИК, адрес⟧',
			whoWrite: 'За въпроси относно данните пишете на',
			whoCall: 'или се обадете на',
			whatH: 'Какво събираме',
			what: [
				['Запитване от сайта:', 'име, телефон или потребителско име в месинджър, вашият въпрос, избраните опции (цел, бюджет, начин на оглед) и страницата, от която е изпратено запитването.'],
				['Кореспонденция в WhatsApp и Telegram,', 'ако сами ни пишете там. Тези услуги обработват данните по свои правила.'],
				['Статистика на посещенията:', 'само ако сте натиснали „Приемам всички“ (вижте по-долу).'],
				['Анонимен брояч на сайта:', 'броим само посещенията, източника (напр. сайт за обяви) и натисканията на бутоните за контакт. Без бисквитки, без IP адрес и без данни за вас, затова не е нужно съгласие.']
			],
			whyH: 'Защо и на какво основание',
			why: 'За да отговорим на запитването, да подберем имоти и да подготвим сделката. Това са стъпки по ваше искане преди сключването на договор (чл. 6, пар. 1, буква „б“ от GDPR). Статистиката събираме въз основа на вашето съгласие (чл. 6, пар. 1, буква „а“), което можете да оттеглите по всяко време.',
			toH: 'На кого предаваме данни',
			to: [
				'Netlify, Inc.: хостинг на сайта и приемане на формите (САЩ, стандартни договорни клаузи на ЕС).',
				'Telegram: известието за ново запитване получават нашите служители в Telegram.',
				'Google (Tag Manager, Analytics) и Matomo Cloud: статистика, само със съгласие.',
				'Нотариус, банка, преводач: само когато сте решили да купувате, и само необходимото за сделката.'
			],
			noSale: 'Не продаваме данни и не ги предаваме за чужда реклама.',
			keepH: 'Колко време ги съхраняваме',
			keepA: 'Запитванията и кореспонденцията съхраняваме',
			keepDraft: '⟦2 години⟧',
			keepLive: 'не повече от 2 години',
			keepB: 'след последния контакт, ако не е започнала сделка. Документите по сделката съхраняваме толкова, колкото изисква българският закон.',
			rightsH: 'Вашите права',
			rightsA: 'Можете да научите какви данни имаме за вас, да ги коригирате или изтриете, да ограничите обработването, да възразите и да получите копие. Пишете на',
			rightsB: 'и ще отговорим в рамките на един месец. Можете да подадете жалба до Комисията за защита на личните данни (КЗЛД,',
			rightsC: ') или до надзорния орган във вашата държава.',
			cookiesH: 'Бисквитки и статистика',
			cookies: [
				['Необходими:', 'запомнят избора ви за бисквитките (в хранилището на браузъра). Без тях сайтът не работи както трябва.'],
				['Статистика:', 'Google Tag Manager, Google Analytics, Matomo. Показват кои страници се четат и къде сайтът е неудобен. Зареждат се само след „Приемам всички“.']
			],
			now: 'В момента:',
			all: 'статистиката е включена',
			necessary: 'само необходимите',
			none: 'не е направен избор',
			change: 'Промяна на настройките за бисквитки'
		}
	};
	const T = $derived(pick(DICT));
	const choice = $derived(consent.value === 'all' ? T.all : consent.value === 'necessary' ? T.necessary : T.none);
</script>

<svelte:head>
	<title>{T.title}</title>
	<meta name="description" content={T.desc} />
	<meta name="robots" content="noindex" />
</svelte:head>

<article class="page">
	<p class="kicker">{T.kicker}</p>
	<h1>{T.h1}</h1>
	{#if data.preview}<p class="draft">{T.draft}</p>{/if}

	<section>
		<h2>{T.whoH}</h2>
		<p>
			Sea Estate{#if data.preview}{T.whoEntity}{/if}. {CONTACTS.email ? T.whoWrite : viaWa(T.whoWrite)}
			<a href={CONTACTS.email ? `mailto:${CONTACTS.email}` : waLink()}>{CONTACTS.email ?? `WhatsApp ${CONTACTS.phones[0].text}`}</a>{#if !data.preview && CONTACTS.email}{' '}{T.whoCall} {CONTACTS.phones[0].text}{/if}.
		</p>
	</section>

	<section>
		<h2>{T.whatH}</h2>
		<ul>
			{#each T.what as [b, t]}<li><b>{b}</b> {t}</li>{/each}
		</ul>
	</section>

	<section>
		<h2>{T.whyH}</h2>
		<p>{T.why}</p>
	</section>

	<section>
		<h2>{T.toH}</h2>
		<ul>
			{#each T.to as t}<li>{t}</li>{/each}
		</ul>
		<p>{T.noSale}</p>
	</section>

	<section>
		<h2>{T.keepH}</h2>
		<p>{T.keepA} {data.preview ? T.keepDraft : T.keepLive} {T.keepB}</p>
	</section>

	<section>
		<h2>{T.rightsH}</h2>
		<p>
			{CONTACTS.email ? T.rightsA : viaWa(T.rightsA)}
			<a href={CONTACTS.email ? `mailto:${CONTACTS.email}` : waLink()}>{CONTACTS.email ?? `WhatsApp ${CONTACTS.phones[0].text}`}</a>{T.rightsB.startsWith(',') ? '' : ' '}{T.rightsB}
			<a href="https://www.cpdp.bg" rel="noopener">cpdp.bg</a>{T.rightsC}
		</p>
	</section>

	<section id="cookies">
		<h2>{T.cookiesH}</h2>
		<ul>
			{#each T.cookies as [b, t]}<li><b>{b}</b> {t}</li>{/each}
		</ul>
		<p class="now">{T.now} <b>{choice}</b>.</p>
		<button class="cta" onclick={reopenConsent}>{T.change}</button>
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
