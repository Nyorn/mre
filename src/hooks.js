import { stripLang } from '#lib/i18n/lang.js';

// /en/... and /bg/... render the same routes as /...; the language is read from the URL
export function reroute({ url }) {
	const p = stripLang(url.pathname);
	if (p !== url.pathname) return p;
}
