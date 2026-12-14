import { error } from '@sveltejs/kit';
import { article, articles } from '#lib/server/articles.js';

export const prerender = true;

export function entries() {
	return articles().map((a) => ({ slug: a.slug }));
}

export function load({ params }) {
	const a = article(params.slug);
	if (!a) error(404, 'Статья не найдена');
	const more = articles()
		.filter((x) => x.slug !== a.slug)
		.slice(0, 2);
	return { a, more };
}
