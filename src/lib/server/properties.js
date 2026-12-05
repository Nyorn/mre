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

let cache;
export function getProperties() {
	if (cache) return cache;
	cache = properties.map((p) => {
		const coast = nearestCoast(geo, p.lat, p.lon);
		const airport = AIRPORTS.map((a) => ({ name: a.name, meters: metersBetween([p.lat, p.lon], a.at) })).sort(
			(a, b) => a.meters - b.meters
		)[0];
		return { ...p, sea: { meters: coast.meters, point: coast.point }, airport, media: mediaFor(p.slug), ctx: ctxFor(p.slug) };
	});
	return cache;
}
