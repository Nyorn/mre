import { langOf } from '#lib/i18n/lang.js';

// <html lang> per language prefix (app.html has %lang%)
export async function handle({ event, resolve }) {
	const lang = langOf(event.url.pathname);
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
}
