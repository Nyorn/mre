// Local check of the Telegram lead function with a stubbed fetch: node tools/test_submission.mjs
import { handler, formatLead } from '../netlify/functions/submission-created.mjs';
const sent = [];
globalThis.fetch = async (url, opt) => (sent.push({ url, body: JSON.parse(opt.body) }), { status: 200 });
process.env.TG_BOT_TOKEN = 'TEST';
process.env.TG_CHAT_ID = '111, -222';
const event = { body: JSON.stringify({ payload: { form_name: 'lead', data: { subject: 'Трёхкомнатный апартамент в Sunrise', name: 'Ирина', contact: '+359 88 123 4567', purpose: 'Для сдачи', budget: '', visit: 'По видеосвязи', message: 'Можно в субботу?', lang: 'en', referrer: 'https://sea-estate.com/objects/apartament-sunrise-obzor' } } }) };
const r = await handler(event);
console.log(r.statusCode, sent.length, sent.map((s) => s.body.chat_id).join(','), sent[0].url.includes('/botTEST/sendMessage'));
console.log(sent[0].body.text);
console.log(sent[0].body.text.includes('Язык: английский'), formatLead({ lang: 'xx' }).includes('Язык: xx'));
delete process.env.TG_CHAT_ID;
console.log((await handler(event)).body);
console.log(formatLead({}).split('\n').length === 1);
