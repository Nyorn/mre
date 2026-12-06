// Purchase costs in Bulgaria, from the official texts (checked December 2026).
// Bulgaria uses the euro since 1 Jan 2026; tariffs written in leva are converted at the fixed rate.
export const BGN = 1.95583;

/** Local tax on paid acquisition (ЗМДТ чл. 47: 0.1–3 %, set by the municipality). */
export const MUNICIPALITIES = {
	Несебр: { rate: 3, src: 'Наредба № 14 Община Несебър, чл. 41, ал. 2' },
	Поморие: { rate: 3, src: 'Наредба № 8 Община Поморие' },
	Созопол: { rate: 3, src: 'Община Созопол, декларация пред НСОРБ' },
	Бургас: { rate: 3, src: 'Наредба Община Бургас, чл. 46, ал. 2' },
	Варна: { rate: 3, src: 'Решение № 61-2(3)/27.12.2019 Варна' }
};
/** town on the site -> municipality */
export const TOWN_MUNI = {
	Обзор: 'Несебр',
	Несебр: 'Несебр',
	'Солнечный Берег': 'Несебр',
	'Святой Влас': 'Несебр',
	Равда: 'Несебр',
	Поморие: 'Поморие',
	Созопол: 'Созопол',
	Бургас: 'Бургас',
	Варна: 'Варна'
};

/** Notary fee for a deed (Тарифа за нотариалните такси, т. 8), without VAT, EUR. */
export function notaryFee(eur) {
	const v = eur * BGN;
	let f;
	if (v <= 100) f = 30;
	else if (v <= 1000) f = 30 + 0.015 * (v - 100);
	else if (v <= 10000) f = 43.5 + 0.013 * (v - 1000);
	else if (v <= 50000) f = 160.5 + 0.008 * (v - 10000);
	else if (v <= 100000) f = 480.5 + 0.005 * (v - 50000);
	else if (v <= 500000) f = 730.5 + 0.002 * (v - 100000);
	else f = Math.min(6000, 1530.5 + 0.001 * (v - 500000));
	return f / BGN;
}

/** All one-off costs on top of the price. */
export function buyCosts(price, place, { commission = 0 } = {}) {
	const muniName = TOWN_MUNI[place] ?? null;
	const muni = muniName ? MUNICIPALITIES[muniName] : null;
	const rate = muni?.rate ?? 3; // 3 % is the legal maximum: a safe upper bound
	const notary = notaryFee(price);
	const rows = [
		{ k: 'tax', name: 'Местный налог на покупку', note: `${String(rate).replace('.', ',')} % — ${muniName ? `община ${muniName}` : 'максимум по закону'}`, v: (price * rate) / 100, src: muni?.src ?? 'ЗМДТ, чл. 47, ал. 2' },
		{ k: 'notary', name: 'Нотариус', note: 'по государственной тарифе', v: notary, src: 'Тарифа за нотариалните такси, т. 8' },
		{ k: 'vat', name: 'НДС на услугу нотариуса', note: '20 %, если нотариус плательщик НДС', v: notary * 0.2, src: 'ЗДДС' },
		{ k: 'reg', name: 'Регистрация сделки', note: '0,1 % — Агентство по вписванията', v: price * 0.001, src: 'Тарифа за държавните такси, събирани от Агенцията по вписванията' },
		{ k: 'agent', name: 'Комиссия агентства', note: commission ? `${commission} %` : 'для покупателя — без комиссии', v: (price * commission) / 100 }
	];
	const total = rows.reduce((a, r) => a + r.v, 0);
	return { rows, total, rate, muniName };
}
