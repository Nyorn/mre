import { articles } from '#lib/server/articles.js';

export const prerender = true;

export function load() {
	return { articles: articles().map(({ slug, title, lead, cover, mins }) => ({ slug, title, lead, cover, mins })) };
}
