import { articles } from '#lib/server/articles.js';

export const prerender = true;

export function load() {
	return { list: articles() };
}
