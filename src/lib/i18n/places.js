// Place names (towns, resorts, capes, airports, POI kinds from baked context.json) in English and Bulgarian.
// Keys are the Russian names used in data files. Unknown names fall back to Russian.
// Sources of keys: src/lib/geo/places.js (PLACES, LIGHTHOUSES, AIRPORTS), properties.js `place`,
// src/lib/geo/math.js AIRPORTS (airport.name), static/objects/*/context.json (POI kinds/names, centre, month labels, sources).
export const PLACE_NAMES = {
	// sea, cities, towns, resorts
	'Чёрное море': { en: 'Black Sea', bg: 'Черно море' },
	Варна: { en: 'Varna', bg: 'Варна' },
	Бургас: { en: 'Burgas', bg: 'Бургас' },
	Шабла: { en: 'Shabla', bg: 'Шабла' },
	Каварна: { en: 'Kavarna', bg: 'Каварна' },
	Балчик: { en: 'Balchik', bg: 'Балчик' },
	'Золотые Пески': { en: 'Golden Sands', bg: 'Златни пясъци' },
	Бяла: { en: 'Byala', bg: 'Бяла' },
	Обзор: { en: 'Obzor', bg: 'Обзор' },
	'Солнечный Берег': { en: 'Sunny Beach', bg: 'Слънчев бряг' },
	Несебр: { en: 'Nesebar', bg: 'Несебър' },
	Поморие: { en: 'Pomorie', bg: 'Поморие' },
	Созополь: { en: 'Sozopol', bg: 'Созопол' },
	Приморско: { en: 'Primorsko', bg: 'Приморско' },
	Царево: { en: 'Tsarevo', bg: 'Царево' },
	'Святой Влас': { en: 'Sveti Vlas', bg: 'Свети Влас' },
	// capes and lighthouses
	'мыс Калиакра': { en: 'Cape Kaliakra', bg: 'нос Калиакра' },
	'мыс Эмине': { en: 'Cape Emine', bg: 'нос Емине' },
	Калиакра: { en: 'Kaliakra', bg: 'Калиакра' },
	Эмине: { en: 'Emine', bg: 'Емине' },
	Галата: { en: 'Galata', bg: 'Галата' },
	// airports (src/lib/geo/math.js → p.airport.name)
	'аэропорт Варны': { en: 'Varna Airport', bg: 'летище Варна' },
	'аэропорт Бургаса': { en: 'Burgas Airport', bg: 'летище Бургас' },
	// POI kinds and names (context.json)
	Магазин: { en: 'Shop', bg: 'Магазин' },
	Супермаркет: { en: 'Supermarket', bg: 'Супермаркет' },
	Аптека: { en: 'Pharmacy', bg: 'Аптека' },
	Банкомат: { en: 'ATM', bg: 'Банкомат' },
	Врач: { en: 'Doctor', bg: 'Лекар' },
	Автобус: { en: 'Bus', bg: 'Автобус' },
	Ресторан: { en: 'Restaurant', bg: 'Ресторант' },
	'Центр Обзора': { en: 'Obzor centre', bg: 'Център на Обзор' },
	'Центр Святого Власа': { en: 'Sveti Vlas centre', bg: 'Център на Свети Влас' },
	Генада: { en: 'Genada', bg: 'Генада' },
	'Лайф хоспитал': { en: 'Life Hospital', bg: 'Лайф хоспитал' },
	'Хотел Скай': { en: 'Hotel Sky', bg: 'Хотел Скай' },
	// month labels (context.json sun/sea tables)
	янв: { en: 'Jan', bg: 'яну' },
	фев: { en: 'Feb', bg: 'фев' },
	мар: { en: 'Mar', bg: 'мар' },
	апр: { en: 'Apr', bg: 'апр' },
	май: { en: 'May', bg: 'май' },
	июн: { en: 'Jun', bg: 'юни' },
	июл: { en: 'Jul', bg: 'юли' },
	авг: { en: 'Aug', bg: 'авг' },
	сен: { en: 'Sep', bg: 'сеп' },
	окт: { en: 'Oct', bg: 'окт' },
	ноя: { en: 'Nov', bg: 'ное' },
	дек: { en: 'Dec', bg: 'дек' },
	// data source notes (context.json)
	'ERA5 через Open-Meteo, 2016–2025': { en: 'ERA5 via Open-Meteo, 2016–2025', bg: 'ERA5 чрез Open-Meteo, 2016–2025' },
	'OpenStreetMap, маршруты OSRM (routing.openstreetmap.de)': { en: 'OpenStreetMap, OSRM routes (routing.openstreetmap.de)', bg: 'OpenStreetMap, маршрути OSRM (routing.openstreetmap.de)' },
	'морская модель Open-Meteo, 2023–2025, точка 42.79° с. ш., 27.96° в. д.': {
		en: 'Open-Meteo marine model, 2023–2025, point 42.79° N, 27.96° E',
		bg: 'морски модел на Open-Meteo, 2023–2025, точка 42.79° с. ш., 27.96° и. д.'
	}
};

export const placeName = (name, lang) => (lang === 'ru' || !name ? name : (PLACE_NAMES[name]?.[lang] ?? name));
