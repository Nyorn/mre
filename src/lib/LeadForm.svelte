<script>
	// Netlify Forms: the static HTML contains the form, Netlify picks it up at deploy.
	// Every field name must exist in every prerendered copy, so groups not shown go in as hidden empties.
	import Messengers from '#lib/Messengers.svelte';
	import { track, trackOnce } from '#lib/track.js';
	/** ask: which chip groups to show — purpose, budget, visit */
	let { subject = 'Общий вопрос', ask = ['purpose', 'budget'], waText = '' } = $props();
	let status = $state('idle'); // idle | sending | done | error
	const GROUPS = {
		purpose: { label: 'Зачем покупаете', opts: ['Для жизни', 'Для отдыха', 'Для сдачи', 'Вложение'] },
		budget: { label: 'Бюджет', opts: ['до 80 000 €', '80–150 000 €', 'больше 150 000 €'] },
		visit: { label: 'Как показать', opts: ['Вживую', 'По видеосвязи', 'Пока только вопрос'] }
	};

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
	<p class="done" role="status">Спасибо! Ответим в течение рабочего дня.</p>
{:else}
	<form name="lead" method="POST" data-netlify="true" netlify-honeypot="company" onsubmit={submit} onfocusin={() => trackOnce('lead_start', { subject })}>
		<input type="hidden" name="form-name" value="lead" />
		<input type="hidden" name="subject" value={subject} />
		<p class="visually-hidden"><label>Не заполняйте: <input name="company" tabindex="-1" autocomplete="off" /></label></p>
		{#each Object.entries(GROUPS) as [name, g]}
			{#if ask.includes(name)}
				<fieldset class="wide">
					<legend>{g.label}</legend>
					<div class="chips">
						{#each g.opts as o}
							<label class="chip"><input type="radio" {name} value={o} /><span>{o}</span></label>
						{/each}
					</div>
				</fieldset>
			{:else}
				<input type="hidden" {name} value="" />
			{/if}
		{/each}
		<label>
			<span>Имя</span>
			<input name="name" required autocomplete="name" />
		</label>
		<label>
			<span>Телефон, WhatsApp или Telegram</span>
			<input name="contact" required autocomplete="tel" />
		</label>
		<label class="wide">
			<span>Вопрос (необязательно)</span>
			<textarea name="message" rows="3"></textarea>
		</label>
		<button class="cta" type="submit" disabled={status === 'sending'}>
			<span>{status === 'sending' ? 'Отправляем…' : 'Отправить'}</span><span class="arr">→</span>
		</button>
		<p class="legal wide">
			Отправляя форму, вы соглашаетесь, что мы используем эти данные, чтобы ответить вам. Подробнее в
			<a href="/konfidencialnost">политике конфиденциальности</a>.
		</p>
		{#if status === 'error'}<p class="err" role="alert">Не отправилось. Попробуйте ещё раз или напишите нам напрямую.</p>{/if}
	</form>
{/if}
<div class="alt">
	<span>Или напишите в мессенджер:</span>
	<Messengers text={waText || 'Здравствуйте! Интересует недвижимость у моря в Болгарии.'} where={subject} />
</div>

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
