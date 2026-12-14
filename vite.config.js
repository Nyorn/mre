import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({ pages: 'build', assets: 'build', fallback: '404.html', strict: true }),
			prerender: { entries: ['*', '/en', '/bg', '/en/kontakty', '/bg/kontakty'], handleHttpError: 'fail', handleUnseenRoutes: 'ignore' } // live site: /zhurnal/[slug] is empty while every article is a draft
		})
	]
});
