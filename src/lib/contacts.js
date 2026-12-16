// Contacts in one place. WhatsApp and Telegram = the owner's number …0006 (confirmed by Tyler).
// Telegram opens t.me/+<number>: works only if the owner's Telegram lets everyone find him by number;
// if he has a @username, put it in `telegram` — that link always works.
export const CONTACTS = {
	phones: [
		{ label: 'Болгария', labels: { en: 'Bulgaria', bg: 'България' }, tel: '+359895340006', text: '+359 895 340 006' },
	],
	/** null hides e-mail everywhere. sales@sea-estate.com is off until the Zoho mailbox gets forwarding (paid plan) */
	email: null,
	/** digits only, international format */
	whatsapp: '359895340006',
	/** '@username' or null; null falls back to the phone link t.me/+<number> */
	telegram: null
};

/** phone label in a language (label is Russian; labels holds en / bg) */
export const phoneLabel = (c, lang) => c.labels?.[lang] ?? c.label;

/** default first WhatsApp message per language */
export const WA_HELLO = {
	ru: 'Здравствуйте! Интересует недвижимость у моря в Болгарии.',
	en: 'Hello! I’m interested in property by the sea in Bulgaria.',
	bg: 'Здравейте! Интересувам се от имот край морето в България.'
};

/** WhatsApp chat with a ready first message */
export const waLink = (text = '') =>
	`https://wa.me/${CONTACTS.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

/** Telegram has no prefilled text for personal chats: open the chat itself */
export const tgLink = () =>
	CONTACTS.telegram ? `https://t.me/${CONTACTS.telegram.replace(/^@/, '')}` : `https://t.me/+${CONTACTS.whatsapp}`;
