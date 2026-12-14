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

/** Municipality names for display (keys stay Russian: they match TOWN_MUNI and the data). */
const MUNI_NAME = {
	Несебр: { en: 'Nesebar', bg: 'Несебър' },
	Поморие: { en: 'Pomorie', bg: 'Поморие' },
	Созопол: { en: 'Sozopol', bg: 'Созопол' },
	Бургас: { en: 'Burgas', bg: 'Бургас' },
	Варна: { en: 'Varna', bg: 'Варна' }
};

const ROWS = {
	ru: {
		tax: 'Местный налог на покупку',
		muni: (m) => `община ${m}`,
		max: 'максимум по закону',
		notary: 'Нотариус',
		notaryNote: 'по государственному тарифу',
		vat: 'НДС на услугу нотариуса',
		vatNote: '20 %, если нотариус платит НДС',
		reg: 'Регистрация сделки',
		regNote: '0,1 %, Агентство по вписванията',
		agent: 'Комиссия агентства',
		agentNone: 'для покупателя без комиссии'
	},
	en: {
		tax: 'Local property transfer tax',
		muni: (m) => `${m} municipality`,
		max: 'legal maximum',
		notary: 'Notary',
		notaryNote: 'official state tariff',
		vat: "VAT on the notary's fee",
		vatNote: '20%, if the notary is VAT-registered',
		reg: 'Registration of the deal',
		regNote: '0.1%, Registry Agency',
		agent: 'Agency commission',
		agentNone: 'no commission for the buyer'
	},
	bg: {
		tax: 'Местен данък при придобиване',
		muni: (m) => `община ${m}`,
		max: 'законов максимум',
		notary: 'Нотариус',
		notaryNote: 'по държавната тарифа',
		vat: 'ДДС върху нотариалната такса',
		vatNote: '20 %, ако нотариусът е регистриран по ДДС',
		reg: 'Вписване на сделката',
		regNote: '0,1 %, Агенция по вписванията',
		agent: 'Комисиона на агенцията',
		agentNone: 'за купувача без комисиона'
	}
};

/** municipality name in a language */
export const muniLabel = (name, lang = 'ru') => (lang === 'ru' || !name ? name : (MUNI_NAME[name]?.[lang] ?? name));

/** All one-off costs on top of the price. `place` is the Russian town name from the data. */
export function buyCosts(price, place, { commission = 0, lang = 'ru' } = {}) {
	const T = ROWS[lang] ?? ROWS.ru;
	const pc = (n) => (lang === 'en' ? `${n}%` : `${String(n).replace('.', ',')} %`);
	const muniName = TOWN_MUNI[place] ?? null;
	const muni = muniName ? MUNICIPALITIES[muniName] : null;
	const rate = muni?.rate ?? 3; // 3 % is the legal maximum: a safe upper bound
	const notary = notaryFee(price);
	const rows = [
		{ k: 'tax', name: T.tax, note: `${pc(rate)}, ${muniName ? T.muni(muniLabel(muniName, lang)) : T.max}`, v: (price * rate) / 100, src: muni?.src ?? 'ЗМДТ, чл. 47, ал. 2' },
		{ k: 'notary', name: T.notary, note: T.notaryNote, v: notary, src: 'Тарифа за нотариалните такси, т. 8' },
		{ k: 'vat', name: T.vat, note: T.vatNote, v: notary * 0.2, src: 'ЗДДС' },
		{ k: 'reg', name: T.reg, note: T.regNote, v: price * 0.001, src: 'Тарифа за държавните такси, събирани от Агенцията по вписванията' },
		{ k: 'agent', name: T.agent, note: commission ? pc(commission) : T.agentNone, v: (price * commission) / 100 }
	];
	const total = rows.reduce((a, r) => a + r.v, 0);
	return { rows, total, rate, muniName };
}
