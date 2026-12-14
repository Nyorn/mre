// Own anonymous counter (no cookies, no storage on the device, no IP kept): how many visits came from where
// and how many of them wrote — form, WhatsApp, Telegram, phone, e-mail. Aggregated per day in Netlify Blobs
// (netlify/functions/hit.mjs), read at /api/stats?key=… . Works without analytics consent.
let source = null; // the landing source, kept in memory for the whole visit (SPA navigation keeps it)
let viewed = false;

const REF = [
	[/google\./, 'google'],
	[/yandex\./, 'yandex'],
	[/bing\./, 'bing'],
	[/facebook\.|fb\.com/, 'facebook'],
	[/instagram\./, 'instagram'],
	[/t\.me|telegram\./, 'telegram'],
	[/whatsapp\./, 'whatsapp'],
	[/youtube\.|youtu\.be/, 'youtube'],
	[/tiktok\./, 'tiktok']
];
const clean = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9.\-_]/g, '').slice(0, 40);

function detect() {
	try {
		const q = new URLSearchParams(location.search);
		const tag = clean(q.get('src') || q.get('utm_source'));
		if (tag) return tag;
		if (!document.referrer) return 'direct';
		const host = new URL(document.referrer).hostname.replace(/^www\./, '');
		if (host === location.hostname.replace(/^www\./, '')) return 'direct';
		for (const [re, name] of REF) if (re.test(host)) return name;
		return clean(host) || 'direct';
	} catch {
		return 'direct';
	}
}

export const getSource = () => (source ??= detect());

/** object slug from /objects/<slug> or /en/objects/<slug> */
const objectOf = (path) => path.match(/\/objects\/([a-z0-9-]+)/)?.[1] ?? '';

function send(e, path = location.pathname) {
	if (typeof navigator === 'undefined' || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;
	if (/^(localhost|127\.)/.test(location.hostname)) return;
	const body = JSON.stringify({ e, s: getSource(), o: objectOf(path) });
	try {
		if (!navigator.sendBeacon?.('/api/hit', new Blob([body], { type: 'application/json' })))
			fetch('/api/hit', { method: 'POST', body, keepalive: true }).catch(() => {});
	} catch {}
}

/** once per visit, on the landing page */
export function countVisit() {
	if (viewed) return;
	viewed = true;
	send('visit');
}

/** e: form | whatsapp | telegram | phone | email */
export const countContact = (e) => send(e);
