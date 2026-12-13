import { getProperties } from '#lib/server/properties.js';
import { articles } from '#lib/server/articles.js';
import { PREVIEW } from '#lib/server/context.js';

export function load() {
	return { properties: getProperties(), preview: PREVIEW, journal: articles().length > 0 };
}
