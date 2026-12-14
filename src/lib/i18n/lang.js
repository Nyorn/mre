// Languages: Russian is the default at /, English at /en/..., Bulgarian at /bg/...
// src/hooks.js reroutes /en/x and /bg/x to the same route files as /x; components read the language from the URL.
export const LANGS = ['ru', 'en', 'bg'];
export const DEFAULT_LANG = 'ru';
export const LOCALE = { ru: 'ru-RU', en: 'en-GB', bg: 'bg-BG' };
export const OG_LOCALE = { ru: 'ru_RU', en: 'en_GB', bg: 'bg_BG' };
export const LANG_NAME = { ru: 'Русский', en: 'English', bg: 'Български' };
export const LANG_SHORT = { ru: 'RU', en: 'EN', bg: 'BG' };

const PREFIX = /^\/(en|bg)(?=\/|$|#|\?)/;

/** language of a pathname */
export const langOf = (pathname = '/') => PREFIX.exec(pathname)?.[1] ?? DEFAULT_LANG;

/** pathname without the language prefix: '/en/objects/x' → '/objects/x', '/bg' → '/' */
export const stripLang = (pathname = '/') => pathname.replace(PREFIX, '') || '/';

/** internal link in a language: localize('/kontakty', 'en') → '/en/kontakty', localize('/#uslugi', 'bg') → '/bg#uslugi' */
export function localize(href, lang) {
	if (typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//')) return href;
	const head = href.replace(/[#?].*$/, '');
	const tail = href.slice(head.length);
	const bare = stripLang(head);
	if (lang === DEFAULT_LANG) return bare + tail;
	return `/${lang}${bare === '/' ? '' : bare}${tail}`;
}

/** number/money/distance formatting per language */
export const fmt = (lang) => {
	const loc = LOCALE[lang] ?? LOCALE.ru;
	const num = (n, o) => Number(n).toLocaleString(loc, o);
	const m = lang === 'en' ? 'm' : 'м';
	const km = lang === 'en' ? 'km' : 'км';
	return {
		num,
		eur: (n) => `${num(Math.round(n))} €`,
		m,
		km,
		/** same rounding as geo/math.js formatDistance */
		dist: (meters) => (meters < 1000 ? `${Math.round(meters / 10) * 10} ${m}` : `${num(meters / 1000, { maximumFractionDigits: 1 })} ${km}`),
		min: lang === 'en' ? 'min' : 'мин'
	};
};
