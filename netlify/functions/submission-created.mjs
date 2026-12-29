// Netlify runs this automatically after every verified form submission (event-triggered function).
// Sends the lead to Telegram. Secrets live only in Netlify env vars (Site configuration → Environment variables):
//   TG_BOT_TOKEN — token from @BotFather
//   TG_CHAT_ID   — chat or group id (comma-separated for several), see tools/tg_chat_id.mjs
const FIELDS = [
	['subject', 'Откуда'],
	['name', 'Имя'],
	['contact', 'Контакт'],
	['purpose', 'Цель'],
	['budget', 'Бюджет'],
	['visit', 'Показ'],
	['slot', 'Когда показать'],
	['message', 'Вопрос'],
	['lang', 'Язык']
];
// the form sends the page language as a code; managers read Russian
const LANG_RU = { ru: 'русский', en: 'английский', bg: 'болгарский' };

export function formatLead(data = {}) {
	const lines = ['🌊 Новая заявка · sea-estate.com'];
	for (const [k, label] of FIELDS) {
		let v = String(data[k] ?? '').trim();
		if (k === 'lang') v = LANG_RU[v] ?? v;
		if (v) lines.push(`${label}: ${v.slice(0, 1500)}`);
	}
	const digits = String(data.contact ?? '').replace(/[^\d+]/g, '');
	if (/^\+?\d{9,15}$/.test(digits)) lines.push(`WhatsApp: https://wa.me/${digits.replace('+', '')}`);
	if (data.referrer) lines.push(`Страница: ${data.referrer}`);
	return lines.join('\n');
}

export const handler = async (event) => {
	const token = process.env.TG_BOT_TOKEN;
	const chats = (process.env.TG_CHAT_ID || '').split(',').map((s) => s.trim()).filter(Boolean);
	if (!token || !chats.length) {
		console.log('submission-created: TG_BOT_TOKEN / TG_CHAT_ID not set, skipping Telegram');
		return { statusCode: 200, body: 'skipped' };
	}
	let payload = {};
	try {
		payload = JSON.parse(event.body || '{}').payload || {};
	} catch {}
	if (payload.form_name && payload.form_name !== 'lead') return { statusCode: 200, body: 'other form' };
	const text = formatLead({ ...(payload.data || {}), referrer: payload.data?.referrer || payload.referrer });
	const results = await Promise.all(
		chats.map((chat_id) =>
			fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ chat_id, text, disable_web_page_preview: true })
			}).then((r) => r.status)
		)
	);
	console.log('submission-created: telegram statuses', results.join(','));
	return { statusCode: 200, body: 'ok' };
};
