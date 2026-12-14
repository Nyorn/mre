// Reactive helpers for components: current language from the URL, localized links, dictionary pick.
import { page } from '$app/state';
import { langOf, stripLang, localize, fmt, DEFAULT_LANG } from './lang.js';

export { LANGS, LOCALE, LANG_NAME, LANG_SHORT, OG_LOCALE, langOf, stripLang, localize, fmt } from './lang.js';

/** current language */
export const lang = () => langOf(page.url.pathname);
/** current pathname without the language prefix (use for route checks instead of page.url.pathname) */
export const path = () => stripLang(page.url.pathname);
/** link in the current language */
export const L = (href) => localize(href, lang());
/** pick the current language from a { ru, en, bg } dictionary (falls back to ru) */
export const pick = (dict) => dict[lang()] ?? dict[DEFAULT_LANG];
/** formatters in the current language */
export const F = () => fmt(lang());
