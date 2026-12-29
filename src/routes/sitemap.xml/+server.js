import { getProperties } from '#lib/server/properties.js';
import { articles } from '#lib/server/articles.js';
import { LANGS, localize } from '#lib/i18n/lang.js';

export const prerender = true;

export function GET() {
	const pages = ['/', '/kak-kupit', '/kontakty', ...getProperties().filter((p) => !p.noindex).map((p) => `/objects/${p.slug}`)];
	const urls = [
		...LANGS.flatMap((l) => pages.map((u) => localize(u, l))),
		// the journal is Russian-only; drafts never get in
		...(articles().length ? ['/zhurnal'] : []),
		...articles().filter((a) => !a.draft).map((a) => `/zhurnal/${a.slug}`)
	];
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>https://sea-estate.com${u === '/' ? '' : u}</loc></url>`).join('\n')}
</urlset>`;
	return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
