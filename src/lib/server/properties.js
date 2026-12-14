import { existsSync } from 'node:fs';
// Build-time enrichment: distances are computed, never typed by hand.
import geo from '../../../static/geo/geo.json';
import { properties } from '#lib/data/properties.js';
import { nearestCoast, metersBetween, AIRPORTS } from '#lib/geo/math.js';

// photos/video baked by tools/bake_object_media.py
const MEDIA = import.meta.glob('../../../static/objects/*/media.json', { eager: true, import: 'default' });
const mediaFor = (slug) => MEDIA[`../../../static/objects/${slug}/media.json`] ?? { photos: [] };
// surroundings baked by tools/bake_object_context.py (complex outline, walk to the beach, places, sunrise)
const CTX = import.meta.glob('../../../static/objects/*/context.json', { eager: true, import: 'default' });
const ctxFor = (slug) => CTX[`../../../static/objects/${slug}/context.json`] ?? null;
// printable card made by tools/make_pdf.py
const pdfFor = (slug) => (existsSync(`static/objects/${slug}/sea-estate-${slug}.pdf`) ? `/objects/${slug}/sea-estate-${slug}.pdf` : null);

// Owner-confirmed shortcut to the beach through the complex grounds (not in OSM): walk ≈ straight line × 1.15
// at 80 m/min; the street route stays as a reference. The path is a densified straight line for the 3D walk.
function directBeach(p, ctx) {
	const b = ctx?.beach;
	if (!p.beachDirect || !b) return ctx;
	const walk = Math.round((b.straight * 1.15) / 10) * 10;
	const n = 24;
	const path = Array.from({ length: n + 1 }, (_, i) => [p.lat + ((b.at[0] - p.lat) * i) / n, p.lon + ((b.at[1] - p.lon) * i) / n]);
	return { ...ctx, beach: { ...b, walk, min: Math.max(1, Math.ceil(walk / 80)), direct: true, path, streets: { walk: b.walk, min: b.min } } };
}

let cache;
import { PREVIEW as CTX_PREVIEW } from './context.js';
// Netlify deploy previews / branch deploys (CONTEXT ≠ production; local dev too): the unlisted demo object is shown
// on the map and in lists with a «демо» mark, so the owner sees it next to real ones. Production keeps it link-only.
const PREVIEW = CTX_PREVIEW && process.env.SHOW_DEMO !== '0';
export function getProperties() {
	if (cache) return cache;
	cache = properties.map((p) => {
		const coast = nearestCoast(geo, p.lat, p.lon);
		const airport = AIRPORTS.map((a) => ({ name: a.name, meters: metersBetween([p.lat, p.lon], a.at) })).sort(
			(a, b) => a.meters - b.meters
		)[0];
		const hidden = p.hidden && !(PREVIEW && p.demo);
		return { ...p, hidden, noindex: !!p.hidden, sea: { meters: coast.meters, point: coast.point }, airport, media: mediaFor(p.slug), pdf: pdfFor(p.slug), ctx: directBeach(p, ctxFor(p.slug)) };
	});
	return cache;
}
