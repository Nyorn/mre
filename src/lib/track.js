// Analytics events → dataLayer (GTM → GA4 / Matomo). Nothing is pushed without analytics consent:
// GTM replays the whole dataLayer when it loads, so queued pre-consent events would leak in later.
import { countContact } from './count.js';
const once = new Set();

function allowed() {
	try {
		return typeof window !== 'undefined' && !!window.__seGtm;
	} catch {
		return false;
	}
}

/** track('terrace_view', { object: 'slug' }) */
export function track(event, params = {}) {
	// own anonymous contact counter runs regardless of consent (no cookies, no personal data)
	if (event === 'messenger_click') countContact(params.channel);
	else if (event === 'phone_click') countContact('phone');
	else if (event === 'email_click') countContact('email');
	else if (event === 'lead_submit') countContact('form');
	if (!allowed()) return;
	(window.dataLayer ||= []).push({ event, ...params });
}

/** the same event only once per page load (sliders, calculators, repeated toggles) */
export function trackOnce(event, params = {}) {
	const k = event + '|' + (params.object || '') + '|' + location.pathname;
	if (once.has(k)) return;
	if (!allowed()) return; // not remembered: if consent comes later, the next use counts
	once.add(k);
	track(event, params);
}

// tel: / mailto: links anywhere on the site
export function trackContactLinks() {
	const h = (e) => {
		const a = e.target.closest?.('a[href^="tel:"], a[href^="mailto:"]');
		if (!a) return;
		track(a.href.startsWith('tel:') ? 'phone_click' : 'email_click', { where: location.pathname });
	};
	document.addEventListener('click', h, true);
	return () => document.removeEventListener('click', h, true);
}
