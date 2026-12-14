// Place names (towns, resorts, capes, airports, POI kinds from baked context.json) in English and Bulgarian.
// Keys are the Russian names used in data files. Unknown names fall back to Russian.
// ⚠ Owner: subagent fills this; keep keys exactly as they appear in the data.
export const PLACE_NAMES = {
	Обзор: { en: 'Obzor', bg: 'Обзор' },
	Варна: { en: 'Varna', bg: 'Варна' },
	Бургас: { en: 'Burgas', bg: 'Бургас' }
};

export const placeName = (name, lang) => (lang === 'ru' || !name ? name : (PLACE_NAMES[name]?.[lang] ?? name));
