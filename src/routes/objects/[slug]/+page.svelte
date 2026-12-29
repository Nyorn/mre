<script>
	import { onMount } from 'svelte';
	import { stage, sceneRef } from '#lib/stage/state.svelte.js';
	import LeadForm from '#lib/LeadForm.svelte';
	import VideoCall from '#lib/VideoCall.svelte';
	import Messengers from '#lib/Messengers.svelte';
	import FloorPlan from '#lib/FloorPlan.svelte';
	import BuyCosts from '#lib/BuyCosts.svelte';
	import Climate from '#lib/Climate.svelte';
	import { track, trackOnce } from '#lib/track.js';
	import { lang, L, pick, F, LOCALE } from '#lib/i18n/index.svelte.js';
	import { localProp } from '#lib/i18n/props.js';
	import { placeName } from '#lib/i18n/places.js';

	const DICT = {
		ru: {
			onRequest: 'по запросу',
			toSea: 'до моря',
			metaSea: (d) => `До моря ${d}.`,
			ogAlt: (t) => `${t}: 3D-макет комплекса у моря и фото квартиры`,
			back: '← Всё побережье',
			demo: 'Демо-объект, данные условные',
			fSea: 'До моря',
			beachSub: (min, direct) => `пляж: ${min} мин пешком ${direct ? 'через комплекс' : 'по улицам'}`,
			fPrice: 'Цена',
			perM2: (v) => `${v} за м²`,
			fArea: 'Площадь',
			fRooms: 'Комнат',
			bed: { one: 'спальня', few: 'спальни', many: 'спален', other: 'спальни' },
			fFloor: 'Этаж',
			fBuilt: 'Дом сдан',
			fFee: 'Такса поддержки',
			perYear: (v) => `${v} в год`,
			fAirport: 'До аэропорта',
			wa: (t, pl, pr) => `Здравствуйте! Интересует «${t}» (${pl}${pr ? `, ${pr}` : ''}). Можно договориться о показе?`,
			compass: ['С', 'СВ', 'В', 'ЮВ', 'Ю'],
			dirw: ['север', 'северо-восток', 'восток', 'юго-восток', 'юг'],
			sunriseAria: 'Рассвет с террасы',
			sunriseH: 'Рассвет из моря',
			azimuth: 'азимут',
			month: 'Месяц',
			rising: 'Солнце встаёт…',
			watchSunrise: '▶ Смотреть рассвет на макете',
			walk: 'Пройти до моря',
			toComplex: '← К комплексу',
			terraceBtn: (n) => `Вид с террасы · ${n} этаж`,
			sunDay: 'Солнце днём',
			byHour: 'тени по часам',
			altitude: (d) => `высота ${d}°`,
			belowH: 'солнце за горизонтом',
			timeOfDay: 'Время суток',
			noteConcept: 'Визуализация: настоящий кадр с террасы в центре, остальное достроено нейросетью. Так будет выглядеть панорама 360°, снятая с этой террасы. Потяните, чтобы осмотреться.',
			noteDemo: (n) => `Вид с ${n} этажа: в центре визуализация вида с террасы (демо), по краям модель по рельефу и застройке OpenStreetMap. У реального объекта здесь будет настоящее фото.`,
			notePhoto: (n, note) => `Вид с ${n} этажа: в центре настоящее фото с террасы (${note}), по краям модель по рельефу и застройке OpenStreetMap.`,
			noteModel: (n, sea) => `Вид с ${n} этажа${sea ? ' в сторону моря' : ''}: модель по рельефу и застройке OpenStreetMap, а не фото.`,
			noteVideo: 'Настоящий вид можно посмотреть в видео ниже.',
			walkOf: (a, b) => `${a} м из ${b} · пешком до моря`,
			viewCap: 'Вид с террасы · реальная съёмка',
			more: 'Подробнее',
			factsAria: 'Главное',
			factsFine: 'Расстояния по прямой, до береговой линии по OpenStreetMap.',
			about: 'Об объекте',
			layout: 'Планировка',
			photosAria: 'Фотографии',
			photos: 'Фото',
			vizNote: 'Визуализации, созданные нейросетью для демонстрации подачи. Это не фото реального объекта.',
			openPhoto: (k) => `Открыть фото ${k}`,
			photoAlt: (t, k) => `${t}, фото ${k}`,
			tour: 'Видеообход',
			watchTour: '▶ Смотреть обход квартиры',
			complex: 'Комплекс',
			openComplex: (k) => `Открыть фото комплекса ${k}`,
			complexAlt: (pl, k) => `${pl}, территория комплекса, фото ${k}`,
			nearby: 'Рядом пешком',
			mapAlt: (t) => `3D-макет: ${t} на карте, путь до моря`,
			mapCap: 'Макет по рельефу и OpenStreetMap: комплекс подсвечен, светлая линия показывает пешую дорогу до моря.',
			beach: 'Пляж',
			beachDirect: (min, straight, smin) => `≈ ${min} мин через территорию комплекса · ${straight} м по прямой; в обход по улицам ${smin} мин`,
			beachStreets: (min, walk, straight) => `${min} мин · ${walk} м по улицам, ${straight} м по прямой`,
			nearFine: 'Пешие маршруты по OpenStreetMap. Рестораны и магазины внутри комплекса на карте не отмечены.',
			nearFineDirect: 'Прохода к пляжу через комплекс на карте тоже нет, поэтому время до пляжа посчитано по прямой.',
			highlights: 'Чем хорош',
			costs: 'Сколько стоит покупка',
			climate: 'Море по месяцам',
			buying: 'Покупка',
			check1: 'Запросим нотариальный акт собственника и справку об обременениях, прежде чем вы что-то заплатите',
			checkFee: (v) => `Проверим, что по таксе поддержки (${v} в год) нет долгов перед комплексом`,
			check2: 'Оформим ЛНЧ и банковский счёт, если покупаете из-за рубежа',
			check3: 'Подписать у нотариуса можно лично или по доверенности: во втором случае приезжать не нужно',
			howTo: 'Как купить недвижимость в Болгарии →',
			leadH: 'Показ или видеозвонок',
			leadP: 'Покажем квартиру вживую или по видео и ответим на вопросы по документам. Обычно отвечаем в течение рабочего дня.',
			pdf: 'Карточка объекта в PDF · 3 страницы, удобно переслать →',
			sunUp: 'солнце встаёт над морем',
			floorN: (n) => `${n} этаж`,
			terraceView: 'вид с террасы',
			facing: (d) => `на ${d}`,
			seaward: 'на море',
			doorToSea: (w) => `от двери до моря · ${w} м пешком`,
			walkM: (a) => `${a} м · пешком до моря`,
			lbAria: (a, b) => `Фото ${a} из ${b}`,
			close: 'Закрыть',
			prev: 'Предыдущее',
			next: 'Следующее',
			viz: 'визуализация',
			book: 'Записаться',
			bookOpt: ' на показ'
		},
		en: {
			onRequest: 'on request',
			toSea: 'from the sea',
			metaSea: (d) => `${d} to the sea.`,
			ogAlt: (t) => `${t}: 3D model of the complex by the sea and photos of the apartment`,
			back: '← The whole coast',
			demo: 'Demo property, sample data',
			fSea: 'To the sea',
			beachSub: (min, direct) => `beach: ${min} min on foot ${direct ? 'through the complex' : 'by the streets'}`,
			fPrice: 'Price',
			perM2: (v) => `${v} per m²`,
			fArea: 'Area',
			fRooms: 'Rooms',
			bed: { one: 'bedroom', other: 'bedrooms' },
			fFloor: 'Floor',
			fBuilt: 'Built',
			fFee: 'Maintenance fee',
			perYear: (v) => `${v} a year`,
			fAirport: 'To the airport',
			wa: (t, pl, pr) => `Hello! I'm interested in "${t}" (${pl}${pr ? `, ${pr}` : ''}). Could we arrange a viewing?`,
			compass: ['N', 'NE', 'E', 'SE', 'S'],
			dirw: ['north', 'north-east', 'east', 'south-east', 'south'],
			sunriseAria: 'Sunrise from the terrace',
			sunriseH: 'Sunrise over the sea',
			azimuth: 'azimuth',
			month: 'Month',
			rising: 'The sun is rising…',
			watchSunrise: '▶ Watch the sunrise on the model',
			walk: 'Walk to the sea',
			toComplex: '← Back to the complex',
			terraceBtn: (n) => `Terrace view · floor ${n}`,
			sunDay: 'Sun during the day',
			byHour: 'shadows by the hour',
			altitude: (d) => `altitude ${d}°`,
			belowH: 'sun below the horizon',
			timeOfDay: 'Time of day',
			noteConcept: 'Visualisation: the real shot from the terrace is in the centre, the rest was filled in by AI. This is how a 360° panorama taken from this terrace will look. Drag to look around.',
			noteDemo: (n) => `View from floor ${n}: the centre is a visualisation of the terrace view (demo), the edges are a model built from the terrain and OpenStreetMap buildings. For a real property this will be an actual photo.`,
			notePhoto: (n, note) => `View from floor ${n}: the centre is a real photo from the terrace (${note}), the edges are a model built from the terrain and OpenStreetMap buildings.`,
			noteModel: (n, sea) => `View from floor ${n}${sea ? ' towards the sea' : ''}: a model built from the terrain and OpenStreetMap buildings, not a photo.`,
			noteVideo: 'You can see the real view in the video below.',
			walkOf: (a, b) => `${a} m of ${b} · walking to the sea`,
			viewCap: 'Terrace view · real footage',
			more: 'Details',
			factsAria: 'Key facts',
			factsFine: 'Straight-line distances, to the OpenStreetMap coastline.',
			about: 'About the property',
			layout: 'Layout',
			photosAria: 'Photos',
			photos: 'Photos',
			vizNote: 'AI-generated visualisations made to show how a listing is presented. These are not photos of a real property.',
			openPhoto: (k) => `Open photo ${k}`,
			photoAlt: (t, k) => `${t}, photo ${k}`,
			tour: 'Video walkthrough',
			watchTour: '▶ Watch the walkthrough',
			complex: 'The complex',
			openComplex: (k) => `Open complex photo ${k}`,
			complexAlt: (pl, k) => `${pl}, complex grounds, photo ${k}`,
			nearby: 'Within walking distance',
			mapAlt: (t) => `3D model: ${t} on the map, walking route to the sea`,
			mapCap: 'Model based on the terrain and OpenStreetMap: the complex is highlighted, the light line shows the walking route to the sea.',
			beach: 'Beach',
			beachDirect: (min, straight, smin) => `≈ ${min} min through the complex grounds · ${straight} m in a straight line; ${smin} min round by the streets`,
			beachStreets: (min, walk, straight) => `${min} min · ${walk} m by the streets, ${straight} m in a straight line`,
			nearFine: 'Walking routes from OpenStreetMap. Restaurants and shops inside the complex are not marked on the map.',
			nearFineDirect: "The path to the beach through the complex isn't on the map either, so the time to the beach is worked out in a straight line.",
			highlights: 'Highlights',
			costs: 'What buying costs',
			climate: 'The sea month by month',
			buying: 'Buying',
			check1: "Before you pay anything, we request the owner's notary deed and a certificate of encumbrances",
			checkFee: (v) => `We check that there are no debts to the complex on the annual maintenance fee (${v} a year)`,
			check2: 'We arrange your LNCh (personal number for foreigners) and a bank account if you are buying from abroad',
			check3: "You can sign at the notary's in person or through a power of attorney; with a power of attorney you don't need to travel",
			howTo: 'How to buy property in Bulgaria →',
			leadH: 'A viewing or a video call',
			leadP: "We'll show you the apartment in person or by video and answer your questions about the documents. We usually reply within one working day.",
			pdf: 'Property card as a PDF (in Russian) · 3 pages, easy to forward →',
			sunUp: 'the sun rises over the sea',
			floorN: (n) => `Floor ${n}`,
			terraceView: 'terrace view',
			facing: (d) => `facing ${d}`,
			seaward: 'towards the sea',
			doorToSea: (w) => `from the door to the sea · ${w} m on foot`,
			walkM: (a) => `${a} m · walking to the sea`,
			lbAria: (a, b) => `Photo ${a} of ${b}`,
			close: 'Close',
			prev: 'Previous',
			next: 'Next',
			viz: 'visualisation',
			book: 'Book',
			bookOpt: ' a viewing'
		},
		bg: {
			onRequest: 'при запитване',
			toSea: 'от морето',
			metaSea: (d) => `До морето ${d}.`,
			ogAlt: (t) => `${t}: 3D макет на комплекса до морето и снимки на апартамента`,
			back: '← Цялото крайбрежие',
			demo: 'Демо обект, условни данни',
			fSea: 'До морето',
			beachSub: (min, direct) => `плаж: ${min} мин пеша ${direct ? 'през комплекса' : 'по улиците'}`,
			fPrice: 'Цена',
			perM2: (v) => `${v} на м²`,
			fArea: 'Площ',
			fRooms: 'Стаи',
			bed: { one: 'спалня', other: 'спални' },
			fFloor: 'Етаж',
			fBuilt: 'Година на строеж',
			fFee: 'Такса поддръжка',
			perYear: (v) => `${v} на година`,
			fAirport: 'До летището',
			wa: (t, pl, pr) => `Здравейте! Интересувам се от „${t}“ (${pl}${pr ? `, ${pr}` : ''}). Може ли да уговорим оглед?`,
			compass: ['С', 'СИ', 'И', 'ЮИ', 'Ю'],
			dirw: ['север', 'североизток', 'изток', 'югоизток', 'юг'],
			sunriseAria: 'Изгрев от терасата',
			sunriseH: 'Изгрев над морето',
			azimuth: 'азимут',
			month: 'Месец',
			rising: 'Слънцето изгрява…',
			watchSunrise: '▶ Вижте изгрева на макета',
			walk: 'Разходка до морето',
			toComplex: '← Към комплекса',
			terraceBtn: (n) => `Гледка от терасата · ${n} етаж`,
			sunDay: 'Слънцето през деня',
			byHour: 'сенките по часове',
			altitude: (d) => `височина ${d}°`,
			belowH: 'слънцето е под хоризонта',
			timeOfDay: 'Час от деня',
			noteConcept: 'Визуализация: истинският кадър от терасата е в центъра, останалото е дорисувано от невронна мрежа. Така ще изглежда панорама 360°, заснета от тази тераса. Плъзнете, за да се огледате.',
			noteDemo: (n) => `Гледка от ${n} етаж: в центъра е визуализация на гледката от терасата (демо), по краищата е модел по релефа и сградите от OpenStreetMap. При реален имот тук ще има истинска снимка.`,
			notePhoto: (n, note) => `Гледка от ${n} етаж: в центъра е истинска снимка от терасата (${note}), по краищата е модел по релефа и сградите от OpenStreetMap.`,
			noteModel: (n, sea) => `Гледка от ${n} етаж${sea ? ' към морето' : ''}: модел по релефа и сградите от OpenStreetMap, а не снимка.`,
			noteVideo: 'Истинската гледка можете да видите във видеото по-долу.',
			walkOf: (a, b) => `${a} м от ${b} · пеша до морето`,
			viewCap: 'Гледка от терасата · реален запис',
			more: 'Подробности',
			factsAria: 'Основното',
			factsFine: 'Разстояния по права линия, до бреговата линия по OpenStreetMap.',
			about: 'За имота',
			layout: 'Разпределение',
			photosAria: 'Снимки',
			photos: 'Снимки',
			vizNote: 'Визуализации, създадени от невронна мрежа, за да покажат как изглежда представянето. Това не са снимки на реален имот.',
			openPhoto: (k) => `Отворете снимка ${k}`,
			photoAlt: (t, k) => `${t}, снимка ${k}`,
			tour: 'Видеообиколка',
			watchTour: '▶ Гледайте обиколката',
			complex: 'Комплексът',
			openComplex: (k) => `Отворете снимка ${k} на комплекса`,
			complexAlt: (pl, k) => `${pl}, територията на комплекса, снимка ${k}`,
			nearby: 'Наблизо пеша',
			mapAlt: (t) => `3D макет: ${t} на картата, пътят до морето`,
			mapCap: 'Макет по релефа и OpenStreetMap: комплексът е маркиран, светлата линия показва пешеходния път до морето.',
			beach: 'Плаж',
			beachDirect: (min, straight, smin) => `≈ ${min} мин през територията на комплекса · ${straight} м по права линия; по улиците ${smin} мин`,
			beachStreets: (min, walk, straight) => `${min} мин · ${walk} м по улиците, ${straight} м по права линия`,
			nearFine: 'Пешеходните маршрути са по OpenStreetMap. Ресторантите и магазините в комплекса не са отбелязани на картата.',
			nearFineDirect: 'Пътят до плажа през комплекса също липсва на картата, затова времето до плажа е изчислено по права линия.',
			highlights: 'Предимства',
			costs: 'Колко струва покупката',
			climate: 'Морето по месеци',
			buying: 'Покупката',
			check1: 'Преди да платите каквото и да е, ще изискаме нотариалния акт на собственика и удостоверение за тежести',
			checkFee: (v) => `Ще проверим, че няма задължения към комплекса по таксата поддръжка (${v} на година)`,
			check2: 'Ще оформим ЛНЧ и банкова сметка, ако купувате от чужбина',
			check3: 'При нотариуса можете да подпишете лично или с пълномощно; с пълномощно не е нужно да пътувате',
			howTo: 'Как да купите имот в България →',
			leadH: 'Оглед или видеоразговор',
			leadP: 'Ще ви покажем апартамента на място или по видео и ще отговорим на въпросите ви за документите. Обикновено отговаряме в рамките на работния ден.',
			pdf: 'Карта на имота в PDF (на руски) · 3 страници, лесно се препраща →',
			sunUp: 'слънцето изгрява над морето',
			floorN: (n) => `${n} етаж`,
			terraceView: 'гледка от терасата',
			facing: (d) => `към ${d}`,
			seaward: 'към морето',
			doorToSea: (w) => `от вратата до морето · ${w} м пеша`,
			walkM: (a) => `${a} м · пеша до морето`,
			lbAria: (a, b) => `Снимка ${a} от ${b}`,
			close: 'Затвори',
			prev: 'Предишна',
			next: 'Следваща',
			viz: 'визуализация',
			book: 'Запишете се',
			bookOpt: ' за оглед'
		}
	};

	let { data } = $props();
	const p = $derived(data.property);
	// property text in the current language (p stays the raw Russian record: slug, numbers, LeadForm subject)
	const lp = $derived(localProp(p, lang()));
	const T = $derived(pick(DICT));
	const arrived = $derived(stage.phase === 'object' || !stage.webgl);
	const eur = (n) => F().eur(n);
	// same rounding as geo/math.js formatDistance, in the current language
	const dist = (m) => {
		const f = F();
		if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} ${f.m}`;
		const d = m < 10000 ? 1 : 0;
		return `${f.num(m / 1000, { minimumFractionDigits: d, maximumFractionDigits: d })} ${f.km}`;
	};
	const km1 = (m) => `${F().num(m / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${F().km}`;
	const walkDist = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} ${F().m}` : km1(m));
	const bedrooms = (n) => `${n} ${T.bed[new Intl.PluralRules(LOCALE[lang()]).select(n)] ?? T.bed.other}`;
	// floor is typed in Russian in the data ('3 из 7', '2 этаж'): use the translation if there is one, else swap the words
	const floorTxt = $derived(
		lp.floor !== p.floor || !p.floor || lang() === 'ru'
			? lp.floor
			: lang() === 'en'
				? p.floor.replace(/^(\d+) из (\d+)$/, '$1 of $2').replace(/^(\d+) этаж$/, 'floor $1')
				: p.floor.replace(' из ', ' от ').replace('этаж', 'етаж')
	);
	const monthLong = (i) => new Intl.DateTimeFormat(LOCALE[lang()], { month: 'long' }).format(new Date(2026, i, 15));
	// short month labels: Russian from the baked data, others: first three letters of the full name
	const monthShort = (i) => (lang() === 'ru' ? sun[i].m : monthLong(i).slice(0, 3));
	const price = $derived(p.price ? eur(p.price) : T.onRequest);
	const facts = $derived(
		[
			[T.fSea, dist(p.sea.meters), p.ctx?.beach ? T.beachSub(p.ctx.beach.min, p.ctx.beach.direct) : null],
			[T.fPrice, price, p.price && p.area ? T.perM2(eur(Math.round(p.price / p.area))) : null],
			[T.fArea, p.area ? `${p.area} ${F().m}²` : null],
			[T.fRooms, p.rooms ? `${p.rooms} · ${bedrooms(p.rooms - 1)}` : null],
			[T.fFloor, floorTxt],
			[T.fBuilt, p.year ? `${p.year}` : null],
			[T.fFee, p.fee ? T.perYear(eur(p.fee)) : null],
			[T.fAirport, `${dist(p.airport.meters)}, ${lp.airport.name}`]
		].filter((f) => f[1])
	);
	const photos = $derived(p.media?.photos ?? []);
	// apartment shots vs complex common areas (pool, garden): one lightbox, two blocks on the page
	const flat = $derived(photos.map((ph, i) => ({ ph, i })).filter((x) => x.ph.group !== 'complex'));
	const common = $derived(photos.map((ph, i) => ({ ph, i })).filter((x) => x.ph.group === 'complex'));
	const waText = $derived(T.wa(lp.title, lp.place, p.price ? eur(p.price) : ''));
	// transfer costs over the price: local tax 3 % (coastal municipalities) + notary 0.5–0.8 % + registry 0.1 % (verify with the notary)
	let open = $state(-1);
	$effect(() => {
		if (open >= 0) trackOnce('photos_open', { object: p.slug });
	});
	let tourOn = $state(false);
	function step(d) {
		open = (open + d + photos.length) % photos.length;
	}
	function onKey(e) {
		if (open < 0) return;
		if (e.key === 'Escape') open = -1;
		if (e.key === 'ArrowRight') step(1);
		if (e.key === 'ArrowLeft') step(-1);
	}
	let sx = 0;
	// sunrise from the terrace: real times/azimuths for this spot, month by month
	const sun = $derived(p.ctx?.sun ?? []);
	let month = $state(new Date().getMonth());
	// sunrise and the walk play as film scenes: the page steps away, title cards instead (?look=none: plain)
	let kino = $state(true);
	onMount(() => (kino = new URLSearchParams(location.search).get('look') !== 'none'));
	let atSea = $state(false);
	const cine = $derived(kino && (playing || walkT >= 0));
	// terrace: a held shot, not a timed one — the page steps back but the way out stays
	const terr = $derived(kino && viewOn);
	$effect(() => {
		stage.cine = cine || terr;
		return () => (stage.cine = false);
	});
	let playing = $state(false);
	const compass = (az) => T.compass[Math.round(az / 45)] ?? '';
	const dirWord = (az) => T.dirw[Math.round(az / 45)];
	// sun over the day: NOAA solar position for this spot, mid-month, Bulgarian local time (EET/EEST)
	let hour = $state(null);
	function sunAt(m, h) {
		const r = Math.PI / 180, tz = m >= 3 && m <= 9 ? 3 : 2;
		const doy = (Date.UTC(2026, m, 15) - Date.UTC(2026, 0, 0)) / 864e5;
		const ut = h - tz, g = ((2 * Math.PI) / 365) * (doy - 1 + (ut - 12) / 24);
		const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
		const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
		const ha = ((ut * 60 + eqt + 4 * p.lon) / 4 - 180) * r, la = p.lat * r;
		const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha)) / r;
		const az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / r + 540) % 360;
		return { el, az };
	}
	const hhmm = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
	// daylight look: open on a July afternoon (sun behind the viewer, the sea at its bluest)
	onMount(() => {
		if (['kino', 'none'].includes(new URLSearchParams(location.search).get('look'))) return;
		month = 6;
		hour = 15.5;
	});
	const sunNow = $derived(hour === null ? null : sunAt(month, hour));
	$effect(() => {
		if (!arrived || !sun.length || playing) return;
		if (sunNow) sceneRef.api?.objectSunAt(sunNow.az, sunNow.el);
		else sceneRef.api?.objectSun(sun[month].az);
	});
	// terrace view
	const floorN = $derived(parseInt(p.floor) || 2);
	let viewOn = $state(false);
	let viewBusy = $state(false);
	let photoOn = $state(false);
	// owner preview of a concept 360° panorama: /objects/<slug>?pano=360 (not linked anywhere, labelled as a visualisation)
	let concept = $state(false);
	// the side clip is hidden on phones (display:none still downloads an autoplay video): mount it only on wide screens, after arrival
	let wide = $state(false);
	onMount(() => (wide = !matchMedia('(max-width: 760px)').matches));
	onMount(() => (concept = new URLSearchParams(location.search).get('pano') === '360' && !!p.panoConcept));
	const panoUse = $derived(concept ? p.panoConcept : (p.pano ?? null));
	let conceptStarted = false;
	// fetch the terrace photo/panorama as soon as the page has arrived, so the dissolve never waits on the network
	$effect(() => {
		if (arrived && stage.ready && panoUse) sceneRef.api?.preloadPano?.(panoUse);
	});
	$effect(() => {
		if (concept && arrived && stage.ready && !conceptStarted) {
			conceptStarted = true;
			// wait for the detailed relief to settle, then take the owner up to the terrace
			Promise.resolve(sceneRef.api?.detailReady?.()).then(() => setTimeout(() => terrace(true), 600));
		}
	});
	async function terrace(on) {
		if (viewBusy) return;
		if (on && !concept) track('terrace_view', { object: p.slug });
		viewBusy = true;
		viewOn = on;
		if (!on) photoOn = false;
		const ok = await sceneRef.api?.terraceView(on, { floor: floorN, az: p.viewAz ?? null, pano: panoUse, onPhoto: (v) => {
				photoOn = v && viewOn;
				// the photo is a daytime shot: bring the model around it to midday so the edges match
				if (photoOn && (hour === null || hour < 9 || hour > 17)) hour = 13;
			} });
		if (on && ok === false) viewOn = false;
		viewBusy = false;
	}
	let walkT = $state(-1);
	async function walkToSea() {
		if (walkT >= 0) return;
		track('walk_to_sea', { object: p.slug });
		walkT = 0;
		atSea = false;
		await sceneRef.api?.walkToSea((k, s) => ((walkT = k), s === 'sea' && (atSea = true)));
		atSea = false;
		walkT = -1;
	}
	async function playSunrise() {
		if (playing) return;
		track('sunrise_play', { object: p.slug });
		hour = null;
		playing = true;
		await sceneRef.api?.objectSun(sun[month].az, { play: true });
		playing = false;
	}
	const jsonLd = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'RealEstateListing',
			name: lp.title,
			image: photos.slice(0, 6).map((ph) => `https://sea-estate.com${ph.src}`),
			...(p.price ? { offers: { '@type': 'Offer', price: p.price, priceCurrency: 'EUR' } } : {}),
			description: lp.description,
			inLanguage: LOCALE[lang()],
			url: `https://sea-estate.com${L(`/objects/${p.slug}`)}`,
			about: {
				'@type': 'Accommodation',
				name: lp.title,
				geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lon },
				...(p.area ? { floorSize: { '@type': 'QuantitativeValue', value: p.area, unitCode: 'MTK' } } : {}),
				...(p.rooms ? { numberOfRooms: p.rooms } : {}),
				address: { '@type': 'PostalAddress', addressLocality: lp.place, addressCountry: 'BG' }
			}
		})
	);

	let y = $state(0);
	let vh = $state(800);
	$effect(() => {
		stage.dim = Math.min(0.72, (y / vh) * 0.8);
		sceneRef.api?.setPaused(y > vh * 1.6);
	});
	$effect(() => () => {
		stage.dim = 0;
		sceneRef.api?.setPaused(false);
	});
</script>

<svelte:window bind:scrollY={y} bind:innerHeight={vh} onkeydown={onKey} />

<svelte:head>
	<title>{lp.title}, {dist(p.sea.meters)} {T.toSea} · Sea Estate</title>
	<meta name="description" content="{lp.title}, {lp.place}. {p.area ? `${p.area} ${F().m}², ` : ''}{price}. {lp.line} {T.metaSea(dist(p.sea.meters))}" />
	{#if p.noindex}<meta name="robots" content="noindex, nofollow" />{/if}
	<meta property="og:type" content="article" />
	<meta property="og:title" content="{lp.title}, {price}, {dist(p.sea.meters)} {T.toSea}" />
	<meta property="og:description" content="{lp.place}. {lp.line}" />
	<meta property="og:image" content="https://sea-estate.com/og/{p.slug}.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={T.ogAlt(lp.title)} />
	<meta name="twitter:image" content="https://sea-estate.com/og/{p.slug}.jpg" />
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<article class:cine class:terr>
	<section class="first" class:on={arrived} class:walking={walkT >= 0} class:viewing={viewOn}>
		<a class="link-quiet back" href={L('/poberezhe')}>{T.back}</a>
		<div class="head" data-avoid>
			{#if p.demo}<span class="demo-tag">{T.demo}</span>{/if}
			<p class="place">{lp.place}</p>
			<h1>{lp.title}</h1>
			<p class="line">{lp.line}</p>
			{#if p.price}<p class="price">{price}{#if p.area}<span> · {p.area} {F().m}²</span>{/if}</p>{/if}
		</div>
		{#if sun.length}
			<div class="sunrise" aria-label={T.sunriseAria} data-avoid>
				<p class="sr-h">{T.sunriseH} · <b>{sun[month].time}</b> <span>{monthShort(month)}, {T.azimuth} {Math.round(sun[month].az)}° {compass(sun[month].az)}</span></p>
				<div class="months" role="radiogroup" aria-label={T.month}>
					{#each sun as s, i}
						<button role="radio" aria-checked={i === month} class:act={i === month} onclick={() => (month = i)} style:--h="{Math.max(0, (8 * 60 - (+s.time.slice(0, 2) * 60 + +s.time.slice(3))) / 160)}">
							<i></i><span>{monthShort(i)}</span>
						</button>
					{/each}
				</div>
				<div class="acts">
					<button class="play-sun" onclick={playSunrise} disabled={playing || walkT >= 0}>{playing ? T.rising : T.watchSunrise}</button>
					{#if p.ctx?.beach}
						<button class="play-sun" onclick={walkToSea} disabled={walkT >= 0 || playing || viewOn}>{T.walk} · {p.ctx.beach.min} {F().min}</button>
					{/if}
					<button class="play-sun tbtn" onclick={() => terrace(!viewOn)} disabled={walkT >= 0 || playing || viewBusy}>{viewOn ? T.toComplex : T.terraceBtn(floorN)}</button>
				</div>
				<label class="day">
					<span>{T.sunDay} · <b>{hour === null ? T.byHour : hhmm(hour)}</b>{#if sunNow}<i> · {sunNow.el > 0 ? T.altitude(Math.round(sunNow.el)) : T.belowH}</i>{/if}</span>
					<input type="range" min="5" max="21" step="0.25" value={hour ?? 7} oninput={(e) => (hour = +e.currentTarget.value)} aria-label={T.timeOfDay} />
				</label>
			</div>
		{/if}
		{#if viewOn}
			<p class="viewnote">
				{#if photoOn}
					{#if concept}
						{T.noteConcept}
					{:else if p.demo}
						{T.noteDemo(floorN)}
					{:else}
						{T.notePhoto(floorN, lp.pano.note)}
					{/if}
				{:else}
					{T.noteModel(floorN, p.viewAz == null)}{#if !p.pano}{' '}{T.noteVideo}{/if}
				{/if}
			</p>
		{/if}
		{#if walkT >= 0 && p.ctx?.beach}
			<div class="walkhud" aria-live="polite">
				<b>{Math.floor((walkT * p.ctx.beach.min * 60) / 60)}:{String(Math.floor((walkT * p.ctx.beach.min * 60) % 60)).padStart(2, '0')}</b>
				<span>{T.walkOf(Math.round(walkT * p.ctx.beach.walk), p.ctx.beach.walk)}</span>
				<i style:scale="{walkT} 1"></i>
			</div>
		{/if}
		{#if p.media?.view}
			<figure class="view">
				{#if wide && arrived}
					<video src={p.media.view.src} poster={p.media.view.poster} autoplay muted loop playsinline preload="metadata"></video>
				{:else}
					<img class="vposter" src={p.media.view.poster} alt="" loading="lazy" />
				{/if}
				<figcaption>{T.viewCap}</figcaption>
			</figure>
		{/if}
		<a class="scroll" href="#details">{T.more} <span aria-hidden="true">↓</span></a>
	</section>

	<div class="sheet" id="details">
		<section class="facts" aria-label={T.factsAria}>
			<dl>
				{#each facts as [k, v, sub]}
					<div><dt>{k}</dt><dd>{v}{#if sub}<small>{sub}</small>{/if}</dd></div>
				{/each}
			</dl>
			<p class="fine">{T.factsFine}</p>
		</section>

		<section class="block">
			<h2>{T.about}</h2>
			<p class="lead">{lp.description}</p>
			{#if lp.layout}
				<ul class="near">
					{#each lp.layout as h}<li>{h}</li>{/each}
				</ul>
			{/if}
		</section>

		{#if p.plan}
			<section class="block planb">
				<h2>{T.layout}</h2>
				<FloorPlan plan={lp.plan} {photos} onOpen={(i) => (open = i)} />
			</section>
		{/if}

		{#if flat.length}
			<section class="gallery" aria-label={T.photosAria}>
				<h2>{T.photos} <span>{flat.length}</span></h2>
				{#if p.demo}<p class="viz">{T.vizNote}</p>{/if}
				<div class="grid">
					{#each flat as { ph, i }, k}
						<button class:wide={k === 0} onclick={() => (open = i)} aria-label={T.openPhoto(k + 1)}>
							<img src={k === 0 ? ph.src : ph.thumb} alt={T.photoAlt(lp.title, k + 1)} width={ph.w} height={ph.h} loading={k < 3 ? 'eager' : 'lazy'} decoding="async" />
						</button>
					{/each}
				</div>
			</section>
		{/if}

		{#if p.media?.tour}
			<section class="block">
				<h2>{T.tour}</h2>
				<div class="tour">
					{#if tourOn}
						<!-- svelte-ignore a11y_media_has_caption -->
						<video src={p.media.tour.src} poster={p.media.tour.poster} controls autoplay playsinline></video>
					{:else}
						<button class="play" onclick={() => ((tourOn = true), track('tour_play', { object: p.slug }))} style:background-image="url({p.media.tour.poster})">
							<span>{T.watchTour}{#if p.media.tour.dur} · {Math.floor(p.media.tour.dur / 60)}:{String(p.media.tour.dur % 60).padStart(2, '0')}{/if}</span>
						</button>
					{/if}
				</div>
			</section>
		{/if}

		{#if p.complex}
			<section class="block">
				<h2>{T.complex}</h2>
				{#if common.length}
					<div class="cgrid">
						{#each common as { ph, i }, k}
							<button class:wide={k === 0} onclick={() => (open = i)} aria-label={T.openComplex(k + 1)}>
								<img src={k === 0 ? ph.src : ph.thumb} alt={T.complexAlt(lp.place, k + 1)} width={ph.w} height={ph.h} loading="lazy" decoding="async" />
							</button>
						{/each}
					</div>
				{/if}
				<ul class="chips">
					{#each lp.complex as h}<li>{h}</li>{/each}
				</ul>
				{#if lp.features}
					<ul class="chips quiet">
						{#each lp.features as h}<li>{h}</li>{/each}
					</ul>
				{/if}
			</section>
		{/if}

		{#if p.ctx?.pois?.length}
			<section class="block">
				<h2>{T.nearby}</h2>
				<figure class="where">
					<img src="/objects/{p.slug}/print/map.jpg" alt={T.mapAlt(lp.title)} loading="lazy" width="1200" height="630" />
					<figcaption>{T.mapCap}</figcaption>
				</figure>
				<ul class="near walk">
					{#if p.ctx.beach?.direct}<li><span>{T.beach}</span><em>{T.beachDirect(p.ctx.beach.min, p.ctx.beach.straight, p.ctx.beach.streets.min)}</em></li>{:else if p.ctx.beach}<li><span>{T.beach}</span><em>{T.beachStreets(p.ctx.beach.min, p.ctx.beach.walk, p.ctx.beach.straight)}</em></li>{/if}
					{#each p.ctx.pois.filter((q) => q.kind !== 'Ресторан') as q}
						<li><span>{placeName(q.kind, lang())}</span><em>{q.min} {F().min} · {walkDist(q.walk)}</em></li>
					{/each}
					{#if p.ctx.centre}<li><span>{placeName(p.ctx.centre.name, lang())}</span><em>{p.ctx.centre.min} {F().min} · {km1(p.ctx.centre.walk)}</em></li>{/if}
				</ul>
				<p class="fine">{T.nearFine}{#if p.ctx.beach?.direct}{' '}{T.nearFineDirect}{/if}</p>
			</section>
		{/if}

		<section class="block">
			<h2>{T.highlights}</h2>
			<ul class="near">
				{#each lp.highlights as h}<li>{h}</li>{/each}
			</ul>
		</section>

		{#if p.price}
			<section class="block">
				<h2>{T.costs}</h2>
				<BuyCosts price={p.price} place={p.place} fee={p.fee} commission={p.highlights?.some((h) => /без комисси/i.test(h)) ? 0 : (p.commission ?? 0)} />
			</section>
		{/if}

		{#if p.ctx?.climate}
			<section class="block">
				<h2>{T.climate}</h2>
				<Climate climate={p.ctx.climate} src={p.ctx.climateSrc} />
			</section>
		{/if}

		<section class="block">
			<h2>{T.buying}</h2>
			<ul class="near">
				<li>{T.check1}</li>
				{#if p.fee}<li>{T.checkFee(eur(p.fee))}</li>{/if}
				<li>{T.check2}</li>
				<li>{T.check3}</li>
			</ul>
			<a class="link-quiet" href={L('/kak-kupit')}>{T.howTo}</a>
		</section>

		<section class="block" id="video">
			<h2>{pick({ ru: 'Показ по видео', en: 'Video viewing', bg: 'Оглед по видео' })}</h2>
			<VideoCall where="object" items={[{ slug: p.slug, label: lp.title, title: lp.title, ru: p.title }]} />
		</section>

		<section class="block" id="lead">
			<h2>{T.leadH}</h2>
			<div class="leadbox">
				<p class="lead">{T.leadP}</p>
				<LeadForm subject={p.title} ask={['visit', 'purpose']} waText={waText} />
			</div>
			{#if p.pdf}
				<a class="link-quiet pdfdl" href={p.pdf} download onclick={() => track('pdf_download', { object: p.slug })}>{T.pdf}</a>
			{/if}
		</section>
	</div>
</article>

{#if kino && playing}
	<div class="titlecard" aria-hidden="true">
		<b>{sun[month]?.time}</b>
		<span><em>{monthLong(month)}</em><i class="sep"> · </i>{T.sunUp}</span>
	</div>
{:else if terr}
	{#key viewOn}
		<div class="titlecard up" aria-hidden="true">
			<b>{T.floorN(floorN)}</b>
			<span>{T.terraceView}<i class="sep"> · </i><em>{p.viewAz != null && dirWord(p.viewAz) ? T.facing(dirWord(p.viewAz)) : T.seaward}</em></span>
		</div>
	{/key}
{:else if kino && walkT >= 0 && p.ctx?.beach}
	{#if atSea}
		<div class="titlecard sea" aria-live="polite">
			<b>{p.ctx.beach.min} {F().min}</b>
			<span>{T.doorToSea(p.ctx.beach.walk)}</span>
		</div>
	{:else}
		<div class="walkcard" aria-live="polite">
			<b>{Math.floor((walkT * p.ctx.beach.min * 60) / 60)}:{String(Math.floor((walkT * p.ctx.beach.min * 60) % 60)).padStart(2, '0')}</b>
			<span>{T.walkM(Math.round(walkT * p.ctx.beach.walk))}</span>
			<i style:scale="{walkT} 1"></i>
		</div>
	{/if}
{/if}

{#if open >= 0}
	<div
		class="lightbox"
		role="dialog"
		aria-modal="true"
		aria-label={T.lbAria(open + 1, photos.length)}
		ontouchstart={(e) => (sx = e.touches[0].clientX)}
		ontouchend={(e) => {
			const dx = e.changedTouches[0].clientX - sx;
			if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
		}}
	>
		<button class="bg" aria-label={T.close} onclick={() => (open = -1)}></button>
		<img src={photos[open].src} alt={T.photoAlt(lp.title, open + 1)} />
		<button class="nav prev" aria-label={T.prev} onclick={() => step(-1)}>←</button>
		<button class="nav next" aria-label={T.next} onclick={() => step(1)}>→</button>
		<button class="x" aria-label={T.close} onclick={() => (open = -1)}>✕</button>
		<span class="cnt">{open + 1} / {photos.length}{#if p.demo} · {T.viz}{/if}</span>
	</div>
{/if}

<div class="sticky" class:cine={cine || terr}>
	<Messengers compact text={waText} where="sticky {p.slug}" />
	<a class="cta" href="#lead"><span>{T.book}<span class="opt">{T.bookOpt}</span></span><span class="arr">→</span></a>
</div>

<style>
	.first.viewing {
		touch-action: pan-y; /* horizontal swipes turn the 360° view, vertical ones still scroll */
	}
	.first {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding: 96px var(--gutter) 56px;
		position: relative;
	}
	.back {
		position: absolute;
		top: 84px;
		left: var(--gutter);
	}
	/* demo object: the marking must be impossible to miss */
	.demo-tag {
		display: inline-block;
		align-self: flex-start;
		justify-self: start;
		margin-bottom: 14px;
		padding: 5px 10px;
		border: 1px solid var(--accent);
		border-radius: 3px;
		background: rgba(3, 9, 13, 0.6);
		color: var(--accent);
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.head {
		max-width: 680px;
		display: grid;
		gap: 12px;
		justify-items: start;
		opacity: 0;
		translate: 0 24px;
		transition:
			opacity 0.9s var(--ease),
			translate 1.1s var(--ease);
	}
	.first.on .head {
		opacity: 1;
		translate: 0 0;
	}
	.first.viewing .head,
	.first.viewing .view,
	.first.viewing .scroll {
		opacity: 0 !important;
		transition: opacity 0.6s;
	}
	.day {
		display: grid;
		gap: 4px;
		width: min(100%, 380px);
		font-size: 12px;
		color: var(--muted);
		pointer-events: auto;
	}
	.day b {
		font-weight: 400;
		color: #ffd29a;
		font-variant-numeric: tabular-nums;
	}
	.day i {
		font-style: normal;
	}
	.day input {
		width: 100%;
		accent-color: #ffd29a;
	}
	.viewnote {
		position: fixed;
		left: 50%;
		bottom: 30px;
		translate: -50% 0;
		z-index: 12;
		max-width: min(560px, calc(100vw - 32px));
		padding: 10px 16px;
		font-size: 12px;
		color: var(--muted);
		text-align: center;
		background: rgba(3, 9, 13, 0.55);
		backdrop-filter: blur(8px);
		border: 1px solid var(--line);
	}
	.first.walking .head,
	.first.walking .sunrise,
	.first.walking .scroll,
	.first.walking .view {
		opacity: 0 !important;
		transition: opacity 0.6s;
	}
	.place {
		color: var(--accent);
		font-size: 14px;
	}
	h1 {
		font-size: clamp(40px, 6vw, 88px);
		font-weight: 500;
		line-height: 0.95;
		letter-spacing: -0.045em;
		text-wrap: balance;
	}
	.line {
		font-size: 18px;
		color: var(--muted);
		max-width: 460px;
	}
	.scroll {
		margin-top: 32px;
		font-size: 13px;
		color: var(--muted);
		text-decoration: none;
		align-self: flex-start;
	}
	.where {
		margin: 0 0 18px;
	}
	.where img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 1200 / 630;
		object-fit: cover;
		border: 1px solid var(--line);
	}
	.where figcaption {
		margin-top: 6px;
		font-size: 12px;
		color: var(--muted);
	}
	.sheet {
		background: linear-gradient(180deg, rgba(6, 19, 26, 0.86), var(--sheet) 240px);
		backdrop-filter: blur(10px);
		border-top: 1px solid var(--line);
		padding: 56px var(--gutter) 140px;
		display: grid;
		gap: 72px;
	}
	.sheet > section {
		max-width: 1080px;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		border-top: 1px solid var(--line);
	}
	dl div {
		padding: 16px 16px 16px 0;
		border-bottom: 1px solid var(--line);
	}
	dt {
		font-size: 12px;
		color: var(--muted);
	}
	dd {
		margin-top: 4px;
		font-size: 19px;
		font-variant-numeric: tabular-nums;
	}
	dl div:first-child dd {
		color: var(--accent);
	}
	.fine {
		margin-top: 10px;
		font-size: 12px;
		color: var(--muted);
	}
	.block {
		display: grid;
		grid-template-columns: minmax(140px, 260px) minmax(0, 640px);
		gap: 16px 40px;
		align-items: start;
	}
	.block > :not(h2) {
		grid-column: 2;
	}
	h2 {
		font-size: 14px;
		font-weight: 400;
		color: var(--muted);
		padding-top: 4px;
	}
	.leadbox {
		display: grid;
		gap: 24px;
	}
	.lead {
		font-size: 20px;
		line-height: 1.5;
		letter-spacing: -0.01em;
		text-wrap: pretty;
	}
	.price {
		font-size: 22px;
		font-variant-numeric: tabular-nums;
	}
	.price span {
		color: var(--muted);
	}
	.sunrise {
		margin-top: 22px;
		display: grid;
		gap: 10px;
		justify-items: start;
		opacity: 0;
		transition: opacity 0.9s 0.6s var(--ease);
	}
	.first.on .sunrise {
		opacity: 1;
	}
	.sr-h {
		font-size: 14px;
		color: var(--muted);
	}
	.sr-h b {
		font-weight: 400;
		font-size: 20px;
		color: #ffd29a;
		font-variant-numeric: tabular-nums;
	}
	.sr-h span {
		font-size: 12px;
	}
	.months {
		display: flex;
		gap: 3px;
		align-items: flex-end;
	}
	.months button {
		display: grid;
		justify-items: center;
		gap: 4px;
		width: 30px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: 10px;
		cursor: pointer;
	}
	.months i {
		width: 4px;
		height: calc(8px + var(--h) * 26px);
		border-radius: 2px;
		background: rgba(255, 210, 154, 0.35);
		transition: background 0.3s;
	}
	.months button.act {
		color: var(--ink);
	}
	.months button.act i,
	.months button:hover i {
		background: #ffd29a;
		box-shadow: 0 0 10px rgba(255, 190, 120, 0.7);
	}
	.play-sun {
		pointer-events: auto;
		padding: 9px 14px;
		border: 1px solid rgba(255, 210, 154, 0.5);
		background: rgba(3, 9, 13, 0.45);
		backdrop-filter: blur(6px);
		color: var(--ink);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}
	.play-sun:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.walkhud {
		position: fixed;
		left: 50%;
		bottom: 36px;
		translate: -50% 0;
		z-index: 12;
		display: grid;
		justify-items: center;
		gap: 4px;
		padding: 12px 22px 14px;
		background: rgba(3, 9, 13, 0.55);
		backdrop-filter: blur(8px);
		border: 1px solid var(--line);
		text-shadow: 0 1px 10px rgba(0, 0, 0, 0.7);
		overflow: hidden;
	}
	.walkhud b {
		font-weight: 400;
		font-size: 34px;
		font-variant-numeric: tabular-nums;
		color: #ffd29a;
	}
	.walkhud span {
		font-size: 12px;
		color: var(--muted);
	}
	.walkhud i {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 2px;
		background: #ffd29a;
		transform-origin: left;
	}
	@media (min-width: 761px) {
		.planb {
			grid-template-columns: minmax(140px, 260px) minmax(0, 900px);
		}
	}
	.near.walk li {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	.near.walk em {
		font-style: normal;
		color: var(--muted);
		font-size: 14px;
		text-align: right;
	}
	.view {
		position: absolute;
		right: var(--gutter);
		bottom: 56px;
		width: min(220px, 26vw);
		margin: 0;
		opacity: 0;
		translate: 0 24px;
		transition:
			opacity 0.9s 0.3s var(--ease),
			translate 1.1s 0.3s var(--ease);
	}
	.first.on .view {
		opacity: 1;
		translate: 0 0;
	}
	.view video,
	.view .vposter {
		width: 100%;
		aspect-ratio: 9 / 13;
		object-fit: cover;
		display: block;
		border: 1px solid var(--line);
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
	}
	.view figcaption {
		margin-top: 8px;
		font-size: 12px;
		color: var(--muted);
	}
	dl small {
		display: block;
		margin-top: 2px;
		font-variant-numeric: normal;
		font-size: 12px;
		color: var(--muted);
	}
	.gallery {
		max-width: 1280px !important;
	}
	.gallery h2 span {
		margin-left: 6px;
		opacity: 0.6;
	}
	.grid {
		margin-top: 16px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
		grid-auto-flow: dense;
		gap: 8px;
	}
	.grid button {
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
		overflow: hidden;
		aspect-ratio: 3 / 4;
	}
	.grid button.wide {
		grid-column: span 2;
		grid-row: span 2;
	}
	.grid img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: scale 0.6s var(--ease);
	}
	.grid button:hover img {
		scale: 1.04;
	}
	/* complex common areas: a compact strip of the same tiles */
	.cgrid {
		margin-bottom: 18px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
		grid-auto-flow: dense;
		gap: 6px;
	}
	.cgrid button {
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
		overflow: hidden;
		aspect-ratio: 3 / 4;
	}
	.cgrid button.wide {
		grid-column: span 2;
		grid-row: span 2;
	}
	.cgrid img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: scale 0.6s var(--ease);
	}
	.cgrid button:hover img {
		scale: 1.04;
	}
	.tour {
		max-width: 420px;
	}
	.tour video,
	.play {
		width: 100%;
		aspect-ratio: 9 / 16;
		display: block;
		background: #000 center / cover;
		border: 1px solid var(--line);
	}
	.play {
		position: relative;
		cursor: pointer;
		color: var(--ink);
		font: inherit;
	}
	.play span {
		position: absolute;
		left: 50%;
		top: 50%;
		translate: -50% -50%;
		white-space: nowrap;
		padding: 12px 18px;
		border: 1px solid var(--accent);
		background: rgba(3, 9, 13, 0.6);
		backdrop-filter: blur(6px);
		font-size: 14px;
	}
	.chips {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chips li {
		padding: 8px 14px;
		border: 1px solid var(--line);
		border-radius: 999px;
		font-size: 15px;
	}
	.chips.quiet li {
		font-size: 13px;
		color: var(--muted);
	}
	.lightbox {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: grid;
		place-items: center;
		background: rgba(2, 6, 9, 0.94);
	}
	.lightbox .bg {
		position: absolute;
		inset: 0;
		border: 0;
		background: none;
		cursor: zoom-out;
	}
	.lightbox img {
		position: relative;
		max-width: 92vw;
		max-height: 88vh;
		object-fit: contain;
		pointer-events: none;
	}
	.lightbox .nav,
	.lightbox .x {
		position: absolute;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		border: 1px solid var(--line);
		background: rgba(3, 9, 13, 0.6);
		color: var(--ink);
		font-size: 18px;
		cursor: pointer;
	}
	.lightbox .prev {
		left: var(--gutter);
	}
	.lightbox .next {
		right: var(--gutter);
	}
	.lightbox .x {
		top: 20px;
		right: var(--gutter);
	}
	.lightbox .cnt {
		position: absolute;
		bottom: 22px;
		font-size: 13px;
		color: var(--muted);
	}
	.near {
		list-style: none;
		border-top: 1px solid var(--line);
	}
	.near li {
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
		font-size: 17px;
	}
	.sticky {
		position: fixed;
		right: var(--gutter);
		bottom: 20px;
		z-index: 15;
		display: flex;
		align-items: center;
		gap: 10px;
	}
	@media (max-width: 760px) {
		/* phones: the first screen is the 3D object itself (upper half) with a compact title under it;
		   the sunrise chart and the film buttons follow on scroll, over the still-visible scene */
		.first {
			display: grid;
			grid-template-rows: 100svh auto;
			align-content: start;
			padding-top: 0;
			padding-bottom: 72px;
		}
		.first > .head,
		.first > .scroll {
			grid-row: 1;
			grid-column: 1;
			align-self: end;
		}
		.first > .head {
			margin-bottom: 92px; /* clears the fixed messengers + «Записаться» bar */
			gap: 8px;
		}
		.first > .scroll {
			display: none; /* the fixed bar sits there; the page scrolls naturally */
		}
		.first > .sunrise,
		.first > .view {
			grid-row: 2;
			grid-column: 1;
		}
		h1 {
			font-size: clamp(32px, 9.4vw, 40px);
		}
		.line {
			font-size: 16px;
		}
		/* phones: the object sits above the text — a soft scrim from mid-screen keeps the title readable */
		.first::before {
			content: '';
			position: absolute;
			inset: 0;
			pointer-events: none;
			background: linear-gradient(to bottom, transparent 0, transparent 44svh, rgba(4, 10, 14, 0.62) 64svh, rgba(4, 10, 14, 0.88) 92svh, rgba(4, 10, 14, 0.9) 100%);
			transition: opacity 0.8s var(--ease);
		}
		.first.walking::before,
		.first.viewing::before {
			opacity: 0;
		}
		.first > * {
			position: relative;
		}
		.first > .back {
			position: absolute;
		}
		.line {
			text-shadow: 0 1px 12px rgba(0, 0, 0, 0.6);
		}
		.block {
			grid-template-columns: 1fr;
		}
		.months button {
			width: 24px;
		}
		.viewnote {
			top: 64px;
			bottom: auto;
			width: calc(100vw - 32px);
			font-size: 11px;
		}
		.walkhud {
			bottom: 92px;
			width: max-content;
			max-width: calc(100vw - 2 * var(--gutter));
		}
		.sunrise {
			margin-top: 14px;
		}
		.view {
			display: none; /* the clip is in the tour below; on phones the map needs this space */
		}
		.view figcaption {
			font-size: 10px;
		}
		.grid {
			grid-template-columns: repeat(2, 1fr);
			gap: 6px;
		}
		.lightbox .nav {
			bottom: 16px;
		}
		.lightbox .prev {
			left: 16px;
		}
		.lightbox .next {
			right: 16px;
		}
		.block > :not(h2) {
			grid-column: 1;
		}
		.sticky {
			left: var(--gutter);
			bottom: max(12px, env(safe-area-inset-bottom));
		}
		/* one row on every phone: messengers + a CTA that takes the rest of the width */
		.sticky :global(.cta) {
			flex: 1;
			min-width: 0;
			gap: 10px;
			padding: 14px 16px;
			white-space: nowrap;
		}
		.sticky :global(.cta span:first-child) {
			overflow: hidden;
			text-overflow: ellipsis;
		}
	}
	@media (max-width: 380px) {
		.sticky .opt {
			display: none; /* «Записаться» alone fits narrow phones without an ellipsis */
		}
	}
	@media (max-width: 760px) {
		.lead {
			font-size: 18px;
		}
	}
	.pdfdl {
		display: inline-block;
		margin-top: 22px;
	}
	article {
		transition: opacity 1s var(--ease);
	}
	article.cine {
		opacity: 0;
		pointer-events: none;
	}
	.titlecard {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 24vh;
		z-index: 30;
		display: grid;
		justify-items: center;
		gap: 10px;
		color: #f4ece0;
		text-shadow: 0 2px 24px rgba(0, 0, 0, 0.6);
		animation: tc 9s var(--ease) both;
		pointer-events: none;
	}
	.titlecard b {
		font-size: clamp(44px, 6vw, 88px);
		font-weight: 300;
		letter-spacing: -0.03em;
		font-variant-numeric: tabular-nums;
	}
	.titlecard span {
		font-size: 13px;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		opacity: 0.8;
	}
	@keyframes tc {
		0%, 25% { opacity: 0; translate: 0 10px; }
		38%, 85% { opacity: 1; translate: 0 0; }
		100% { opacity: 0; }
	}
	.titlecard.sea {
		animation-duration: 4.2s;
	}
	.walkcard {
		position: fixed;
		left: 50%;
		bottom: calc(var(--bars, 11vh) + 28px);
		translate: -50% 0;
		z-index: 30;
		display: grid;
		justify-items: center;
		gap: 6px;
		color: #f4ece0;
		text-shadow: 0 2px 18px rgba(0, 0, 0, 0.7);
		pointer-events: none;
		white-space: nowrap;
		animation: wc 1.2s var(--ease) 1.6s both;
	}
	.walkcard b {
		font-size: clamp(30px, 3.4vw, 46px);
		font-weight: 300;
		font-variant-numeric: tabular-nums;
	}
	.walkcard span {
		font-size: 12px;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		opacity: 0.8;
	}
	.walkcard i {
		display: block;
		width: 180px;
		height: 1px;
		background: #ffc77a;
		transform-origin: left;
	}
	@keyframes wc {
		from { opacity: 0; }
		to { opacity: 1; }
	}
	@media (max-width: 760px) {
		.walkcard {
			--bars: 7vh;
		}
		.titlecard {
			bottom: 20vh;
			padding: 0 20px;
			text-align: center;
		}
	}
	.sticky {
		transition: opacity 0.9s var(--ease);
	}
	.sticky.cine {
		opacity: 0;
		pointer-events: none;
	}
	.titlecard em,
	.titlecard .sep {
		font-style: normal;
	}
	@media (max-width: 760px) {
		.titlecard span {
			letter-spacing: 0.16em;
		}
		.titlecard em {
			display: block;
			margin-bottom: 4px;
		}
		.titlecard .sep {
			display: none;
		}
	}
	/* terrace: only the way back and the caption stay */
	article.terr .back,
	article.terr .sr-h,
	article.terr .months,
	article.terr .day,
	article.terr .play-sun:not(.tbtn) {
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.6s;
	}
	article.terr .viewnote {
		max-width: 640px;
		color: rgba(244, 236, 224, 0.75);
	}
	/* terrace: the way back sits low, the title goes up into the sky */
	.titlecard.up {
		bottom: auto;
		top: 21vh;
	}
	@media (max-width: 760px) {
		.titlecard.up {
			top: auto;
			bottom: 11vh;
		}
	}
	.viz {
		margin: -6px 0 14px;
		font-size: 13px;
		color: var(--muted);
	}
</style>
