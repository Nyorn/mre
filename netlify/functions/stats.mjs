// Private stats page: /api/stats?key=<key>  (optional &days=30). The key itself is never in the repo — only its
// SHA-256 (netlify/lib/statskey.mjs, made by tools/make_stats_key.mjs, the key goes to a local file).
import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { KEY_SHA256 } from '../lib/statskey.mjs';

const COLS = [
	['visit', 'Визиты'],
	['form', 'Заявки (форма)'],
	['whatsapp', 'WhatsApp'],
	['telegram', 'Telegram'],
	['phone', 'Телефон'],
	['email', 'E-mail']
];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function table(title, rows, first) {
	const keys = Object.keys(rows).sort((a, b) => (rows[b].visit || 0) - (rows[a].visit || 0) || a.localeCompare(b));
	const sum = Object.fromEntries(COLS.map(([c]) => [c, keys.reduce((n, k) => n + (rows[k][c] || 0), 0)]));
	const tr = (name, r, cls = '') => {
		const contacts = COLS.slice(1).reduce((n, [c]) => n + (r[c] || 0), 0);
		return `<tr class="${cls}"><td>${esc(name)}</td>${COLS.map(([c]) => `<td>${r[c] || ''}</td>`).join('')}<td><b>${contacts || ''}</b></td></tr>`;
	};
	return `<h2>${title}</h2><table><tr><th>${first}</th>${COLS.map(([, l]) => `<th>${l}</th>`).join('')}<th>Обращений</th></tr>${keys.map((k) => tr(k, rows[k])).join('')}${tr('Всего', sum, 'sum')}</table>`;
}

export default async (req, context) => {
	const url = new URL(req.url);
	const key = url.searchParams.get('key') || '';
	if (createHash('sha256').update(key).digest('hex') !== KEY_SHA256) return new Response('not found', { status: 404 });
	const days = Math.min(3650, Math.max(1, parseInt(url.searchParams.get('days') || '30', 10) || 30));
	const preview = url.searchParams.get('preview') === '1';
	const store = getStore({ name: preview || context?.deploy?.context !== 'production' ? 'stats-preview' : 'stats', consistency: 'strong' });
	const from = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
	const { blobs } = await store.list();
	const bySrc = {}, byObj = {}, byDay = {};
	for (const { key: day } of blobs) {
		if (day < from) continue;
		const t = (await store.get(day, { type: 'json' })) || {};
		for (const [k, n] of Object.entries(t)) {
			const [e, s, o] = k.split('|');
			((bySrc[s] ||= {})[e] = (bySrc[s][e] || 0) + n);
			((byObj[o || '— общие страницы'] ||= {})[e] = (byObj[o || '— общие страницы'][e] || 0) + n);
			((byDay[day] ||= {})[e] = (byDay[day][e] || 0) + n);
		}
	}
	const links = [7, 30, 90, 3650].map((d) => `<a href="?key=${encodeURIComponent(key)}&days=${d}"${d === days ? ' class="on"' : ''}>${d === 3650 ? 'всё время' : d + ' дн.'}</a>`).join(' ');
	const html = `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Статистика · Sea Estate</title><style>body{font:15px/1.4 system-ui,sans-serif;margin:20px;color:#123;background:#f6f8f9}table{border-collapse:collapse;margin:8px 0 24px;background:#fff}td,th{border:1px solid #dde3e6;padding:6px 10px;text-align:right}td:first-child,th:first-child{text-align:left}th{background:#eef3f5;font-weight:600}.sum td{font-weight:700;background:#f2f6f7}a{margin-right:10px;color:#0a6}a.on{font-weight:700;color:#123}p{color:#567;max-width:720px}</style>
<h1>Sea Estate — откуда люди и сколько написали</h1><p>${links}</p>
<p>Анонимный счётчик сайта, без cookies: визит = заход на сайт (один раз за посещение), обращения = отправленная форма и нажатия на WhatsApp, Telegram, телефон, e-mail. Нажатие ≠ гарантированно отправленное сообщение. Источник — метка ?src= в ссылке (объявления), иначе сайт, с которого пришли; direct = без источника.${preview ? ' <b>Данные превью.</b>' : ''}</p>
${table('По источникам', bySrc, 'Источник')}${table('По объектам', byObj, 'Страница объекта')}${table('По дням', Object.fromEntries(Object.entries(byDay).sort((a, b) => b[0].localeCompare(a[0]))), 'День')}`;
	return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
};

export const config = { path: '/api/stats' };
