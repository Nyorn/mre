<script>
	// Ask for a live video viewing: apartment, day, Bulgarian time → a ready WhatsApp message or the lead form.
	// It is a request, not a booking: the managers confirm the time in their reply.
	import { onMount } from 'svelte';
	import LeadForm from '#lib/LeadForm.svelte';
	import { waLink } from '#lib/contacts.js';
	import { track } from '#lib/track.js';
	import { lang, pick, LOCALE } from '#lib/i18n/index.svelte.js';

	/** items: [{ slug, label, title, ru }] — label for the chip, title for the message, ru for the managers' Telegram */
	let { items, where = 'home' } = $props();
	const HOURS = [10, 12, 14, 16, 18];
	const ZONE = 'Europe/Sofia';
	const DICT = {
		ru: {
			flat: 'Какую квартиру показать',
			day: 'День',
			time: 'Время по Болгарии',
			local: (t) => `У вас это будет ${t}`,
			msg: (f, d, t) => `Здравствуйте! Хочу посмотреть по видео: ${f}. Удобное время: ${d}, ${t} по Болгарии. Подойдёт?`,
			wa: 'Попросить показ в WhatsApp',
			call: 'Оставить телефон вместо WhatsApp',
			note: 'Время подтвердим в ответном сообщении. Если оно занято, предложим другое.'
		},
		en: {
			flat: 'Which apartment to show',
			day: 'Day',
			time: 'Time in Bulgaria',
			local: (t) => `That is ${t} your time`,
			msg: (f, d, t) => `Hello! I’d like a video viewing: ${f}. A good time for me: ${d}, ${t} Bulgarian time. Would that work?`,
			wa: 'Request a viewing on WhatsApp',
			call: 'Leave a phone number instead',
			note: 'We’ll confirm the time in our reply. If it’s taken, we’ll suggest another.'
		},
		bg: {
			flat: 'Кой апартамент да покажем',
			day: 'Ден',
			time: 'Българско време',
			local: (t) => `При вас ще бъде ${t}`,
			msg: (f, d, t) => `Здравейте! Искам оглед по видео: ${f}. Удобно време: ${d}, ${t} българско време. Става ли?`,
			wa: 'Заявете оглед в WhatsApp',
			call: 'Оставете телефон вместо WhatsApp',
			note: 'Ще потвърдим часа в отговора си. Ако е зает, ще предложим друг.'
		}
	};
	const T = $derived(pick(DICT));
	let flat = $state(0);
	let day = $state(0);
	let hour = $state(14);
	/** noon UTC of the next six days on the Bulgarian calendar; filled in the browser, the page itself is prerendered */
	let days = $state([]);
	onMount(() => {
		const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date()).split('-').map(Number);
		days = Array.from({ length: 6 }, (_, i) => Date.UTC(y, m - 1, d + 1 + i, 12));
	});
	const dayText = (t, l, opt) => new Intl.DateTimeFormat(l, { timeZone: 'UTC', ...opt }).format(new Date(t));
	const LONG = { weekday: 'long', day: 'numeric', month: 'long' };
	const it = $derived(items[flat] ?? items[0]);
	const hh = $derived(`${hour}:00`);
	/** the same moment on the visitor's clock, only when it differs */
	const local = $derived.by(() => {
		if (!days.length) return '';
		const base = days[day] + (hour - 12) * 36e5; // the Bulgarian hour read as UTC
		const shown = +new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', hour12: false }).format(new Date(base));
		const at = new Date(base - (((shown - hour + 24) % 24) * 36e5));
		const f = (z) => new Intl.DateTimeFormat(LOCALE[lang()], { timeZone: z, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(at);
		const mine = f(undefined);
		return mine === f(ZONE) ? '' : mine;
	});
	const msg = $derived(days.length ? T.msg(it.title, dayText(days[day], LOCALE[lang()], LONG), hh) : '');
	const slot = $derived(days.length ? `${dayText(days[day], 'ru-RU', LONG)}, ${hh} по Болгарии` : '');
</script>

<div class="vc">
	{#if items.length > 1}
		<fieldset>
			<legend>{T.flat}</legend>
			<div class="opt">{#each items as x, i (x.slug)}<label><input type="radio" name="vc-flat" value={i} bind:group={flat} /><span>{x.label}</span></label>{/each}</div>
		</fieldset>
	{/if}
	<fieldset>
		<legend>{T.day}</legend>
		<div class="opt days">
			{#each days as d, i (d)}
				<label><input type="radio" name="vc-day" value={i} bind:group={day} /><span><b>{dayText(d, LOCALE[lang()], { weekday: 'short' })}</b>{dayText(d, LOCALE[lang()], { day: 'numeric', month: 'short' })}</span></label>
			{/each}
		</div>
	</fieldset>
	<fieldset>
		<legend>{T.time}</legend>
		<div class="opt">{#each HOURS as h (h)}<label><input type="radio" name="vc-hour" value={h} bind:group={hour} /><span>{h}:00</span></label>{/each}</div>
		<p class="local" aria-live="polite">{local ? T.local(local) : ''}</p>
	</fieldset>
	<a class="go" href={waLink(msg)} target="_blank" rel="noopener" onclick={() => track('messenger_click', { channel: 'whatsapp', where: `video-${where}` })}>{T.wa}</a>
	<p class="note">{T.note}</p>
	<details>
		<summary>{T.call}</summary>
		<LeadForm subject="Видеопоказ: {it.ru}" ask={[]} alt={false} preset={{ visit: 'По видеосвязи' }} {slot} />
	</details>
</div>

<style>
	.vc {
		font-size: 16px;
		line-height: 1.5;
	}
	fieldset {
		border: 0;
		margin-bottom: 20px;
		min-width: 0;
	}
	legend {
		font-weight: 500;
		margin-bottom: 10px;
		color: var(--ink);
	}
	.opt {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.days {
		min-height: 62px;
	}
	.opt label {
		cursor: pointer;
		position: relative;
	}
	.opt input {
		position: absolute;
		opacity: 0;
	}
	.opt span {
		display: flex;
		align-items: center;
		min-height: 46px;
		padding: 0 16px;
		color: var(--ink);
		box-shadow: inset 0 0 0 1px var(--line);
		font-variant-numeric: tabular-nums;
	}
	.days span {
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		min-height: 62px;
		padding: 0 14px;
		font-size: 15px;
		line-height: 1.3;
	}
	.days b {
		font-weight: 600;
	}
	.opt input:checked + span {
		background: var(--ink);
		color: var(--ground);
	}
	.opt input:focus-visible + span {
		outline: 3px solid var(--accent);
		outline-offset: 2px;
	}
	.local {
		min-height: 24px;
		margin-top: 8px;
		color: var(--muted);
		font-size: 15px;
	}
	.go {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 52px;
		padding: 0 24px;
		background: var(--ink);
		color: var(--ground);
		text-decoration: none;
		font-weight: 500;
		text-align: center;
	}
	.go:hover {
		background: var(--accent);
	}
	.note {
		margin-top: 12px;
		color: var(--muted);
		font-size: 15px;
		max-width: 52ch;
	}
	details {
		margin-top: 8px;
	}
	summary {
		cursor: pointer;
		padding: 12px 0;
		font-weight: 500;
	}
	details[open] summary {
		margin-bottom: 8px;
	}
	@media (max-width: 480px) {
		.days {
			display: grid;
			grid-template-columns: repeat(3, 1fr);
		}
		.go {
			width: 100%;
		}
	}
</style>
