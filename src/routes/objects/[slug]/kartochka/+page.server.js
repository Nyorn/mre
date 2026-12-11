// Printable A4 card of an object (source of the PDF made by tools/make_pdf.py). Not for search engines.
import { error } from '@sveltejs/kit';
import QRCode from 'qrcode';
import { getProperties } from '#lib/server/properties.js';

export function entries() {
	return getProperties().map((p) => ({ slug: p.slug }));
}

export async function load({ params }) {
	const property = getProperties().find((p) => p.slug === params.slug);
	if (!property) error(404, 'Объект не найден');
	const url = `https://sea-estate.com/objects/${property.slug}`;
	const qr = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#06131a', light: '#0000' } });
	return { property, url, qr };
}
