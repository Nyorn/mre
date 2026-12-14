<script>
	import { waLink, tgLink, WA_HELLO } from '#lib/contacts.js';
	import { track as tr } from '#lib/track.js';
	import { pick } from '#lib/i18n/index.svelte.js';
	const DICT = {
		ru: { wa: 'Написать в WhatsApp', tg: 'Написать в Telegram' },
		en: { wa: 'Message us on WhatsApp', tg: 'Message us on Telegram' },
		bg: { wa: 'Пишете ни в WhatsApp', tg: 'Пишете ни в Telegram' }
	};
	const T = $derived(pick(DICT));
	/** text: first WhatsApp message (defaults to the greeting in the page language); compact: round icons only */
	let { text = '', compact = false, where = '' } = $props();
	const hello = $derived(text || pick(WA_HELLO));
	const track = (ch) => tr('messenger_click', { channel: ch, where: where || location.pathname });
</script>

<span class="ms" class:compact>
	<a class="wa" href={waLink(hello)} target="_blank" rel="noopener" onclick={() => track('whatsapp')} aria-label={T.wa}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.3Z" fill="currentColor"/></svg>
		{#if !compact}<span>WhatsApp</span>{/if}
	</a>
	<a class="tg" href={tgLink()} target="_blank" rel="noopener" onclick={() => track('telegram')} aria-label={T.tg}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.4 4.1 2.9 11.3c-1.3.5-1.3 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.3-.5-1.9-1.5-1.4ZM8.9 14l9.3-5.9c.5-.3.9-.1.5.2l-7.9 7.1-.3 3.3L8.9 14Z" fill="currentColor"/></svg>
		{#if !compact}<span>Telegram</span>{/if}
	</a>
</span>

<style>
	.ms {
		display: inline-flex;
		gap: 10px;
		flex-wrap: wrap;
		pointer-events: auto;
	}
	a {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 10px 16px;
		border: 1px solid var(--line);
		background: rgba(3, 9, 13, 0.45);
		backdrop-filter: blur(6px);
		color: var(--ink);
		text-decoration: none;
		font-size: 15px;
		transition:
			border-color 0.3s,
			color 0.3s;
	}
	a:hover {
		border-color: var(--accent);
		color: var(--accent);
	}
	svg {
		width: 18px;
		height: 18px;
		flex: none;
	}
	.compact {
		flex-wrap: nowrap; /* on narrow phones the two round icons stacked and covered the page text */
		flex: none;
	}
	.compact a {
		padding: 0;
		width: 46px;
		height: 46px;
		justify-content: center;
		border-radius: 50%;
	}
	.compact svg {
		width: 21px;
		height: 21px;
	}
</style>
