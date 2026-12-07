// Объекты. Данные — из объявления и от владельца; медиа запекаются tools/bake_object_media.py.
// Поля «до моря» и «до аэропорта» считаются автоматически по береговой линии OSM (см. src/lib/server/objects.js).

/**
 * @typedef {Object} Property
 * @property {string} slug
 * @property {boolean} demo      пометка «демо-объект» на всех экранах
 * @property {string} title
 * @property {string} place      город / курорт
 * @property {string} type
 * @property {number} lat
 * @property {number} lon
 * @property {number|null} price  EUR; null = по запросу
 * @property {number|null} area   м²
 * @property {string|null} floor
 * @property {number|null} rooms
 * @property {string} line       одна сильная фраза объекта
 * @property {string} description
 * @property {number} mood       высота солнца в сцене объекта (рад): <0.05 закат/рассвет, ~0.2 день
 * @property {string[]} highlights
 * @property {number} [year]      год ввода в эксплуатацию
 * @property {number} [fee]       годовая такса поддержки, EUR
 * @property {string[]} [layout]  из чего состоит
 * @property {string[]} [complex] что есть в комплексе
 * @property {string[]} [features]
 * @property {string} [listing]   внешнее объявление-источник
 * @property {boolean} [beachDirect] к пляжу ведёт проход через территорию комплекса (со слов владельца):
 *           время до пляжа считается по прямой, маршрут по улицам остаётся справкой
 */

/** @type {Property[]} */
export const properties = [
	{
		slug: 'apartament-sunrise-obzor',
		demo: false,
		// terrace photo the 3D view dissolves into (now: a still stitched from the owner's video; later a 360° panorama)
		pano: { src: '/objects/apartament-sunrise-obzor/pano.jpg', type: 'flat', hfov: 46, horizon: 0.44, note: 'кадр из видео владельца' },
		// owner preview only (/objects/apartament-sunrise-obzor?pano=360): the real frame outpainted to 360° — a visualisation
		panoConcept: { src: '/objects/apartament-sunrise-obzor/pano360-concept.jpg', srcM: '/objects/apartament-sunrise-obzor/pano360-concept-m.jpg', type: 'equirect', note: 'визуализация' },
		title: 'Трёхкомнатный апартамент в Sunrise',
		place: 'Обзор',
		type: 'Апартамент',
		lat: 42.83763,
		lon: 27.87696,
		price: 116000,
		area: 92,
		floor: '3 из 7',
		rooms: 3,
		year: 2008,
		fee: 1000,
		line: 'Две спальни, большая терраса с видом на море и свой участок пляжа у комплекса.',
		description:
			'Просторный апартамент в большом курортном комплексе Обзора. Продаётся со всей мебелью и техникой: можно заезжать самому или сразу сдавать. Для владельцев и гостей можно докупить пакет «всё включено».',
		layout: [
			'Прихожая',
			'Гостиная с полностью оборудованной кухней',
			'Две спальни с выходом на большую террасу, частичный вид на море',
			'Две ванные, в одной есть ванна'
		],
		complex: ['Свой участок пляжа с шезлонгами', '4 бассейна', '2 ресторана', 'Озеро', 'Анимация', '2 магазина'],
		features: ['Кирпичный дом', 'Лифт', 'Парковка', 'Интернет', 'Охрана и видеонаблюдение', 'Контроль доступа'],
		mood: 0.12, // Sunrise: раннее утро, солнце уже над морем
		highlights: ['Свой участок пляжа с шезлонгами', 'Готов к сдаче: продаётся с мебелью и техникой', 'Без комиссии для покупателя'],
		// КОНЦЕПТ-схема по фото и описанию, не обмерный план: заменить, когда владелец пришлёт план.
		// x, y, w, h — метры; photos — индексы в media.photos.
		plan: {
			concept: true,
			rooms: [
				{ id: 'terrace', name: 'Терраса', x: 0, y: -1.8, w: 12, h: 1.8, photos: [8], open: true },
				{ id: 'bed1', name: 'Спальня', note: 'двуспальная кровать, выход на террасу', x: 0, y: 0, w: 4, h: 4, photos: [9, 10, 11, 12, 13] },
				{ id: 'bed2', name: 'Вторая спальня', note: 'диван-кровать, выход на террасу', x: 4, y: 0, w: 3.5, h: 4, photos: [5, 7] },
				{ id: 'living', name: 'Гостиная с кухней', note: 'полностью оборудованная кухня, обеденный стол', x: 7.5, y: 0, w: 4.5, h: 6.5, photos: [0, 1, 2, 3, 4, 6, 14] },
				{ id: 'hall', name: 'Прихожая', x: 4, y: 4, w: 3.5, h: 2.5, photos: [15] },
				{ id: 'wc', name: 'Санузел', note: 'душ', x: 2.2, y: 4, w: 1.8, h: 2.5, photos: [16] },
				{ id: 'bath', name: 'Ванная', note: 'с ванной', x: 0, y: 4, w: 2.2, h: 2.5, photos: [17] }
			]
		},
		beachDirect: true,
		listing: 'https://www.imot.bg/obiava-1c175924641161004-prodava-tristaen-apartament-oblast-burgas-gr-obzor-sunrise'
	},
	{
		slug: 'apartament-galeriya-obzor',
		demo: false,
		title: 'Двухкомнатный апартамент в «Галерии»',
		place: 'Обзор',
		type: 'Апартамент',
		lat: 42.813133,
		lon: 27.878215,
		price: 85000,
		area: 87,
		floor: '2 из 5',
		rooms: 2,
		year: 2012,
		line: 'Отдельная спальня, большая терраса из обеих комнат и тихий зелёный комплекс в десяти минутах от центра.',
		description:
			'Просторный двухкомнатный апартамент в спокойном зелёном комплексе Обзора. На ухоженной территории два бассейна, детская площадка, кафе, парковка, контроль доступа и видеонаблюдение. Прямо напротив магазин, который работает круглый год. Квартира продаётся с мебелью и техникой: в ней можно жить круглый год, отдыхать семьёй или сдавать её.',
		layout: [
			'Прихожая',
			'Просторная гостиная с кухонным уголком',
			'Отдельная спальня',
			'Гостевой санузел',
			'Ванная с ванной и туалетом, вход из спальни',
			'Отдельная гардеробная зона',
			'Большая терраса с выходом из обеих комнат'
		],
		complex: ['2 бассейна', 'Внутренний парк', 'Детская площадка', 'Кафе', 'Парковка', 'Контроль доступа и видеонаблюдение'],
		features: ['Кирпичный дом', 'Магазин напротив, круглый год', '10 минут пешком до центра'],
		mood: 0.12,
		highlights: ['Цена ниже 1 000 € за м²', 'Спокойный комплекс с парком и бассейнами', 'Без комиссии для покупателя'],
		// КОНЦЕПТ-схема по фото и описанию, не обмерный план.
		plan: {
			concept: true,
			rooms: [
				{ id: 'terrace', name: 'Терраса', x: 0, y: -1.8, w: 9.5, h: 1.8, photos: [16, 17], open: true },
				{ id: 'bed', name: 'Спальня', note: 'двуспальная кровать, выход на террасу', x: 0, y: 0, w: 4, h: 4.2, photos: [8, 9, 10, 11] },
				{ id: 'living', name: 'Гостиная с кухней', note: 'диван, обеденный стол, кухонный уголок, выход на террасу', x: 4, y: 0, w: 5.5, h: 5.5, photos: [0, 1, 2, 3, 4, 5, 6, 7] },
				{ id: 'wardrobe', name: 'Гардеробная', x: 0, y: 4.2, w: 1.8, h: 2.3, photos: [12] },
				{ id: 'bath', name: 'Ванная', note: 'с ванной, вход из спальни', x: 1.8, y: 4.2, w: 2.2, h: 2.3, photos: [13] },
				{ id: 'hall', name: 'Прихожая', note: 'стиральная машина', x: 5.8, y: 5.5, w: 3.7, h: 1.6, photos: [15] },
				{ id: 'wc', name: 'Гостевой санузел', x: 4, y: 5.5, w: 1.8, h: 1.6, photos: [14] }
			]
		},
		listing: 'https://www.imot.bg/obiava-1b179550629503790-prodava-dvustaen-apartament-oblast-burgas-gr-obzor-k-k-galeriya'
	}
];
