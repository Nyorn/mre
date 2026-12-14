<script>
	import ParallaxStory from '#lib/ParallaxStory.svelte';
	import { onMount } from 'svelte';
	import { holdStage, stage } from '#lib/stage/state.svelte.js';
	import { L, pick } from '#lib/i18n/index.svelte.js';
	onMount(() => {
		stage.dim = 0.78;
		return holdStage();
	});
	const DICT = {
		ru: {
			title: 'Как купить недвижимость в Болгарии: шаги и расходы · Sea Estate',
			ogTitle: 'Как купить недвижимость в Болгарии: шаги и расходы',
			ogDesc: 'ЛНЧ, нотариальный акт, налоги и расходы сверх цены по шагам.',
			desc: 'Как иностранцу купить недвижимость в Болгарии: ЛНЧ, нотариальный акт, налоги и расходы сверх цены по шагам.',
			kicker: 'Как купить',
			h1: 'Пять шагов до ключей',
			note: 'Черновик: цифры и порядок проверяются болгарским юристом перед публикацией.',
			steps: [
				['Выбор и бронь', 'Смотрим объект вживую или по видео, проверяем документы собственника. Бронь фиксируется договором и небольшим задатком.'],
				['ЛНЧ и счёт', 'Иностранцу нужен личный номер (ЛНЧ) и банковский счёт в Болгарии. Зарегистрироваться в BULSTAT нужно в течение 7 дней после сделки.'],
				['Предварительный договор', 'Цена, сроки и порядок оплаты. Для новостроек проверяем стадию: разрешение на строительство и документ о вводе в эксплуатацию.'],
				['Нотариальный акт', 'Сделка у нотариуса. В тот же день нотариус подаёт акт в Имущественный регистр.'],
				['После сделки', 'Местный налог, коммунальные договоры, а при желании управление и сдача в аренду.']
			],
			costsTitle: 'Расходы сверх цены',
			costs: [
				['Местный налог на покупку', 'от 0,1 до 3 %, ставку задаёт община; на побережье (Несебр, Поморие, Созопол, Бургас, Варна) обычно 3 %'],
				['Нотариус', 'по государственному тарифу: для квартиры за 100 000 € около 470 € плюс 20 % НДС'],
				['Регистрация', '0,1 %'],
				['Перевод и юрист', 'по договорённости']
			],
			cta: 'Задать вопрос'
		},
		en: {
			title: 'How to buy property in Bulgaria: steps and costs · Sea Estate',
			ogTitle: 'How to buy property in Bulgaria: steps and costs',
			ogDesc: 'LNCh, notary deed, taxes and costs on top of the price, step by step.',
			desc: 'How a foreigner buys property in Bulgaria: LNCh, notary deed, taxes and costs on top of the price, step by step.',
			kicker: 'How to buy',
			h1: 'Five steps to the keys',
			note: 'Draft: a Bulgarian lawyer will check the figures and the order of steps before publication.',
			steps: [
				['Choosing and reserving', 'We view the property in person or by video and check the owner’s documents. The reservation is fixed by a contract and a small deposit.'],
				['LNCh and bank account', 'A foreigner needs a personal number (LNCh) and a bank account in Bulgaria. You must register with BULSTAT within 7 days of the purchase.'],
				['Preliminary contract', 'Price, deadlines and payment schedule. For new builds we check the stage: the building permit and the occupancy permit (Act 16).'],
				['Notary deed', 'The deal is signed at the notary. The same day the notary files the deed with the Property Register.'],
				['After the purchase', 'Local tax, utility contracts and, if you wish, property management and letting.']
			],
			costsTitle: 'Costs on top of the price',
			costs: [
				['Local property transfer tax', '0.1 to 3%, the rate is set by the municipality; on the coast (Nesebar, Pomorie, Sozopol, Burgas, Varna) usually 3%'],
				['Notary', 'state tariff: for a 100 000 € apartment about 470 € plus 20% VAT'],
				['Registration', '0.1%'],
				['Translation and lawyer', 'by agreement']
			],
			cta: 'Ask a question'
		},
		bg: {
			title: 'Как да купите имот в България: стъпки и разходи · Sea Estate',
			ogTitle: 'Как да купите имот в България: стъпки и разходи',
			ogDesc: 'ЛНЧ, нотариален акт, данъци и разходи над цената стъпка по стъпка.',
			desc: 'Как чужденец купува имот в България: ЛНЧ, нотариален акт, данъци и разходи над цената стъпка по стъпка.',
			kicker: 'Как да купите',
			h1: 'Пет стъпки до ключовете',
			note: 'Чернова: цифрите и редът на стъпките се проверяват от български юрист преди публикуване.',
			steps: [
				['Избор и резервация', 'Оглеждаме имота на място или по видео и проверяваме документите на собственика. Резервацията се закрепва с договор и малко капаро.'],
				['ЛНЧ и сметка', 'Чужденецът се нуждае от личен номер (ЛНЧ) и банкова сметка в България. Регистрацията в БУЛСТАТ трябва да стане до 7 дни след сделката.'],
				['Предварителен договор', 'Цена, срокове и начин на плащане. При ново строителство проверяваме етапа: разрешението за строеж и Акт 16 (удостоверение за въвеждане в експлоатация).'],
				['Нотариален акт', 'Сделката се сключва при нотариус. В същия ден нотариусът подава акта в Имотния регистър.'],
				['След сделката', 'Местен данък, договори за комунални услуги, а по желание управление и отдаване под наем.']
			],
			costsTitle: 'Разходи над цената',
			costs: [
				['Местен данък при придобиване', 'от 0,1 до 3 %, ставката се определя от общината; по крайбрежието (Несебър, Поморие, Созопол, Бургас, Варна) обикновено 3 %'],
				['Нотариус', 'по държавната тарифа: за апартамент за 100 000 € около 470 € плюс 20 % ДДС'],
				['Вписване', '0,1 %'],
				['Превод и юрист', 'по договаряне']
			],
			cta: 'Задайте въпрос'
		}
	};
	const T = $derived(pick(DICT));
</script>

<svelte:head>
	<title>{T.title}</title>
	<meta property="og:title" content={T.ogTitle} />
	<meta property="og:description" content={T.ogDesc} />
	<meta name="description" content={T.desc} />
</svelte:head>

<ParallaxStory steps={T.steps} kicker={T.kicker} title={T.h1} note={T.note} />

<article class="page">
	<h2 class="sub">{T.costsTitle}</h2>
	<dl class="costs">
		{#each T.costs as [k, v]}
			<div><dt>{k}</dt><dd>{v}</dd></div>
		{/each}
	</dl>

	<a class="cta" href={L('/kontakty')}><span>{T.cta}</span><span class="arr">→</span></a>
</article>

<style>
	.page {
		position: relative;
		z-index: 2;
		background: var(--ground);
		max-width: none;
		padding: 80px max(var(--gutter), calc((100vw - 980px) / 2)) 120px;
		display: grid;
		gap: 28px;
		justify-items: start;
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
	.draft {
		font-size: 13px;
		color: var(--muted);
		border: 1px solid var(--line);
		padding: 6px 10px;
	}
	.steps {
		list-style: none;
		width: 100%;
		border-top: 1px solid var(--line);
	}
	.steps li {
		display: grid;
		grid-template-columns: 64px minmax(160px, 280px) 1fr;
		gap: 8px 24px;
		padding: 22px 0;
		border-bottom: 1px solid var(--line);
		align-items: baseline;
	}
	.n {
		font-variant-numeric: tabular-nums;
		color: var(--accent);
		font-size: 14px;
	}
	.steps h2 {
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.01em;
	}
	.steps p {
		color: var(--muted);
		line-height: 1.55;
	}
	.sub {
		margin-top: 40px;
		font-size: 14px;
		font-weight: 400;
		color: var(--muted);
	}
	.costs {
		width: 100%;
		border-top: 1px solid var(--line);
	}
	.costs div {
		display: flex;
		justify-content: space-between;
		gap: 24px;
		padding: 14px 0;
		border-bottom: 1px solid var(--line);
	}
	.costs dd {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	@media (max-width: 700px) {
		.steps li {
			grid-template-columns: 40px 1fr;
		}
		.steps p {
			grid-column: 2;
		}
	}
	.page :global(.hero) {
		width: 100%;
		aspect-ratio: 21 / 9;
		border-radius: 6px;
	}
</style>
