<script>
	import { onMount } from 'svelte';
	import { holdStage } from '#lib/stage/state.svelte.js';
	import LeadForm from '#lib/LeadForm.svelte';
	import VideoCall from '#lib/VideoCall.svelte';
	import SiteFooter from '#lib/SiteFooter.svelte';
	import { CONTACTS, waLink, tgLink } from '#lib/contacts.js';
	import { buyCosts } from '#lib/data/costs.js';
	import { track } from '#lib/track.js';
	import { lang, L, pick, F, LOCALE } from '#lib/i18n/index.svelte.js';
	import { localProp } from '#lib/i18n/props.js';

	const ruPl = (n, one, few, many) => {
		const a = n % 10, b = n % 100;
		return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
	};
	const DICT = {
		ru: {
			metaTitle: 'Квартиры у моря в Болгарии · Sea Estate',
			ogDesc: 'Квартиры у Чёрного моря. У каждой указаны метры до воды, минуты до пляжа и расходы на покупку.',
			metaDesc: 'Квартиры у Чёрного моря в Болгарии. У каждой указаны метры до воды, минуты до пляжа и расходы на покупку. Проверяем документы, помогаем с ЛНЧ и сопровождаем сделку до получения ключей.',
			h1: (m) => `${m} метров до моря. Измерено по карте`,
			lead: 'Квартиры у Чёрного моря в Болгарии. У каждой указаны метры до воды, минуты до пляжа и расходы на покупку.',
			see: (n) => `Смотреть ${n} ${ruPl(n, 'квартиру', 'квартиры', 'квартир')}`,
			write: 'Написать нам',
			sceneAlt: '3D-модель берега в Обзоре: дорога от комплекса Sunrise до пляжа',
			flat: (name, area) => `${name}, квартира ${area} м²`,
			floor: (f) => `этаж ${f}`,
			beach: 'Пляж',
			walkMin: (n) => `${n} ${ruPl(n, 'минута', 'минуты', 'минут')} пешком`,
			nearH: 'Сколько идти до моря',
			nearP: '«Первой линией» в объявлениях называют и дом через три улицы. Поэтому сравниваем в метрах и минутах.',
			unitAria: 'Чем измерять',
			uM: 'Метры',
			uT: 'Минуты пешком',
			sea: 'Чёрное море',
			flats: (n) => `${n} ${ruPl(n, 'квартира', 'квартиры', 'квартир')}`,
			from: 'от',
			homesH: (n) => `Сейчас в продаже ${n} ${ruPl(n, 'квартира', 'квартиры', 'квартир')}`,
			onRequest: 'Цена по запросу',
			onRequestP: 'Уточним у владельца и ответим в мессенджере',
			withCosts: 'С налогом, нотариусом и регистрацией',
			toWater: 'До воды',
			straight: (d) => `${d} по прямой`,
			toBeach: 'До пляжа',
			viaComplex: (n) => `${n} мин через комплекс`,
			onFoot: (n) => `${n} мин пешком`,
			areaFloor: 'Площадь, этаж',
			fee: 'Содержание комплекса',
			perYear: (v) => `${v} в год`,
			commission: 'Наша комиссия',
			open: 'Открыть квартиру',
			cmpH: 'Сравните квартиры',
			cmpAria: 'Сравнение квартир',
			cmpOther: 'другая квартира',
			cmpAsk: 'уточняем',
			cPrice: 'Цена',
			cAll: 'С расходами на покупку',
			cM2: 'Цена за м²',
			cSea: 'До воды по прямой',
			cWalk: 'Пешком до пляжа',
			cArea: 'Площадь',
			cBeds: 'Спальни',
			cFloor: 'Этаж',
			cYear: 'Год постройки',
			cFee: 'Содержание в год',
			vidH: 'Покажем квартиру по видео',
			vidP: 'Пройдём по комнатам, выйдем на террасу и во двор. Попросите открыть шкафы, включить воду или показать дорогу к пляжу.',
			jouH: 'Прочитайте до покупки',
			jouAll: 'Все статьи',
			jouMin: (n) => `${n} мин`,
			yearH: 'Когда здесь можно купаться',
			monthLine: (m, air, sun) => `${m}: воздух днём ${air}°, солнце ${sun} ч в день`,
			barsAria: 'Температура моря по месяцам',
			barAria: (m, s) => `${m}, море ${s}°`,
			src: 'Средняя температура моря у Обзора по данным Open-Meteo',
			tourH: 'Пройдите от подъезда до воды',
			tourP: 'На странице каждой квартиры есть 3D-модель берега: реальные дорожки, дома и рельеф.',
			cap: ['Дорога до пляжа', '«Галерия» и центр Обзора', 'Рассвет в любой месяц'],
			open3d: 'Открыть 3D у Sunrise',
			coast3d: 'Всё побережье в 3D',
			dealH: 'Что делаете вы, а что мы',
			dealHead: ['Этап', 'Вы', 'Мы'],
			deal: [
				['Выбор', 'Смотрите вживую или по видеосвязи', 'Проверяем квартиру и считаем расходы'],
				['Проверка', 'Ничего', 'Запрашиваем акт собственника и справку об обременениях'],
				['Документы', 'Подписываете доверенность, если не едете', 'Оформляем ЛНЧ, счёт и переводы'],
				['Сделка', 'Подписываете у нотариуса сами или по доверенности', 'Следим за регистрацией в Имущественном регистре'],
				['После ключей', 'Приезжаете к морю', 'Переоформляем воду, свет и интернет']
			],
			dealLink: 'Покупка по шагам и расходы',
			faqH: 'Частые вопросы',
			faq: [
				['Может ли иностранец купить квартиру?', 'Да. Квартиры и дома иностранцы покупают без ограничений, на своё имя.'],
				['А дом с землёй?', 'Граждане ЕС покупают землю на своё имя. Для остальных землю под домом оформляем на болгарскую фирму (ЕООД), её регистрацию возьмём на себя.'],
				['Нужно ли приезжать на сделку?', 'Нет. Объект покажем по видео, а подписать можно по нотариальной доверенности.'],
				['Сколько стоит содержание?', 'Ежегодный налог на недвижимость и такса за мусор, а в комплексах ещё и взнос за обслуживание. По каждому объекту называем сумму заранее.'],
				['Можно ли сдавать квартиру?', 'Да. Подскажем, как оформить сдачу, и при желании возьмём управление на себя.']
			],
			askH: 'Напишите, что ищете',
			nowBg: 'В Болгарии сейчас',
			openNow: 'мы на связи',
			closed: 'ответим утром, с 9:00',
			face: '⟦Фото⟧',
			who: '⟦Имя и пара слов о том, кто ответит покупателю⟧',
			why: 'Зачем покупаете',
			whyO: ['Жить', 'Отдыхать', 'Сдавать'],
			whyM: ['для жизни', 'для отдыха', 'для сдачи'],
			budget: 'Бюджет',
			budO: ['до 80 000 €', '80–150 000 €', 'больше 150 000 €'],
			msg: (w, b) => `Здравствуйте! Ищу квартиру у моря ${w}, бюджет ${b}. Что можете предложить?`,
			wa: 'Отправить в WhatsApp',
			tg: 'Открыть Telegram',
			call: 'Оставить телефон, мы ответим сами',
			dockHomes: 'Квартиры',
			dockAsk: 'Написать'
		},
		en: {
			metaTitle: 'Apartments by the sea in Bulgaria · Sea Estate',
			ogDesc: 'Apartments on the Black Sea. Each one shows the metres to the water, the minutes to the beach and the cost of buying.',
			metaDesc: 'Apartments on the Black Sea coast of Bulgaria. Each one shows the metres to the water, the minutes to the beach and the cost of buying. We check the documents, help with your LNCh and see the purchase through until you get the keys.',
			h1: (m) => `${m} metres to the sea. Measured on the map`,
			lead: 'Apartments on the Black Sea in Bulgaria. Each one shows the metres to the water, the minutes to the beach and the cost of buying.',
			see: (n) => `See ${n} ${n === 1 ? 'apartment' : 'apartments'}`,
			write: 'Message us',
			sceneAlt: '3D model of the coast in Obzor: the way from the Sunrise complex to the beach',
			flat: (name, area) => `${name}, ${area} m² apartment`,
			floor: (f) => `floor ${f}`,
			beach: 'Beach',
			walkMin: (n) => `${n} ${n === 1 ? 'minute' : 'minutes'} on foot`,
			nearH: 'How far is the walk to the sea',
			nearP: 'Listings call a building “first line” even when it is three streets back. So we compare in metres and minutes.',
			unitAria: 'Unit of measurement',
			uM: 'Metres',
			uT: 'Minutes on foot',
			sea: 'Black Sea',
			flats: (n) => `${n} ${n === 1 ? 'apartment' : 'apartments'}`,
			from: 'from',
			homesH: (n) => `${n} ${n === 1 ? 'apartment' : 'apartments'} for sale now`,
			onRequest: 'Price on request',
			onRequestP: 'We’ll check with the owner and message you back',
			withCosts: 'With tax, notary and registration',
			toWater: 'To the water',
			straight: (d) => `${d} in a straight line`,
			toBeach: 'To the beach',
			viaComplex: (n) => `${n} min through the complex`,
			onFoot: (n) => `${n} min on foot`,
			areaFloor: 'Area, floor',
			fee: 'Maintenance fee',
			perYear: (v) => `${v} a year`,
			commission: 'Our commission',
			open: 'View the apartment',
			cmpH: 'Compare the apartments',
			cmpAria: 'Apartment comparison',
			cmpOther: 'another apartment',
			cmpAsk: 'to be confirmed',
			cPrice: 'Price',
			cAll: 'With buying costs',
			cM2: 'Price per m²',
			cSea: 'To the water, straight line',
			cWalk: 'Walk to the beach',
			cArea: 'Area',
			cBeds: 'Bedrooms',
			cFloor: 'Floor',
			cYear: 'Year built',
			cFee: 'Maintenance per year',
			vidH: 'See the apartment on video',
			vidP: 'We’ll walk through the rooms, out to the terrace and into the grounds. Ask us to open the wardrobes, run the water or show the way to the beach.',
			yearH: 'When you can swim here',
			monthLine: (m, air, sun) => `${m}: ${air}° by day, ${sun} h of sun`,
			barsAria: 'Sea temperature by month',
			barAria: (m, s) => `${m}, sea ${s}°`,
			src: 'Average sea temperature near Obzor, Open-Meteo data',
			tourH: 'Walk from the door to the water',
			tourP: 'Every apartment page has a 3D model of the coast with the real paths, buildings and terrain.',
			cap: ['The way to the beach', 'Galeria and the centre of Obzor', 'Sunrise in any month'],
			open3d: 'Open Sunrise in 3D',
			coast3d: 'The whole coast in 3D',
			dealH: 'What you do and what we do',
			dealHead: ['Stage', 'You', 'We'],
			deal: [
				['Choosing', 'View in person or on a video call', 'Check the apartment and work out the costs'],
				['Checks', 'Nothing', 'Request the owner’s deed and the certificate of encumbrances'],
				['Paperwork', 'Sign a power of attorney if you’re not travelling', 'Arrange your LNCh, bank account and translations'],
				['The purchase', 'Sign at the notary yourself or by power of attorney', 'Follow the registration in the Property Register'],
				['After the keys', 'Come to the sea', 'Transfer the water, electricity and internet contracts']
			],
			dealLink: 'Buying step by step and the costs',
			faqH: 'Frequently asked questions',
			faq: [
				['Can a foreigner buy an apartment?', 'Yes. Foreigners buy apartments and houses in their own name, with no restrictions.'],
				['What about a house with land?', 'EU citizens buy land in their own name. For everyone else, the land under the house is registered to a Bulgarian company (EOOD), and we take care of setting it up.'],
				['Do I need to come for the purchase?', 'No. We’ll show you the property on video, and you can sign with a notarised power of attorney.'],
				['How much does upkeep cost?', 'Annual property tax and the waste collection fee, plus a maintenance fee in complexes. We tell you the amount for each property in advance.'],
				['Can I let the apartment?', 'Yes. We’ll explain how to set up letting and, if you want, manage it for you.']
			],
			askH: 'Tell us what you’re looking for',
			nowBg: 'Time in Bulgaria:',
			openNow: 'we’re available',
			closed: 'we’ll reply in the morning, from 9:00',
			face: '⟦Photo⟧',
			who: '⟦Name and a few words about the person who replies⟧',
			why: 'Why are you buying',
			whyO: ['To live in', 'For holidays', 'To let'],
			whyM: ['to live in', 'for holidays', 'to let'],
			budget: 'Budget',
			budO: ['up to 80 000 €', '80–150 000 €', 'over 150 000 €'],
			msg: (w, b) => `Hello! I’m looking for an apartment by the sea ${w}, budget ${b}. What can you suggest?`,
			wa: 'Send on WhatsApp',
			tg: 'Open Telegram',
			call: 'Leave your number and we’ll contact you',
			dockHomes: 'Apartments',
			dockAsk: 'Message us'
		},
		bg: {
			metaTitle: 'Апартаменти край морето в България · Sea Estate',
			ogDesc: 'Апартаменти на Черно море. При всеки са посочени метрите до водата, минутите до плажа и разходите за покупката.',
			metaDesc: 'Апартаменти на Черноморието в България. При всеки са посочени метрите до водата, минутите до плажа и разходите за покупката. Проверяваме документите, помагаме с ЛНЧ и ви съпровождаме до получаването на ключовете.',
			h1: (m) => `${m} метра до морето. Измерено по картата`,
			lead: 'Апартаменти на Черно море в България. При всеки са посочени метрите до водата, минутите до плажа и разходите за покупката.',
			see: (n) => (n === 1 ? 'Вижте апартамента' : `Вижте ${n} апартамента`),
			write: 'Пишете ни',
			sceneAlt: '3D модел на брега в Обзор: пътят от комплекс Sunrise до плажа',
			flat: (name, area) => `${name}, апартамент ${area} м²`,
			floor: (f) => `етаж ${f}`,
			beach: 'Плаж',
			walkMin: (n) => `${n} ${n === 1 ? 'минута' : 'минути'} пеша`,
			nearH: 'Колко се върви до морето',
			nearP: 'В обявите наричат „първа линия“ и сграда през три улици. Затова сравняваме в метри и минути.',
			unitAria: 'Мерна единица',
			uM: 'Метри',
			uT: 'Минути пеша',
			sea: 'Черно море',
			flats: (n) => `${n} ${n === 1 ? 'апартамент' : 'апартамента'}`,
			from: 'от',
			homesH: (n) => `${n} ${n === 1 ? 'апартамент' : 'апартамента'} в продажба сега`,
			onRequest: 'Цена при запитване',
			onRequestP: 'Ще уточним със собственика и ще ви пишем',
			withCosts: 'С данък, нотариус и вписване',
			toWater: 'До водата',
			straight: (d) => `${d} по права линия`,
			toBeach: 'До плажа',
			viaComplex: (n) => `${n} мин през комплекса`,
			onFoot: (n) => `${n} мин пеша`,
			areaFloor: 'Площ, етаж',
			fee: 'Такса поддръжка',
			perYear: (v) => `${v} на година`,
			commission: 'Нашата комисиона',
			open: 'Вижте апартамента',
			cmpH: 'Сравнете апартаментите',
			cmpAria: 'Сравнение на апартаментите',
			cmpOther: 'друг апартамент',
			cmpAsk: 'уточняваме',
			cPrice: 'Цена',
			cAll: 'С разходите за покупката',
			cM2: 'Цена на м²',
			cSea: 'До водата по права линия',
			cWalk: 'Пеша до плажа',
			cArea: 'Площ',
			cBeds: 'Спални',
			cFloor: 'Етаж',
			cYear: 'Година на строеж',
			cFee: 'Поддръжка на година',
			vidH: 'Ще ви покажем апартамента по видео',
			vidP: 'Ще минем през стаите, ще излезем на терасата и в двора. Помолете ни да отворим гардеробите, да пуснем водата или да покажем пътя до плажа.',
			yearH: 'Кога тук може да се къпете',
			monthLine: (m, air, sun) => `${m}: въздух през деня ${air}°, слънце ${sun} ч на ден`,
			barsAria: 'Температура на морето по месеци',
			barAria: (m, s) => `${m}, море ${s}°`,
			src: 'Средна температура на морето край Обзор по данни на Open-Meteo',
			tourH: 'Минете от входа до водата',
			tourP: 'На страницата на всеки апартамент има 3D модел на брега с реалните пътеки, сгради и релеф.',
			cap: ['Пътят до плажа', '„Галерия“ и центърът на Обзор', 'Изгрев през всеки месец'],
			open3d: 'Отворете Sunrise в 3D',
			coast3d: 'Цялото крайбрежие в 3D',
			dealH: 'Какво правите вие и какво ние',
			dealHead: ['Етап', 'Вие', 'Ние'],
			deal: [
				['Избор', 'Разглеждате на място или по видеовръзка', 'Проверяваме апартамента и изчисляваме разходите'],
				['Проверка', 'Нищо', 'Изискваме нотариалния акт и удостоверение за тежести'],
				['Документи', 'Подписвате пълномощно, ако няма да идвате', 'Уреждаме ЛНЧ, банкова сметка и преводи'],
				['Сделка', 'Подписвате при нотариуса лично или с пълномощно', 'Следим вписването в Имотния регистър'],
				['След ключовете', 'Идвате на море', 'Прехвърляме договорите за вода, ток и интернет']
			],
			dealLink: 'Покупката стъпка по стъпка и разходите',
			faqH: 'Често задавани въпроси',
			faq: [
				['Може ли чужденец да купи апартамент?', 'Да. Чужденците купуват апартаменти и къщи на свое име без ограничения.'],
				['А къща със земя?', 'Гражданите на ЕС купуват земя на свое име. За останалите земята под къщата се оформя на българска фирма (ЕООД), а регистрацията ѝ поемаме ние.'],
				['Трябва ли да идвам за сделката?', 'Не. Ще ви покажем имота по видео, а можете да подпишете с нотариално заверено пълномощно.'],
				['Колко струва поддръжката?', 'Годишен данък върху недвижимия имот и такса битови отпадъци, а в комплексите и такса поддръжка. За всеки имот казваме сумата предварително.'],
				['Може ли апартаментът да се отдава под наем?', 'Да. Ще ви обясним как да оформите отдаването под наем и, ако желаете, ще поемем управлението.']
			],
			askH: 'Напишете какво търсите',
			nowBg: 'В България сега е',
			openNow: 'на линия сме',
			closed: 'ще отговорим сутринта, от 9:00',
			face: '⟦Снимка⟧',
			who: '⟦Име и няколко думи за човека, който ще отговори⟧',
			why: 'За какво купувате',
			whyO: ['За живеене', 'За почивка', 'За отдаване'],
			whyM: ['за живеене', 'за почивка', 'за отдаване под наем'],
			budget: 'Бюджет',
			budO: ['до 80 000 €', '80–150 000 €', 'над 150 000 €'],
			msg: (w, b) => `Здравейте! Търся апартамент край морето ${w}, бюджет ${b}. Какво можете да предложите?`,
			wa: 'Изпратете в WhatsApp',
			tg: 'Отворете Telegram',
			call: 'Оставете телефон и ние ще се свържем',
			dockHomes: 'Апартаменти',
			dockAsk: 'Пишете ни'
		}
	};
	// what the managers read in Telegram stays Russian (same values as in LeadForm)
	const PURPOSE = ['Для жизни', 'Для отдыха', 'Для сдачи'];
	const BUDGET = ['до 80 000 €', '80–150 000 €', 'больше 150 000 €'];

	let { data } = $props();
	const T = $derived(pick(DICT));
	const f = $derived(F());
	const raw = $derived(data.properties.filter((p) => !p.hidden && !p.demo).sort((a, b) => a.sea.meters - b.sea.meters));
	const list = $derived(raw.map((p) => localProp(p, lang())));
	const near = $derived(list[0]);
	const round10 = (m) => Math.round(m / 10) * 10;
	const total = (p) => f.eur(p.price + buyCosts(p.price, p.placeRu ?? p.place, { lang: lang() }).total);

	// the picture on the first screen shows this very complex
	const heroP = $derived(list.find((p) => p.slug === 'apartament-sunrise-obzor'));

	// ruler: one pin per building
	const spots = $derived.by(() => {
		const g = new Map();
		for (const p of list) {
			const k = `${p.lat},${p.lon}`;
			if (!g.has(k)) g.set(k, { k, items: [], m: round10(p.sea.meters), t: p.ctx?.beach?.min ?? 0 });
			g.get(k).items.push(p);
		}
		return [...g.values()];
	});
	let unit = $state('m');
	let spot = $state(0);
	const step = $derived(unit === 'm' ? 200 : 5);
	const max = $derived(Math.ceil((Math.max(...spots.map((s) => s[unit])) * 1.1) / step) * step);
	const ticks = $derived(Array.from({ length: max / step }, (_, i) => (i + 1) * step));
	const show = (v) => (unit === 'm' ? f.dist(v) : `${v} ${f.min}`);
	const lowest = (s) => Math.min(...s.items.filter((p) => p.price).map((p) => p.price));

	// comparison: short names, the area tells apart two apartments in one complex
	const short = (p) => {
		const n = p.complexName ?? p.title;
		return list.filter((q) => q.complexName === p.complexName).length < 2 ? n : `${n}, ${p.area ? `${p.area}\u00a0${f.m}²` : T.cmpOther}`;
	};
	const cmp = $derived([
		[T.cPrice, (p) => p.price && f.eur(p.price)],
		[T.cAll, (p) => p.price && total(p)],
		[T.cM2, (p) => p.price && p.area && f.eur(Math.round(p.price / p.area))],
		[T.cSea, (p) => f.dist(p.sea.meters)],
		[T.cWalk, (p) => p.ctx?.beach && `${p.ctx.beach.min} ${f.min}`],
		[T.cArea, (p) => p.area && `${p.area} ${f.m}²`],
		[T.cBeds, (p) => p.rooms && p.rooms - 1],
		[T.cFloor, (p) => p.floor],
		[T.cYear, (p) => p.year],
		[T.cFee, (p) => p.fee && f.eur(p.fee)]
	]);
	const videoItems = $derived(list.map((p, i) => ({ slug: p.slug, label: short(p), title: p.title, ru: raw[i].title })));

	const climate = $derived(raw[0]?.ctx?.climate ?? []);
	let month = $state(8);
	const monthName = (i, w) => {
		const s = new Intl.DateTimeFormat(LOCALE[lang()], { month: 'long' }).format(new Date(2026, i, 15));
		return w ? s[0].toUpperCase() + s.slice(1) : s.slice(0, 3);
	};

	let why = $state(0);
	let bud = $state(1);
	const msg = $derived(T.msg(T.whyM[why], T.budO[bud]));

	let nowBg = $state('');
	let open = $state(true);
	onMount(() => {
		const tick = () => {
			nowBg = new Intl.DateTimeFormat(LOCALE[lang()], { timeZone: 'Europe/Sofia', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
			const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sofia', hour: 'numeric', hour12: false }).format(new Date()));
			open = h >= 9 && h < 20;
		};
		tick();
		const t = setInterval(tick, 30000);
		const release = holdStage(); // came back from a 3D page: the scene waits, paused
		return () => (clearInterval(t), release());
	});
	const boxW = (...s) => Math.max(...s.map((x) => x.length)) * 11.4 + 44;
</script>

<svelte:head>
	<title>{T.metaTitle}</title>
	<meta property="og:title" content={T.metaTitle} />
	<meta property="og:description" content={T.ogDesc} />
	<meta name="description" content={T.metaDesc} />
	<link rel="preload" as="image" href="/home/hero.webp" media="(min-width: 821px)" />
	<link rel="preload" as="image" href="/home/hero-m.webp" media="(max-width: 820px)" />
</svelte:head>

{#snippet facts(p, full)}
	<h3>{p.title}</h3>
	{#if p.price}
		<p class="price num">{f.eur(p.price)}</p>
		<p class="all">{T.withCosts} <b class="num">{total(p)}</b></p>
	{:else}
		<p class="price">{T.onRequest}</p>
		<p class="all">{T.onRequestP}</p>
	{/if}
	<dl class="facts">
		<div><dt>{T.toWater}</dt><dd>{T.straight(f.dist(p.sea.meters))}</dd></div>
		{#if p.ctx?.beach}<div><dt>{T.toBeach}</dt><dd>{p.ctx.beach.direct ? T.viaComplex(p.ctx.beach.min) : T.onFoot(p.ctx.beach.min)}</dd></div>{/if}
		{#if p.area}<div><dt>{T.areaFloor}</dt><dd>{p.area} {f.m}², {p.floor}</dd></div>{/if}
		{#if p.fee}<div><dt>{T.fee}</dt><dd>{T.perYear(f.eur(p.fee))}</dd></div>{/if}
		<div><dt>{T.commission}</dt><dd>0 €</dd></div>
	</dl>
	<a class="btn" class:line={!full} href={L(`/objects/${p.slug}`)} aria-label="{T.open}: {p.title}">{T.open}</a>
{/snippet}

<div class="dayhome">
	<div class="top">
		<div class="intro">
			<h1>{T.h1(round10(near.sea.meters))}</h1>
			<p>{T.lead}</p>
			<div class="acts"><a class="btn" href="#obekty">{T.see(list.length)}</a><a class="btn line" href="#zayavka">{T.write}</a></div>
		</div>
		<div class="scene">
			<picture>
				<source media="(max-width: 820px)" srcset="/home/hero-m.webp" width="860" height="900" />
				<img src="/home/hero.webp" width="1920" height="1080" alt={T.sceneAlt} fetchpriority="high" />
			</picture>
			{#if heroP}
				{@const a = T.flat(heroP.complexName, heroP.area)}
				{@const b = `${heroP.price ? f.eur(heroP.price) : T.onRequest}, ${T.floor(heroP.floor)}`}
				{@const c = T.walkMin(heroP.ctx.beach.min)}
				<svg class="wide" viewBox="0 0 1920 1080" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
					<path d="M1085 690V770" /><rect x="1045" y="770" width={boxW(a, b)} height="66" /><text x="1065" y="798" class="b">{a}</text><text x="1065" y="823">{b}</text>
					<path d="M1256 496L1330 440" /><rect x="1330" y="404" width={boxW(c)} height="66" /><text x="1350" y="432" class="b">{T.beach}</text><text x="1350" y="457">{c}</text>
				</svg>
				<svg class="tall" viewBox="0 0 860 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
					<path d="M250 455V560" /><rect x="40" y="560" width="400" height="100" /><text x="64" y="602" class="b">{heroP.complexName}, {heroP.area} {f.m}²</text><text x="64" y="640">{heroP.price ? f.eur(heroP.price) : T.onRequest}</text>
					<path d="M440 268V190" /><rect x="400" y="90" width="400" height="100" /><text x="424" y="132" class="b">{T.beach}</text><text x="424" y="170">{c}</text>
				</svg>
			{/if}
		</div>
	</div>

	<section class="near" aria-labelledby="nh">
		<div class="nh"><h2 id="nh">{T.nearH}</h2><p>{T.nearP}</p></div>
		<div class="coast">
			<div class="unit" role="group" aria-label={T.unitAria}>
				<button aria-pressed={unit === 'm'} onclick={() => (unit = 'm')}>{T.uM}</button>
				<button aria-pressed={unit === 't'} onclick={() => (unit = 't')}>{T.uT}</button>
			</div>
			<svg class="land" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
				<path d="M0 40C180 46 380 60 640 64L760 66V120H0Z" fill="#b9ccb0" /><path d="M730 65.5C770 66 800 68 836 80V120H730Z" fill="#ead9b3" /><path d="M826 76H1000V120H826Z" fill="#14707a" />
			</svg>
			<div class="tape" style:--p={spots[spot][unit] / max}><span class="num">{show(spots[spot][unit])}</span></div>
			{#each spots as s, i (s.k)}
				<button class="pin" style:--p={s[unit] / max} aria-pressed={i === spot} onclick={() => (spot = i)}>
					<span class="ph">
						{#each s.items.slice(0, 2) as p (p.slug)}
							<img src={i === 0 && s.items.length === 1 && p.slug === 'apartament-sunrise-obzor' ? '/objects/apartament-sunrise-obzor/c01.webp' : p.media.photos[0].src} alt="" loading="lazy" decoding="async" />
						{/each}
					</span>
					<span class="tx">
						<b>{s.items[0].complexName ?? s.items[0].title}{#if s.items.length > 1}, {T.flats(s.items.length)}{/if}</b>
						{#if Number.isFinite(lowest(s))}<span class="num">{s.items.length > 1 ? `${T.from} ` : ''}{f.eur(lowest(s))}</span>{:else}{T.onRequest}{/if}{#if s.items.length === 1 && s.items[0].area}{' '}· {s.items[0].area} {f.m}²{/if}
					</span>
				</button>
			{/each}
			{#each ticks as v (v)}<span class="tick num" style:--p={v / max}>{show(v)}</span>{/each}
			<div class="seaword">{T.sea}</div>
		</div>
	</section>

	<section id="obekty" aria-labelledby="oh">
		<h2 id="oh">{T.homesH(list.length)}</h2>
		<div class="homes">
			{#each list.slice(0, 1) as p (p.slug)}
				{@const ph = p.media.photos}
				<article class="home">
					<div class="shots">
						{#each [ph[0], ph[9] ?? ph[1], ph[8] ?? ph[2]] as im}<img src={im.src} width={im.w} height={im.h} alt="" loading="lazy" decoding="async" />{/each}
					</div>
					<div>{@render facts(p, true)}</div>
				</article>
			{/each}
			<div class="pair">
				{#each list.slice(1) as p (p.slug)}
					{@const im = p.media.photos[0]}
					<article>
						<div class="one"><img src={im.src} width={im.w} height={im.h} alt="" loading="lazy" decoding="async" /></div>
						{@render facts(p, false)}
					</article>
				{/each}
			</div>
		</div>
	</section>

	{#if list.length > 1}
		<section aria-labelledby="ch">
			<h2 id="ch">{T.cmpH}</h2>
			<table class="cmp" aria-label={T.cmpAria} style:--n={list.length}>
				<thead><tr><td></td>{#each list as p (p.slug)}<th scope="col"><a href={L(`/objects/${p.slug}`)}>{short(p)}</a></th>{/each}</tr></thead>
				<tbody>
					{#each cmp as [name, val]}
						<tr><th scope="row">{name}</th>{#each list as p (p.slug)}{@const v = val(p)}<td class:na={!v}>{v || T.cmpAsk}</td>{/each}</tr>
					{/each}
				</tbody>
			</table>
		</section>
	{/if}

	{#if climate.length}
		<section class="year" aria-labelledby="yh">
			<div>
				<h2 id="yh">{T.yearH}</h2>
				<p class="big num">{Math.round(climate[month].sea)}°</p>
				<p aria-live="polite">{T.monthLine(monthName(month, true), Math.round(climate[month].air), Math.round(climate[month].sun))}</p>
			</div>
			<div>
				<div class="bars" role="group" aria-label={T.barsAria}>
					{#each climate as c, i}
						<button aria-pressed={i === month} aria-label={T.barAria(monthName(i, true), Math.round(c.sea))} onclick={() => (month = i)}><i style:--h={(c.sea / 28) * 100}></i>{lang() === 'ru' ? c.m : monthName(i)}</button>
					{/each}
				</div>
				<p class="src">{T.src}</p>
			</div>
		</section>
	{/if}

	<section aria-labelledby="th">
		<div class="nh"><h2 id="th">{T.tourH}</h2><p>{T.tourP}</p></div>
		<div class="reel">
			{#each ['walk', 'galeriya', 'sunrise'] as n, i}
				<figure><img src="/home/{n}.webp" alt="" loading="lazy" decoding="async" /><figcaption>{T.cap[i]}</figcaption></figure>
			{/each}
		</div>
		<div class="acts">
			{#if heroP}<a class="btn" href={L(`/objects/${heroP.slug}`)}>{T.open3d}</a>{/if}
			<a class="btn line" href={L('/poberezhe')}>{T.coast3d}</a>
		</div>
	</section>

	<section class="video" id="video" aria-labelledby="vh">
		<div><h2 id="vh">{T.vidH}</h2><p>{T.vidP}</p></div>
		<VideoCall items={videoItems} />
	</section>

	<section id="uslugi" aria-labelledby="dh">
		<h2 id="dh">{T.dealH}</h2>
		<table class="deal">
			<thead><tr>{#each T.dealHead as h}<th scope="col">{h}</th>{/each}</tr></thead>
			<tbody>
				{#each T.deal as [s, you, we], i}
					<tr><th scope="row">{s}</th><td data-l={T.dealHead[1]} class:no={i === 1}>{you}</td><td data-l={T.dealHead[2]}>{we}</td></tr>
				{/each}
			</tbody>
		</table>
		<a class="more" href={L('/kak-kupit')}>{T.dealLink}</a>
	</section>

	{#if lang() === 'ru' && data.articles?.length}
		<section aria-labelledby="jh">
			<h2 id="jh">{T.jouH}</h2>
			<ul class="jou">
				{#each data.articles as a (a.slug)}
					<li>
						<a href="/zhurnal/{a.slug}">
							{#if a.cover}<img src="/viz/{a.cover}-960.webp" alt="" loading="lazy" decoding="async" />{/if}
							<span><b>{a.title}</b>{a.lead}<i>{T.jouMin(a.mins)}</i></span>
						</a>
					</li>
				{/each}
			</ul>
			{#if data.articles.length > 1}<a class="more" href="/zhurnal">{T.jouAll}</a>{/if}
		</section>
	{/if}

	<section class="faq" aria-labelledby="fh">
		<h2 id="fh">{T.faqH}</h2>
		<div>
			{#each T.faq as [q, a]}<details><summary>{q}</summary><p>{a}</p></details>{/each}
		</div>
	</section>

	<section class="ask" id="zayavka" aria-labelledby="zh">
		<div>
			<h2 id="zh">{T.askH}</h2>
			{#if data.preview}
				<div class="who"><div class="face">{T.face}</div><p>{T.who}</p></div>
			{/if}
			<p class="now" class:open>{T.nowBg} <span class="num">{nowBg}</span>, {open ? T.openNow : T.closed}</p>
			{#each CONTACTS.phones as c}<a class="tel num" href="tel:{c.tel}">{c.text}</a>{/each}
		</div>
		<div>
			<fieldset>
				<legend>{T.why}</legend>
				<div class="opt">{#each T.whyO as o, i}<label><input type="radio" name="w" value={i} bind:group={why} /><span>{o}</span></label>{/each}</div>
			</fieldset>
			<fieldset>
				<legend>{T.budget}</legend>
				<div class="opt">{#each T.budO as o, i}<label><input type="radio" name="b" value={i} bind:group={bud} /><span>{o}</span></label>{/each}</div>
			</fieldset>
			<p class="msg" aria-live="polite">{msg}</p>
			<div class="acts">
				<a class="btn" href={waLink(msg)} target="_blank" rel="noopener" onclick={() => track('messenger_click', { channel: 'whatsapp', where: 'home' })}>{T.wa}</a>
				<a class="btn line" href={tgLink()} target="_blank" rel="noopener" onclick={() => track('messenger_click', { channel: 'telegram', where: 'home' })}>{T.tg}</a>
			</div>
			<details class="call">
				<summary>{T.call}</summary>
				<LeadForm subject="Главная — подбор" ask={[]} alt={false} preset={{ purpose: PURPOSE[why], budget: BUDGET[bud] }} />
			</details>
		</div>
	</section>

	<div class="ft"><SiteFooter /></div>
	<div class="dock"><a class="btn" href="#obekty">{T.dockHomes}</a><a class="btn amber" href="#zayavka">{T.dockAsk}</a></div>
</div>

<style>
	.dayhome {
		--air: #e9f1f3;
		--paper: #fbfdfd;
		--sea: #14707a;
		--deep: #06131a;
		--amber: #ffc77a;
		--sand: #ead9b3;
		--grass: #b9ccb0;
		--g: var(--gutter);
		background: var(--paper);
		color: var(--ink);
		font-size: 17px;
		line-height: 1.5;
	}
	:global(html:has(.dayhome)) {
		scroll-behavior: smooth;
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	h1,
	h2 {
		font-weight: 600;
		letter-spacing: -0.04em;
		line-height: 1;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(40px, 5.1vw, 84px);
	}
	h2 {
		font-size: clamp(34px, 4.6vw, 64px);
	}
	h3 {
		font-weight: 600;
		font-size: clamp(23px, 2.1vw, 31px);
		line-height: 1.12;
		letter-spacing: -0.025em;
	}
	.num {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	section {
		padding: clamp(64px, 8vw, 116px) var(--g) 0;
		scroll-margin-top: 20px;
	}
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 52px;
		padding: 0 24px;
		background: var(--ink);
		color: #fff;
		text-decoration: none;
		font-weight: 500;
		text-align: center;
		transition: background 0.25s;
	}
	.btn:hover {
		background: var(--sea);
	}
	.btn.line {
		background: none;
		color: var(--ink);
		box-shadow: inset 0 0 0 1.5px var(--ink);
	}
	.btn.line:hover {
		background: var(--ink);
		color: #fff;
	}
	.acts {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}

	/* first screen */
	.top {
		position: relative;
		min-height: min(100svh, 1000px);
		display: flex;
		flex-direction: column;
		justify-content: center;
		background: var(--air);
		overflow: hidden;
	}
	.scene,
	.scene svg,
	.scene img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.scene img {
		object-position: right center;
	}
	/* labels stay above the haze */
	.scene svg {
		z-index: 2;
		pointer-events: none; /* covers the whole first screen: must not catch clicks */
	}
	/* narrow or tall desktop windows: the labels would run into the text and buttons */
	@media (min-width: 821px) and (max-aspect-ratio: 3/2) {
		.scene .wide {
			display: none;
		}
	}
	.scene .tall {
		display: none;
	}
	.top::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		background: linear-gradient(rgba(238, 245, 246, 0.9), transparent 15%), linear-gradient(90deg, rgba(238, 245, 246, 0.97) 8%, rgba(238, 245, 246, 0.86) 34%, transparent 60%);
	}
	.scene rect {
		fill: var(--paper);
	}
	.scene path {
		stroke: var(--ink);
		stroke-width: 2.5;
		fill: none;
	}
	.scene text {
		font-size: 19px;
		fill: var(--muted);
	}
	.scene .b {
		font-weight: 600;
		font-size: 21px;
		fill: var(--ink);
	}
	.tall text {
		font-size: 31px;
	}
	.tall .b {
		font-size: 34px;
	}
	.intro {
		position: relative;
		z-index: 3;
		padding: 100px var(--g) 48px;
		width: min(700px, 43vw);
	}
	.intro p {
		max-width: 38ch;
		color: #2c4650;
		font-size: 19px;
		margin: 24px 0 26px;
	}
	.nh {
		display: grid;
		grid-template-columns: 1.6fr 1fr;
		gap: 40px;
		align-items: end;
	}
	.nh p {
		color: var(--muted);
		max-width: 42ch;
	}

	/* the coast ruler: the sea is on the right because on this coast it is in the east */
	.near {
		padding-left: 0;
		padding-right: 0;
	}
	.near .nh {
		padding: 0 var(--g);
	}
	.coast {
		--seaw: 17%;
		--span: calc(100% - var(--seaw) - 13vw);
		position: relative;
		height: clamp(440px, 44vw, 560px);
		margin-top: 20px;
		background: linear-gradient(var(--paper), var(--air));
		overflow: hidden;
	}
	.land {
		position: absolute;
		inset: auto 0 0 0;
		width: 100%;
		height: 120px;
	}
	.pin {
		position: absolute;
		bottom: 92px;
		right: calc(var(--seaw) + var(--p) * var(--span));
		width: clamp(170px, 20vw, 340px);
		translate: 50% 0;
		transition:
			right 1s var(--ease),
			top 1s var(--ease);
		background: var(--paper);
		display: block;
		text-align: left;
	}
	.pin .ph {
		height: clamp(130px, 17vw, 250px);
		display: flex;
		gap: 2px;
		overflow: hidden;
	}
	.pin .ph img {
		flex: 1;
		min-width: 0;
	}
	.pin .tx {
		padding: 11px 14px 13px;
		display: block;
		line-height: 1.35;
		font-size: 15px;
	}
	.pin b {
		display: block;
		font-weight: 600;
		font-size: 17px;
	}
	.pin::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 100%;
		width: 2px;
		height: 36px;
		background: var(--ink);
		margin-left: -1px;
	}
	.pin[aria-pressed='true'] {
		box-shadow: 0 0 0 3px var(--ink);
	}
	.tape {
		position: absolute;
		bottom: 54px;
		right: var(--seaw);
		width: calc(var(--p) * var(--span));
		height: 6px;
		background: var(--amber);
		box-shadow: 0 0 0 1.5px var(--ink);
		transition:
			width 1s var(--ease),
			height 1s var(--ease);
	}
	.tape span {
		position: absolute;
		right: 14px;
		bottom: 14px;
		font-weight: 600;
		font-size: clamp(20px, 2vw, 28px);
		letter-spacing: -0.02em;
	}
	.tick {
		position: absolute;
		bottom: 20px;
		right: calc(var(--seaw) + var(--p) * var(--span));
		translate: 50% 0;
		font-size: 13px;
		color: #1d3a35;
	}
	.seaword {
		position: absolute;
		right: 0;
		width: var(--seaw);
		bottom: 18px;
		text-align: center;
		color: #fff;
		font-size: 14px;
	}
	.unit {
		position: absolute;
		right: var(--g);
		top: 12px;
		display: flex;
		background: var(--paper);
		z-index: 2;
	}
	.unit button {
		padding: 0 16px;
		min-height: 44px;
		font-size: 15px;
	}
	.unit button[aria-pressed='true'] {
		background: var(--ink);
		color: #fff;
	}

	/* homes */
	.homes {
		display: grid;
		gap: clamp(56px, 8vw, 110px);
		margin-top: clamp(32px, 4vw, 56px);
	}
	.home {
		display: grid;
		grid-template-columns: 1.55fr 1fr;
		gap: clamp(24px, 4vw, 64px);
		align-items: start;
	}
	.shots {
		display: grid;
		gap: 6px;
		height: clamp(380px, 46vw, 680px);
		grid-template-columns: 2fr 1fr;
		grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
	}
	.shots img:first-child {
		grid-row: 1/3;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: clamp(20px, 3vw, 44px);
	}
	.one {
		height: clamp(300px, 34vw, 500px);
		margin-bottom: 22px;
		overflow: hidden;
	}
	.price {
		font-size: clamp(34px, 3.6vw, 54px);
		letter-spacing: -0.04em;
		font-weight: 600;
		line-height: 1.1;
		margin-top: 14px;
	}
	.all {
		color: var(--muted);
		font-size: 15.5px;
		margin-top: 4px;
	}
	.facts {
		margin: 18px 0 22px;
		border-top: 1px solid var(--line);
	}
	.facts div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 10px 0;
		border-bottom: 1px solid var(--line);
		font-size: 16px;
	}
	.facts dt {
		color: var(--muted);
	}
	.facts dd {
		text-align: right;
	}

	/* comparison */
	.cmp {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
		margin-top: 36px;
		font-variant-numeric: tabular-nums;
	}
	.cmp th,
	.cmp td {
		text-align: left;
		vertical-align: top;
		padding: 13px 20px 13px 0;
		border-bottom: 1px solid var(--line);
	}
	.cmp thead th {
		font-weight: 600;
		font-size: 19px;
		line-height: 1.25;
	}
	.cmp thead a {
		display: inline-block;
		text-underline-offset: 5px;
		text-decoration-color: var(--sea);
	}
	.cmp tbody th {
		font-weight: 400;
		color: var(--muted);
	}
	.cmp tbody tr:first-child td {
		font-weight: 600;
	}
	.cmp td.na {
		color: #5d747c;
		font-weight: 400 !important;
	}

	/* video viewing */
	.video {
		display: grid;
		grid-template-columns: 1fr 1.3fr;
		gap: clamp(28px, 5vw, 80px);
		align-items: start;
	}
	.video > div > p {
		margin-top: 22px;
		color: var(--muted);
		max-width: 42ch;
	}

	/* journal */
	.jou {
		list-style: none;
		margin-top: 32px;
		border-top: 1px solid var(--line);
	}
	.jou li {
		border-bottom: 1px solid var(--line);
	}
	.jou a {
		display: grid;
		grid-template-columns: 220px minmax(0, 70ch);
		gap: 28px;
		align-items: center;
		padding: 18px 0;
		text-decoration: none;
	}
	.jou img {
		height: 138px;
	}
	.jou span {
		color: var(--muted);
	}
	.jou b {
		display: block;
		margin-bottom: 6px;
		color: var(--ink);
		font-weight: 600;
		font-size: 21px;
		line-height: 1.25;
	}
	.jou a:hover b {
		color: var(--sea);
	}
	.jou i {
		display: block;
		margin-top: 6px;
		font-style: normal;
		font-size: 15px;
	}

	/* sea by month */
	.year {
		display: grid;
		grid-template-columns: 1fr 1.7fr;
		gap: clamp(28px, 5vw, 80px);
		align-items: end;
	}
	.big {
		font-size: clamp(84px, 10vw, 150px);
		font-weight: 600;
		letter-spacing: -0.06em;
		line-height: 0.9;
		color: var(--sea);
		margin: 26px 0 12px;
	}
	.bars {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		gap: 4px;
		height: clamp(230px, 25vw, 340px);
	}
	.bars button {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: stretch;
		text-align: center;
		gap: 8px;
		font-size: 14px;
		min-width: 0;
	}
	.bars i {
		display: block;
		background: #a9cbd0;
		height: calc(var(--h) * 1%);
		transition: background 0.25s;
	}
	.bars button:hover i {
		background: #6fa9b0;
	}
	.bars button[aria-pressed='true'] {
		font-weight: 600;
	}
	.bars button[aria-pressed='true'] i {
		background: var(--sea);
	}
	.src {
		font-size: 13.5px;
		color: var(--muted);
		margin-top: 14px;
	}

	/* 3D */
	.reel {
		display: grid;
		grid-template-columns: 2fr 1fr;
		grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
		gap: 6px;
		height: clamp(420px, 46vw, 700px);
		margin: clamp(28px, 3vw, 44px) 0 24px;
	}
	.reel figure {
		position: relative;
		overflow: hidden;
		min-height: 0;
	}
	.reel figure:first-child {
		grid-row: 1/3;
	}
	.reel figcaption {
		position: absolute;
		left: 0;
		bottom: 0;
		background: var(--paper);
		padding: 9px 16px 0 0;
		font-size: 15px;
	}

	/* who does what */
	.deal {
		width: 100%;
		border-collapse: collapse;
		margin-top: 40px;
	}
	.deal th,
	.deal td {
		text-align: left;
		vertical-align: top;
		padding: 18px 24px 18px 0;
		border-bottom: 1px solid var(--line);
		width: 36%;
	}
	.deal thead th {
		font-weight: 500;
		color: var(--muted);
		font-size: 15px;
	}
	.deal th:first-child {
		width: 28%;
	}
	.deal tbody th {
		font-weight: 600;
	}
	.deal .no {
		color: #5d747c;
	}
	.more {
		display: inline-block;
		margin-top: 24px;
		text-underline-offset: 5px;
		text-decoration-color: var(--sea);
	}
	.faq {
		display: grid;
		grid-template-columns: 1fr 1.7fr;
		gap: clamp(28px, 5vw, 80px);
	}
	.faq details {
		border-bottom: 1px solid var(--line);
	}
	summary {
		cursor: pointer;
		padding: 16px 0;
		font-weight: 500;
	}
	.faq details p {
		padding: 0 0 20px;
		max-width: 62ch;
		color: var(--muted);
	}

	/* contact */
	.ask {
		margin-top: clamp(64px, 8vw, 116px);
		background: var(--air);
		padding-bottom: clamp(60px, 8vw, 110px);
		padding-top: clamp(60px, 8vw, 110px);
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: clamp(32px, 6vw, 100px);
	}
	.who {
		display: flex;
		gap: 18px;
		align-items: center;
		margin-top: 30px;
	}
	.face {
		flex: none;
		width: 104px;
		height: 128px;
		border: 1.5px dashed var(--muted);
		display: grid;
		place-items: center;
		font-size: 13px;
		color: var(--muted);
	}
	.now {
		margin-top: 28px;
		color: var(--muted);
	}
	.tel {
		display: inline-block;
		margin-top: 6px;
		font-size: clamp(22px, 2.2vw, 30px);
		font-weight: 600;
		letter-spacing: -0.02em;
		text-decoration: none;
	}
	.tel:hover {
		color: var(--sea);
	}
	fieldset {
		border: 0;
		margin-bottom: 22px;
	}
	legend {
		font-weight: 500;
		margin-bottom: 10px;
	}
	.opt {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.opt label {
		cursor: pointer;
		position: relative;
	}
	.opt input {
		position: absolute;
		opacity: 0;
	}
	.opt span {
		display: flex;
		align-items: center;
		min-height: 46px;
		padding: 0 16px;
		background: var(--paper);
		box-shadow: inset 0 0 0 1px var(--line);
	}
	.opt input:checked + span {
		background: var(--ink);
		color: #fff;
	}
	.opt input:focus-visible + span {
		outline: 3px solid var(--sea);
		outline-offset: 2px;
	}
	.msg {
		background: var(--paper);
		padding: 18px;
		margin-bottom: 16px;
		min-height: 86px;
	}
	.call {
		margin-top: 14px;
	}
	.call[open] summary {
		margin-bottom: 8px;
	}
	.ft {
		padding: 0 var(--g);
	}
	.dock {
		display: none;
	}

	@media (max-width: 820px) {
		.top {
			min-height: 0;
			display: block;
		}
		.top::before,
		.scene .wide {
			display: none;
		}
		.scene {
			position: relative;
			height: min(100vw, 52svh);
		}
		.scene img {
			object-position: center;
		}
		.scene .tall {
			display: block;
		}
		.intro {
			width: auto;
			padding: 84px var(--g) 22px;
		}
		.intro p {
			margin: 14px 0 18px;
			font-size: 16px;
		}
		.intro .line {
			display: none;
		}
		h1 {
			font-size: clamp(34px, 10vw, 58px);
		}
		.nh {
			grid-template-columns: 1fr;
			gap: 14px;
		}
		.coast {
			--seaw: 78px;
			--span: calc(100% - var(--seaw) - 70px);
			height: 530px;
			margin-top: 24px;
			background: linear-gradient(var(--sea) 78px, var(--sand) 78px 124px, var(--grass) 190px);
		}
		.land {
			display: none;
		}
		.pin {
			right: 14px;
			left: 88px;
			width: auto;
			bottom: auto;
			top: calc(var(--seaw) + var(--p) * var(--span));
			translate: 0 -50%;
			display: flex;
		}
		.pin .ph {
			width: 104px;
			height: auto;
			min-height: 112px;
			flex: none;
			position: relative;
		}
		.pin .ph img {
			position: absolute;
			inset: 0;
		}
		.pin .ph img + img {
			display: none;
		}
		.pin .tx {
			padding: 10px 12px;
			font-size: 14px;
			align-self: center;
		}
		.pin b {
			font-size: 15.5px;
		}
		.pin::after {
			left: -24px;
			top: 50%;
			width: 24px;
			height: 2px;
			margin: 0;
		}
		.tape {
			right: auto;
			left: 60px;
			top: var(--seaw);
			bottom: auto;
			width: 6px;
			height: calc(var(--p) * var(--span));
		}
		.tape span {
			right: auto;
			left: 18px;
			bottom: auto;
			top: 12px;
		}
		.tick {
			right: auto;
			left: 12px;
			bottom: auto;
			top: calc(var(--seaw) + var(--p) * var(--span));
			translate: 0 -50%;
		}
		.seaword {
			right: auto;
			left: 14px;
			top: 27px;
			bottom: auto;
			width: auto;
		}
		.unit {
			top: 17px;
			right: 14px;
		}
		.home,
		.pair,
		.video,
		.year,
		.faq,
		.ask {
			grid-template-columns: 1fr;
		}
		.shots {
			height: 420px;
		}
		.one {
			height: 340px;
		}
		.bars button {
			font-size: 11px;
		}
		.reel {
			grid-template-columns: 1fr 1fr;
			grid-template-rows: minmax(0, 1.7fr) minmax(0, 1fr);
			height: 520px;
		}
		.reel figure:first-child {
			grid-row: 1;
			grid-column: 1/3;
		}
		.deal thead {
			display: none;
		}
		.deal tr {
			display: block;
			border-bottom: 1px solid var(--line);
			padding: 16px 0;
		}
		.deal td,
		.deal tbody th {
			display: block;
			width: auto;
			border: 0;
			padding: 2px 0;
		}
		.deal td::before {
			content: attr(data-l) ': ';
			color: var(--muted);
		}
		.cmp tr {
			display: grid;
			grid-template-columns: repeat(var(--n), minmax(0, 1fr));
			border-bottom: 1px solid var(--line);
			padding: 10px 0;
		}
		.cmp th,
		.cmp td {
			border: 0;
			padding: 0 8px 0 0;
			font-size: 16px;
		}
		.cmp thead td {
			display: none;
		}
		.cmp thead th {
			font-size: 15.5px;
		}
		.cmp thead tr {
			position: sticky;
			top: 56px;
			z-index: 1;
			background: var(--paper);
		}
		.cmp tbody th {
			grid-column: 1/-1;
			font-size: 14px;
		}
		.jou a {
			grid-template-columns: 96px 1fr;
			gap: 16px;
			align-items: start;
			font-size: 15px;
		}
		.jou img {
			height: 96px;
		}
		.jou b {
			font-size: 18px;
		}
		.dock {
			display: grid;
			grid-template-columns: 1fr 1fr;
			position: sticky;
			bottom: 0;
			z-index: 5;
		}
		.dock .btn {
			min-height: 56px;
			padding: 0 10px;
		}
		.dock .amber {
			background: var(--amber);
			color: var(--deep);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		:global(html:has(.dayhome)) {
			scroll-behavior: auto;
		}
	}
</style>
