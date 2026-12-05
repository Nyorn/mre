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
 */

/** @type {Property[]} */
export const properties = [
	{
		slug: 'apartament-sunrise-obzor',
		demo: false,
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
		line: 'Две спальни, большая терраса с видом на море и собственный пляж комплекса.',
		description:
			'Просторный, полностью обставленный апартамент в одном из самых востребованных курортных комплексов Обзора. Продаётся со всей мебелью и техникой: можно заезжать самому или сразу сдавать. Для владельцев и гостей можно докупить пакет «всё включено».',
		layout: [
			'Прихожая',
			'Гостиная с полностью оборудованной кухней',
			'Две спальни с выходом на большую террасу, частичный вид на море',
			'Две ванные, в одной — ванна'
		],
		complex: ['Собственный пляж', '4 бассейна', '2 ресторана', 'Озеро', 'Анимация', '2 магазина'],
		features: ['Кирпичный дом', 'Лифт', 'Парковка', 'Интернет', 'Охрана и видеонаблюдение', 'Контроль доступа'],
		mood: 0.12, // Sunrise: раннее утро, солнце уже над морем
		highlights: ['Собственный пляж комплекса', 'Высокий доход от сдачи в сезон', 'Без комиссии для покупателя'],
		listing: 'https://www.imot.bg/obiava-1c175924641161004-prodava-tristaen-apartament-oblast-burgas-gr-obzor-sunrise'
	}
];
