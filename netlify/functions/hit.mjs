// Anonymous visit/contact counter: POST /api/hit {e, s, o} → +1 in today's tally (Netlify Blobs).
// Nothing personal is stored: no IP, no cookies, no user agent — only event, source tag and object slug.
import { getStore } from '@netlify/blobs';

const EVENTS = new Set(['visit', 'form', 'whatsapp', 'telegram', 'phone', 'email']);
const clean = (s, n) => String(s || '').toLowerCase().replace(/[^a-z0-9.\-_]/g, '').slice(0, n);

export const storeFor = (context) => getStore({ name: context?.deploy?.context === 'production' ? 'stats' : 'stats-preview', consistency: 'strong' });

export default async (req, context) => {
	if (req.method !== 'POST') return new Response('', { status: 405 });
	if (/bot|crawl|spider|headless|lighthouse/i.test(req.headers.get('user-agent') || '')) return new Response(null, { status: 204 });
	let b = {};
	try {
		b = JSON.parse((await req.text()).slice(0, 500));
	} catch {
		return new Response('', { status: 400 });
	}
	const e = clean(b.e, 12);
	if (!EVENTS.has(e)) return new Response('', { status: 400 });
	const k = `${e}|${clean(b.s, 40) || 'direct'}|${clean(b.o, 60)}`;
	const day = new Date().toISOString().slice(0, 10);
	try {
		const store = storeFor(context);
		const tally = (await store.get(day, { type: 'json' })) || {};
		tally[k] = (tally[k] || 0) + 1;
		await store.setJSON(day, tally);
	} catch (err) {
		console.error('hit: blobs', err?.message);
		return new Response(context?.deploy?.context === 'production' ? '' : String(err?.message || err).slice(0, 300), { status: 500 });
	}
	return new Response(null, { status: 204 });
};

export const config = { path: '/api/hit' };
