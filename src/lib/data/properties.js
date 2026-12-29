// Объекты. Данные — из объявления и от владельца; медиа запекаются tools/bake_object_media.py.
// Поля «до моря» и «до аэропорта» считаются автоматически по береговой линии OSM (см. src/lib/server/objects.js).

/**
 * @typedef {Object} Property
 * @property {string} slug
 * @property {boolean} demo      пометка «демо-объект» на всех экранах
 * @property {boolean} [hidden]  не показывать на карте, в списках и sitemap (noindex); только по прямой ссылке
 * @property {string} title
 * @property {string} place      город / курорт
 * @property {string} [complexName] короткое имя комплекса для линейки на главной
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
		complexName: 'Sunrise',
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
		line: 'Две спальни, большая терраса с частичным видом на море и свой участок пляжа у комплекса.',
		description:
			'Просторный апартамент в большом курортном комплексе Обзора. Продаётся со всей мебелью и техникой: можно сразу жить самому или сдавать. Владельцы и гости могут докупить пакет «всё включено».',
		layout: [
			'Прихожая',
			'Гостиная с полностью оборудованной кухней',
			'Две спальни с выходом на большую террасу, частичный вид на море',
			'Две ванные, в одной есть ванна'
		],
		complex: ['Свой участок пляжа с шезлонгами', '4 бассейна', 'Биопруд с деревянными мостками', '2 ресторана', 'Анимация', '2 магазина'],
		features: ['Кирпичный дом', 'Лифт', 'Парковка', 'Интернет', 'Охрана и видеонаблюдение', 'Контроль доступа'],
		mood: 0.12, // Sunrise: раннее утро, солнце уже над морем
		highlights: ['Свой участок пляжа с шезлонгами', 'Готов к сдаче: продаётся с мебелью и техникой', 'Без комиссии для покупателя'],
		// КОНЦЕПТ-схема по фото и описанию, не обмерный план: заменить, когда владелец пришлёт план.
		// x, y, w, h — метры; photos — индексы в media.photos.
		plan: {
			concept: true,
			rooms: [
				{ id: 'terrace', name: 'Терраса', x: 0, y: -1.8, w: 12, h: 1.8, photos: [8], open: true },
				{ id: 'bed1', name: 'Спальня', note: 'двуспальная кровать, выход на террасу', x: 0, y: 0, w: 4, h: 4, photos: [9, 10, 11, 12] },
				{ id: 'bed2', name: 'Вторая спальня', note: 'диван-кровать, выход на террасу', x: 4, y: 0, w: 3.5, h: 4, photos: [13, 14, 15] },
				{ id: 'living', name: 'Гостиная с кухней', note: 'полностью оборудованная кухня, обеденный стол', x: 7.5, y: 0, w: 4.5, h: 6.5, photos: [0, 1, 2, 3, 4, 5, 6, 7] },
				{ id: 'hall', name: 'Прихожая', x: 4, y: 4, w: 3.5, h: 2.5, photos: [16, 17] },
				{ id: 'wc', name: 'Гостевой санузел', x: 2.2, y: 4, w: 1.8, h: 2.5, photos: [18] },
				{ id: 'bath', name: 'Ванная', note: 'ванна с душем', x: 0, y: 4, w: 2.2, h: 2.5, photos: [19, 20] }
			]
		},
		i18n: {
			en: {
				title: 'Two-bedroom apartment at Sunrise',
				type: 'Apartment',
				floor: '3 of 7',
				line: 'Two bedrooms, a large terrace with a partial sea view and the complex’s own section of beach.',
				description:
					'A spacious apartment in a large resort complex in Obzor. It is sold with all the furniture and appliances, so you can move in yourself or let it straight away. Owners and guests can add an all-inclusive package.',
				layout: ['Entrance hall', 'Living room with a fully equipped kitchen', 'Two bedrooms opening onto a large terrace, partial sea view', 'Two bathrooms, one with a bath'],
				complex: ['Own section of beach with sun loungers', '4 swimming pools', 'Natural pond with wooden walkways', '2 restaurants', 'Entertainment programme', '2 shops'],
				features: ['Brick building', 'Lift', 'Parking', 'Internet', 'Security and CCTV', 'Access control'],
				highlights: ['Own section of beach with sun loungers', 'Ready to let: sold with furniture and appliances', 'No commission for the buyer'],
				rooms: {
					terrace: { name: 'Terrace' },
					bed1: { name: 'Bedroom', note: 'double bed, opens onto the terrace' },
					bed2: { name: 'Second bedroom', note: 'sofa bed, opens onto the terrace' },
					living: { name: 'Living room with kitchen', note: 'fully equipped kitchen, dining table' },
					hall: { name: 'Entrance hall' },
					wc: { name: 'Guest WC' },
					bath: { name: 'Bathroom', note: 'bath with shower' }
				},
				panoNote: 'still from the owner’s video'
			},
			bg: {
				title: 'Тристаен апартамент в Sunrise',
				type: 'Апартамент',
				floor: '3 от 7',
				line: 'Две спални, голяма тераса с частичен изглед към морето и собствен участък от плажа към комплекса.',
				description:
					'Просторен апартамент в голям курортен комплекс в Обзор. Продава се с всички мебели и техника: можете веднага да живеете в него или да го отдавате под наем. Собствениците и гостите могат да закупят допълнително пакет „всичко включено“.',
				layout: ['Входно антре', 'Дневна с напълно оборудвана кухня', 'Две спални с излаз на голяма тераса, частичен изглед към морето', 'Две бани, едната с вана'],
				complex: ['Собствен участък от плажа с шезлонги', '4 басейна', 'Биоезеро с дървени мостчета', '2 ресторанта', 'Анимация', '2 магазина'],
				features: ['Тухлена сграда', 'Асансьор', 'Паркинг', 'Интернет', 'Охрана и видеонаблюдение', 'Контрол на достъпа'],
				highlights: ['Собствен участък от плажа с шезлонги', 'Готов за отдаване: продава се с мебели и техника', 'Без комисиона за купувача'],
				rooms: {
					terrace: { name: 'Тераса' },
					bed1: { name: 'Спалня', note: 'двойно легло, излаз на терасата' },
					bed2: { name: 'Втора спалня', note: 'разтегателен диван, излаз на терасата' },
					living: { name: 'Дневна с кухня', note: 'напълно оборудвана кухня, маса за хранене' },
					hall: { name: 'Входно антре' },
					wc: { name: 'Тоалетна за гости' },
					bath: { name: 'Баня', note: 'вана с душ' }
				},
				panoNote: 'кадър от видео на собственика'
			}
		},
		beachDirect: true,
		listing: 'https://www.imot.bg/obiava-1c175924641161004-prodava-tristaen-apartament-oblast-burgas-gr-obzor-sunrise'
	},
	{
		slug: 'apartament-galeriya-obzor',
		demo: false,
		title: 'Двухкомнатный апартамент в «Галерии»',
		complexName: '«Галерия»',
		place: 'Обзор',
		type: 'Апартамент',
		lat: 42.813133,
		lon: 27.878215,
		price: 85000,
		area: 87,
		floor: '2 из 5',
		rooms: 2,
		year: 2012,
		line: 'Отдельная спальня, большая терраса с выходом из обеих комнат и тихий зелёный комплекс в десяти минутах от центра.',
		description:
			'Просторный двухкомнатный апартамент в спокойном зелёном комплексе Обзора. На ухоженной территории два бассейна, детская площадка, кафе, парковка, контроль доступа и видеонаблюдение. Прямо напротив магазин, который работает круглый год. Квартира продаётся с мебелью и техникой: в ней можно жить постоянно, отдыхать семьёй или сдавать её.',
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
		i18n: {
			en: {
				title: 'One-bedroom apartment in Galeria',
				complexName: 'Galeria',
				type: 'Apartment',
				floor: '2 of 5',
				line: 'A separate bedroom, a large terrace reached from both rooms and a quiet, green complex ten minutes from the centre.',
				description:
					'A spacious one-bedroom apartment in a quiet, green complex in Obzor. The well-kept grounds have two swimming pools, a playground, a café, parking, access control and CCTV. Right across the road is a shop that is open all year. The apartment is sold with furniture and appliances: you can live here permanently, use it for family holidays or let it.',
				layout: ['Entrance hall', 'Spacious living room with a kitchenette', 'Separate bedroom', 'Guest WC', 'Bathroom with bath and toilet, entered from the bedroom', 'Separate dressing area', 'Large terrace reached from both rooms'],
				complex: ['2 swimming pools', 'Park inside the complex', 'Playground', 'Café', 'Parking', 'Access control and CCTV'],
				features: ['Brick building', 'Shop across the road, open all year', '10 minutes’ walk to the centre'],
				highlights: ['Under 1,000 € per m²', 'Quiet complex with a park and pools', 'No commission for the buyer'],
				rooms: {
					terrace: { name: 'Terrace' },
					bed: { name: 'Bedroom', note: 'double bed, opens onto the terrace' },
					living: { name: 'Living room with kitchen', note: 'sofa, dining table, kitchenette, opens onto the terrace' },
					wardrobe: { name: 'Dressing room' },
					bath: { name: 'Bathroom', note: 'with a bath, entered from the bedroom' },
					hall: { name: 'Entrance hall', note: 'washing machine' },
					wc: { name: 'Guest WC' }
				}
			},
			bg: {
				title: 'Двустаен апартамент в „Галерия“',
				complexName: '„Галерия“',
				type: 'Апартамент',
				floor: '2 от 5',
				line: 'Самостоятелна спалня, голяма тераса с излаз от двете стаи и тих зелен комплекс на десет минути от центъра.',
				description:
					'Просторен двустаен апартамент в спокоен зелен комплекс в Обзор. В поддържания двор има два басейна, детска площадка, кафене, паркинг, контрол на достъпа и видеонаблюдение. Точно отсреща има магазин, който работи целогодишно. Апартаментът се продава с мебели и техника: в него можете да живеете постоянно, да почивате със семейството си или да го отдавате под наем.',
				layout: ['Входно антре', 'Просторна дневна с кухненски бокс', 'Самостоятелна спалня', 'Тоалетна за гости', 'Баня с вана и тоалетна, вход от спалнята', 'Отделен гардеробен кът', 'Голяма тераса с излаз от двете стаи'],
				complex: ['2 басейна', 'Вътрешен парк', 'Детска площадка', 'Кафене', 'Паркинг', 'Контрол на достъпа и видеонаблюдение'],
				features: ['Тухлена сграда', 'Магазин отсреща, целогодишно', '10 минути пеша до центъра'],
				highlights: ['Цена под 1 000 € на м²', 'Спокоен комплекс с парк и басейни', 'Без комисиона за купувача'],
				rooms: {
					terrace: { name: 'Тераса' },
					bed: { name: 'Спалня', note: 'двойно легло, излаз на терасата' },
					living: { name: 'Дневна с кухня', note: 'диван, маса за хранене, кухненски бокс, излаз на терасата' },
					wardrobe: { name: 'Гардеробна' },
					bath: { name: 'Баня', note: 'с вана, вход от спалнята' },
					hall: { name: 'Входно антре', note: 'перална машина' },
					wc: { name: 'Тоалетна за гости' }
				}
			}
		},
		listing: 'https://www.imot.bg/obiava-1b179550629503790-prodava-dvustaen-apartament-oblast-burgas-gr-obzor-k-k-galeriya'
	},
	{
		// второй апартамент в том же комплексе «Галерия» (фото владелицы, декабрь 2026); цена и площадь — ждём от владелицы
		slug: 'apartament-galeriya-2-obzor',
		demo: false,
		title: 'Двухкомнатный с солнечной террасой в «Галерии»',
		complexName: '«Галерия»',
		place: 'Обзор',
		type: 'Апартамент',
		lat: 42.813133,
		lon: 27.878215,
		price: null,
		area: null,
		floor: '2-й этаж',
		rooms: 2,
		year: 2012,
		fee: 800,
		line: 'Светлый апартамент с отдельной спальней и большой террасой, на которую выходят обе комнаты. Полностью обставлен, до центра десять минут пешком.',
		description:
			'Просторный двухкомнатный апартамент в спокойном зелёном комплексе Обзора. На ухоженной территории два бассейна, детская площадка, кафе, парковка, контроль доступа и видеонаблюдение. Прямо напротив комплекса магазин, который работает круглый год. Квартира продаётся полностью обставленной и оборудованной: в ней можно жить постоянно, отдыхать семьёй или сдавать её.',
		layout: [
			'Прихожая',
			'Просторная гостиная с кухонным уголком',
			'Отдельная спальня',
			'Гостевой санузел',
			'Ванная с ванной и туалетом, вход из спальни',
			'Отдельная гардеробная зона',
			'Большая терраса с выходом из обеих комнат'
		],
		complex: ['2 бассейна', 'Озеленённая территория', 'Детская площадка', 'Кафе', 'Парковка', 'Контроль доступа и видеонаблюдение'],
		features: ['Полностью обставлен и оборудован', 'Магазин напротив, круглый год', '10 минут пешком до центра'],
		mood: 0.12,
		highlights: ['Готов к заселению или сдаче', 'Спокойный комплекс с бассейнами', 'Без комиссии для покупателя'],
		// КОНЦЕПТ-схема по фото и описанию, не обмерный план.
		plan: {
			concept: true,
			rooms: [
				{ id: 'terrace', name: 'Терраса', x: 0, y: -1.8, w: 9.5, h: 1.8, photos: [9, 10], open: true },
				{ id: 'bed', name: 'Спальня', note: 'двуспальная кровать, выход на террасу', x: 0, y: 0, w: 4, h: 4.2, photos: [5, 6, 7] },
				{ id: 'living', name: 'Гостиная с кухней', note: 'диван, обеденный стол, кухонный уголок, выход на террасу', x: 4, y: 0, w: 5.5, h: 5.5, photos: [0, 1, 2, 3, 4] },
				{ id: 'wardrobe', name: 'Гардеробная', x: 0, y: 4.2, w: 1.8, h: 2.3, photos: [] },
				{ id: 'bath', name: 'Ванная', note: 'с ванной, вход из спальни', x: 1.8, y: 4.2, w: 2.2, h: 2.3, photos: [] },
				{ id: 'hall', name: 'Прихожая', x: 5.8, y: 5.5, w: 3.7, h: 1.6, photos: [8] },
				{ id: 'wc', name: 'Гостевой санузел', x: 4, y: 5.5, w: 1.8, h: 1.6, photos: [] }
			]
		},
		i18n: {
			en: {
				title: 'One-bedroom apartment with a sunny terrace in Galeria',
				complexName: 'Galeria',
				type: 'Apartment',
				floor: '2nd floor',
				line: 'A bright apartment with a separate bedroom and a large terrace that both rooms open onto. Fully furnished, ten minutes’ walk to the centre.',
				description:
					'A spacious one-bedroom apartment in a quiet, green complex in Obzor. The well-kept grounds have two swimming pools, a playground, a café, parking, access control and CCTV. Right across from the complex is a shop that is open all year. The apartment is sold fully furnished and equipped: you can live here permanently, use it for family holidays or let it.',
				layout: ['Entrance hall', 'Spacious living room with a kitchenette', 'Separate bedroom', 'Guest WC', 'Bathroom with bath and toilet, entered from the bedroom', 'Separate dressing area', 'Large terrace reached from both rooms'],
				complex: ['2 swimming pools', 'Landscaped grounds', 'Playground', 'Café', 'Parking', 'Access control and CCTV'],
				features: ['Fully furnished and equipped', 'Shop across the road, open all year', '10 minutes’ walk to the centre'],
				highlights: ['Ready to move in or let', 'Quiet complex with pools', 'No commission for the buyer'],
				rooms: {
					terrace: { name: 'Terrace' },
					bed: { name: 'Bedroom', note: 'double bed, opens onto the terrace' },
					living: { name: 'Living room with kitchen', note: 'sofa, dining table, kitchenette, opens onto the terrace' },
					wardrobe: { name: 'Dressing room' },
					bath: { name: 'Bathroom', note: 'with a bath, entered from the bedroom' },
					hall: { name: 'Entrance hall' },
					wc: { name: 'Guest WC' }
				}
			},
			bg: {
				title: 'Двустаен апартамент със слънчева тераса в „Галерия“',
				complexName: '„Галерия“',
				type: 'Апартамент',
				floor: '2-ри етаж',
				line: 'Светъл апартамент със самостоятелна спалня и голяма тераса, към която излизат двете стаи. Напълно обзаведен, на десет минути пеша от центъра.',
				description:
					'Просторен двустаен апартамент в спокоен зелен комплекс в Обзор. В поддържания двор има два басейна, детска площадка, кафене, паркинг, контрол на достъпа и видеонаблюдение. Точно срещу комплекса има магазин, който работи целогодишно. Апартаментът се продава напълно обзаведен и оборудван: в него можете да живеете постоянно, да почивате със семейството си или да го отдавате под наем.',
				layout: ['Входно антре', 'Просторна дневна с кухненски бокс', 'Самостоятелна спалня', 'Тоалетна за гости', 'Баня с вана и тоалетна, вход от спалнята', 'Отделен гардеробен кът', 'Голяма тераса с излаз от двете стаи'],
				complex: ['2 басейна', 'Озеленен двор', 'Детска площадка', 'Кафене', 'Паркинг', 'Контрол на достъпа и видеонаблюдение'],
				features: ['Напълно обзаведен и оборудван', 'Магазин отсреща, целогодишно', '10 минути пеша до центъра'],
				highlights: ['Готов за нанасяне или отдаване под наем', 'Спокоен комплекс с басейни', 'Без комисиона за купувача'],
				rooms: {
					terrace: { name: 'Тераса' },
					bed: { name: 'Спалня', note: 'двойно легло, излаз на терасата' },
					living: { name: 'Дневна с кухня', note: 'диван, маса за хранене, кухненски бокс, излаз на терасата' },
					wardrobe: { name: 'Гардеробна' },
					bath: { name: 'Баня', note: 'с вана, вход от спалнята' },
					hall: { name: 'Входно антре' },
					wc: { name: 'Тоалетна за гости' }
				}
			}
		}
	},
	{
		// ДЕМО: вымышленный апартамент для показа владельцам, как выглядит страница при хороших материалах.
		// Все фото — визуализации нейросети. Не показывается на карте и в списках, noindex; открывается только по ссылке.
		slug: 'demo-sveti-vlas',
		demo: true,
		hidden: true,
		pano: { src: '/objects/demo-sveti-vlas/pano.jpg', type: 'flat', hfov: 72, horizon: 0.515, note: 'визуализация' },
		viewAz: 135,
		title: 'Двухкомнатный апартамент у марины',
		place: 'Святой Влас',
		type: 'Апартамент',
		lat: 42.71001,
		lon: 27.76368,
		price: 149000,
		area: 78,
		floor: '4 из 6',
		rooms: 2,
		year: 2019,
		fee: 1100,
		line: 'Терраса с видом на марину и открытое море, солнце встаёт прямо из воды, до пляжа несколько минут пешком.',
		description:
			'Светлый апартамент после ремонта в современном комплексе у марины Святого Власа. Гостиная с кухней и обе спальни выходят на большую террасу с видом на яхты и море. Продаётся с мебелью и техникой: можно жить, отдыхать семьёй или сдавать. Горы подходят к самому морю, поэтому здесь тише и зеленее, чем в соседних курортах.',
		layout: [
			'Прихожая со встроенным шкафом',
			'Гостиная с кухней и обеденной зоной',
			'Спальня с выходом на террасу',
			'Вторая спальня',
			'Ванная с душем',
			'Терраса 14 м² с видом на марину и море'
		],
		complex: ['Бассейн с шезлонгами', 'Озеленённая территория', 'Парковка', 'Лифт', 'Контроль доступа и видеонаблюдение'],
		features: ['Ремонт 2024 года', 'Кондиционеры во всех комнатах', 'Мебель и техника включены', 'Марина и рестораны в 5 минутах'],
		mood: 0.12,
		highlights: ['Вид на марину и море с террасы', 'Пляж в нескольких минутах пешком', 'Без комиссии для покупателя'],
		plan: {
			concept: true,
			rooms: [
				{ id: 'terrace', name: 'Терраса', x: 0, y: -2, w: 10, h: 2, photos: [3], open: true },
				{ id: 'bed', name: 'Спальня', note: 'двуспальная кровать, выход на террасу', x: 0, y: 0, w: 3.8, h: 4, photos: [4] },
				{ id: 'living', name: 'Гостиная с кухней', note: 'обеденный стол, выход на террасу', x: 3.8, y: 0, w: 6.2, h: 5, photos: [1, 2] },
				{ id: 'bed2', name: 'Вторая спальня', x: 0, y: 4, w: 3.8, h: 3, photos: [5] },
				{ id: 'bath', name: 'Ванная', note: 'душ', x: 3.8, y: 5, w: 2.4, h: 2, photos: [6] },
				{ id: 'hall', name: 'Прихожая', x: 6.2, y: 5, w: 3.8, h: 2, photos: [7] }
			]
		},
		i18n: {
			en: {
				title: 'Two-bedroom apartment by the marina',
				type: 'Apartment',
				floor: '4 of 6',
				line: 'A terrace looking over the marina and the open sea, the sun rising straight out of the water, and a few minutes’ walk to the beach.',
				description:
					'A bright, renovated apartment in a modern complex by the marina in Sveti Vlas. The living room with kitchen and both bedrooms open onto a large terrace overlooking the yachts and the sea. It is sold with furniture and appliances: live here, use it for family holidays or let it. The mountains come right down to the sea, so it is quieter and greener here than in the neighbouring resorts.',
				layout: ['Entrance hall with a built-in wardrobe', 'Living room with kitchen and dining area', 'Bedroom opening onto the terrace', 'Second bedroom', 'Shower room', '14 m² terrace overlooking the marina and the sea'],
				complex: ['Swimming pool with sun loungers', 'Landscaped grounds', 'Parking', 'Lift', 'Access control and CCTV'],
				features: ['Renovated in 2024', 'Air conditioning in every room', 'Furniture and appliances included', 'Marina and restaurants 5 minutes away'],
				highlights: ['Marina and sea view from the terrace', 'A few minutes’ walk to the beach', 'No commission for the buyer'],
				rooms: {
					terrace: { name: 'Terrace' },
					bed: { name: 'Bedroom', note: 'double bed, opens onto the terrace' },
					living: { name: 'Living room with kitchen', note: 'dining table, opens onto the terrace' },
					bed2: { name: 'Second bedroom' },
					bath: { name: 'Bathroom', note: 'shower' },
					hall: { name: 'Entrance hall' }
				},
				panoNote: 'visualisation'
			},
			bg: {
				title: 'Двустаен апартамент до марината',
				type: 'Апартамент',
				floor: '4 от 6',
				line: 'Тераса с изглед към марината и откритото море, слънцето изгрява направо от водата, а до плажа има няколко минути пеша.',
				description:
					'Светъл апартамент след ремонт в модерен комплекс до марината на Свети Влас. Дневната с кухня и двете спални излизат на голяма тераса с изглед към яхтите и морето. Продава се с мебели и техника: можете да живеете в него, да почивате със семейството си или да го отдавате под наем. Планината стига до самото море, затова тук е по-тихо и по-зелено, отколкото в съседните курорти.',
				layout: ['Входно антре с вграден гардероб', 'Дневна с кухня и трапезария', 'Спалня с излаз на терасата', 'Втора спалня', 'Баня с душ', 'Тераса 14 м² с изглед към марината и морето'],
				complex: ['Басейн с шезлонги', 'Озеленен двор', 'Паркинг', 'Асансьор', 'Контрол на достъпа и видеонаблюдение'],
				features: ['Ремонт от 2024 година', 'Климатици във всички стаи', 'Мебелите и техниката са включени', 'Марината и ресторантите са на 5 минути'],
				highlights: ['Изглед към марината и морето от терасата', 'Плажът е на няколко минути пеша', 'Без комисиона за купувача'],
				rooms: {
					terrace: { name: 'Тераса' },
					bed: { name: 'Спалня', note: 'двойно легло, излаз на терасата' },
					living: { name: 'Дневна с кухня', note: 'маса за хранене, излаз на терасата' },
					bed2: { name: 'Втора спалня' },
					bath: { name: 'Баня', note: 'душ' },
					hall: { name: 'Входно антре' }
				},
				panoNote: 'визуализация'
			}
		}
	}
];
