// Cookie consent: analytics (GTM → GA/Matomo) loads only after 'all'. Choice lives in localStorage.
const KEY = 'se-consent';
export const consent = $state({ value: null, open: false });

export function initConsent() {
	try {
		consent.value = localStorage.getItem(KEY);
	} catch {
		consent.value = null;
	}
	consent.open = !consent.value;
}

export function choose(value) {
	const was = consent.value;
	consent.value = value;
	consent.open = false;
	try {
		localStorage.setItem(KEY, value);
	} catch {}
	if (value === 'all') window.seLoadAnalytics?.();
	// analytics already running and now refused: a reload is the only clean way to stop the tags
	else if (was === 'all') location.reload();
}

export const reopenConsent = () => (consent.open = true);
