<script>
	// Netlify Forms: the static HTML contains the form, Netlify picks it up at deploy.
	// Every field name must exist in every prerendered copy, so groups not shown go in as hidden empties.
	import Messengers from '#lib/Messengers.svelte';
	import { track, trackOnce } from '#lib/track.js';
	import { lang, L, pick } from '#lib/i18n/index.svelte.js';
	/** preset: values for groups chosen outside the form (Russian, as in GROUPS); alt: show the messenger row */
	/** slot: requested time of a video viewing, Russian text for the managers */
	/** ask: which chip groups to show — purpose, budget, visit. subject goes to the managers' Telegram: keep it Russian */
	let { subject = 'Общий вопрос', ask = ['purpose', 'budget'], waText = '', preset = {}, alt = true, slot = '' } = $props();
	let status = $state('idle'); // idle | sending | done | error
	// chip values stay Russian (managers read them in Telegram); only the visible labels follow the page language
	const GROUPS = {
		purpose: ['Для жизни', 'Для отдыха', 'Для сдачи', 'Вложение'],
		budget: ['до 80 000 €', '80–150 000 €', 'больше 150 000 €'],
		visit: ['Вживую', 'По видеосвязи', 'Пока только вопрос']
	};
	const DICT = {
		ru: {
			groups: {
				purpose: { label: 'Зачем покупаете', opts: ['Для жизни', 'Для отдыха', 'Для сдачи', 'Вложение'] },
				budget: { label: 'Бюджет', opts: ['до 80 000 €', '80–150 000 €', 'больше 150 000 €'] },
				visit: { label: 'Как показать', opts: ['Вживую', 'По видеосвязи', 'Пока только вопрос'] }
			},
			done: 'Спасибо! Ответим в течение рабочего дня.',
			honey: 'Не заполняйте:',
			name: 'Имя',
			contact: 'Телефон, WhatsApp или Telegram',
			message: 'Вопрос (необязательно)',
			sending: 'Отправляем…',
			send: 'Отправить',
			legal: 'Отправляя форму, вы соглашаетесь, что мы используем эти данные, чтобы ответить вам. Подробнее в',
			policy: 'политике конфиденциальности',
			err: 'Не отправилось. Попробуйте ещё раз или напишите нам напрямую.',
			alt: 'Или напишите в мессенджер:'
		},
		en: {
			groups: {
				purpose: { label: 'Why are you buying', opts: ['To live in', 'For holidays', 'To let', 'As an investment'] },
				budget: { label: 'Budget', opts: ['up to 80 000 €', '80–150 000 €', 'over 150 000 €'] },
				visit: { label: 'How would you like to view', opts: ['In person', 'By video call', 'Just a question for now'] }
			},
			done: 'Thank you! We will reply within a working day.',
			honey: 'Leave this empty:',
			name: 'Name',
			contact: 'Phone, WhatsApp or Telegram',
			message: 'Question (optional)',
			sending: 'Sending…',
			send: 'Send',
			legal: 'By sending this form, you agree that we will use these details to reply to you. More in our',
			policy: 'privacy policy',
			err: 'Something went wrong. Please try again or message us directly.',
			alt: 'Or message us:'
		},
		bg: {
			groups: {
				purpose: { label: 'За какво купувате', opts: ['За живеене', 'За почивка', 'За отдаване под наем', 'Като инвестиция'] },
				budget: { label: 'Бюджет', opts: ['до 80 000 €', '80–150 000 €', 'над 150 000 €'] },
				visit: { label: 'Как да ви покажем имота', opts: ['На място', 'По видеовръзка', 'Засега само въпрос'] }
			},
			done: 'Благодарим ви! Ще отговорим в рамките на един работен ден.',
			honey: 'Не попълвайте:',
			name: 'Име',
			contact: 'Телефон, WhatsApp или Telegram',
			message: 'Въпрос (по желание)',
			sending: 'Изпращаме…',
			send: 'Изпрати',
			legal: 'С изпращането на формата се съгласявате да използваме тези данни, за да ви отговорим. Повече в',
			policy: 'политиката за поверителност',
			err: 'Формата не се изпрати. Опитайте отново или ни пишете директно.',
			alt: 'Или ни пишете в месинджър:'
		}
	};
	const T = $derived(pick(DICT));

	async function submit(e) {
		e.preventDefault();
		const form = e.currentTarget;
		status = 'sending';
		try {
			const body = new URLSearchParams(new FormData(form)).toString();
			const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
			if (!r.ok) throw new Error(String(r.status));
			status = 'done';
			track('lead_submit', { subject, where: location.pathname });
			form.reset();
		} catch {
			status = 'error';
		}
	}
</script>

{#if status === 'done'}
	<p class="done" role="status">{T.done}</p>
{:else}
	<form name="lead" method="POST" data-netlify="true" netlify-honeypot="company" onsubmit={submit} onfocusin={() => trackOnce('lead_start', { subject })}>
		<input type="hidden" name="form-name" value="lead" />
		<input type="hidden" name="subject" value={subject} />
		<input type="hidden" name="lang" value={lang()} />
		<input type="hidden" name="slot" value={slot} />
		<p class="visually-hidden"><label>{T.honey} <input name="company" tabindex="-1" autocomplete="off" /></label></p>
		{#each Object.entries(GROUPS) as [name, values]}
			{#if ask.includes(name)}
				<fieldset class="wide">
					<legend>{T.groups[name].label}</legend>
					<div class="chips">
						{#each values as o, i}
							<label class="chip"><input type="radio" {name} value={o} /><span>{T.groups[name].opts[i]}</span></label>
						{/each}
					</div>
				</fieldset>
			{:else}
				<input type="hidden" {name} value={preset[name] ?? ''} />
			{/if}
		{/each}
		<label>
			<span>{T.name}</span>
			<input name="name" required autocomplete="name" />
		</label>
		<label>
			<span>{T.contact}</span>
			<input name="contact" required autocomplete="tel" />
		</label>
		<label class="wide">
			<span>{T.message}</span>
			<textarea name="message" rows="3"></textarea>
		</label>
		<button class="cta" type="submit" disabled={status === 'sending'}>
			<span>{status === 'sending' ? T.sending : T.send}</span><span class="arr">→</span>
		</button>
		<p class="legal wide">
			{T.legal}
			<a href={L('/konfidencialnost')}>{T.policy}</a>.
		</p>
		{#if status === 'error'}<p class="err" role="alert">{T.err}</p>{/if}
	</form>
{/if}
{#if alt}
	<div class="alt">
		<span>{T.alt}</span>
		<Messengers text={waText} where={subject} />
	</div>
{/if}

<style>
	fieldset {
		border: 0;
		display: grid;
		gap: 8px;
	}
	legend {
		font-size: 13px;
		color: var(--muted);
		margin-bottom: 8px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chip {
		display: inline-flex;
		cursor: pointer;
		font-size: 14px;
		color: var(--ink);
	}
	.chip input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.chip span {
		padding: 8px 14px;
		border: 1px solid var(--line);
		border-radius: 999px;
		transition:
			border-color 0.25s,
			background 0.25s;
	}
	.chip:hover span {
		border-color: rgba(255, 199, 122, 0.6);
	}
	.chip input:checked + span {
		border-color: var(--accent);
		background: rgba(255, 190, 120, 0.16);
	}
	.chip input:focus-visible + span {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.legal {
		font-size: 12px;
		line-height: 1.5;
		color: var(--muted);
	}
	.legal a {
		color: var(--ink);
		text-underline-offset: 3px;
	}
	.alt {
		display: flex;
		align-items: center;
		gap: 14px;
		flex-wrap: wrap;
		margin-top: 22px;
		padding-top: 18px;
		border-top: 1px solid var(--line);
		font-size: 13px;
		color: var(--muted);
	}
	form {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	label {
		display: grid;
		gap: 6px;
		font-size: 13px;
		color: var(--muted);
	}
	.wide {
		grid-column: 1 / -1;
	}
	input,
	textarea {
		background: transparent;
		border: 0;
		border-bottom: 1px solid var(--line);
		padding: 10px 0;
		font-size: 17px;
		color: var(--ink);
		border-radius: 0;
		resize: vertical;
	}
	input:focus,
	textarea:focus {
		outline: none;
		border-color: var(--accent);
	}
	button {
		justify-self: start;
	}
	.err,
	.done {
		grid-column: 1 / -1;
		font-size: 15px;
	}
	.done {
		color: var(--accent);
		font-size: 18px;
	}
	@media (max-width: 560px) {
		form {
			grid-template-columns: 1fr;
		}
	}
</style>
