// Property data in a language. Russian lives in the object itself (src/lib/data/properties.js);
// translations sit in p.i18n.en / p.i18n.bg with the same field names. Plan rooms are matched by id:
//   i18n: { en: { title, line, description, layout: [...], complex: [...], features: [...], highlights: [...],
//                 rooms: { terrace: { name, note }, ... }, panoNote }, bg: { ... } }
import { placeName } from './places.js';

export function localProp(p, lang) {
	if (!p || lang === 'ru') return p;
	const t = p.i18n?.[lang] ?? {};
	const { rooms, panoNote, ...fields } = t;
	const out = { ...p, ...fields, place: placeName(p.place, lang), placeRu: p.place };
	if (p.plan?.rooms && rooms) out.plan = { ...p.plan, rooms: p.plan.rooms.map((r) => ({ ...r, ...(rooms[r.id] ?? {}) })) };
	if (p.pano && panoNote) out.pano = { ...p.pano, note: panoNote };
	if (p.airport?.name) out.airport = { ...p.airport, name: placeName(p.airport.name, lang) };
	return out;
}
