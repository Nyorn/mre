<script>
	import { consent, initConsent, choose } from '#lib/consent.svelte.js';
	import { onMount } from 'svelte';
	import { stage } from '#lib/stage/state.svelte.js';
	import { L, path, pick } from '#lib/i18n/index.svelte.js';
	const DICT = {
		ru: {
			aria: 'Настройки cookies',
			text: 'Статистику (Google, Matomo) включаем только с вашего согласия, необходимые cookies работают всегда.',
			more: 'Подробнее',
			all: 'Принять всё',
			necessary: 'Только необходимые'
		},
		en: {
			aria: 'Cookie settings',
			text: 'We switch on statistics (Google, Matomo) only with your consent. Necessary cookies are always on.',
			more: 'Learn more',
			all: 'Accept all',
			necessary: 'Necessary only'
		},
		bg: {
			aria: 'Настройки на бисквитките',
			text: 'Включваме статистиката (Google, Matomo) само с вашето съгласие, а необходимите бисквитки работят винаги.',
			more: 'Научете повече',
			all: 'Приемам всички',
			necessary: 'Само необходимите'
		}
	};
	const T = $derived(pick(DICT));
	onMount(initConsent);
	// not over the loader / the 3D reveal: ask as the curtain lifts
	let late = $state(false);
	$effect(() => {
		if ((!stage.ready && path() !== '/') || late) return; // the home page has no 3D to wait for
		const t = setTimeout(() => (late = true), stage.webgl ? 900 : 300);
		return () => clearTimeout(t);
	});
</script>

{#if consent.open && late}
	<div class="cb" data-avoid role="dialog" aria-live="polite" aria-label={T.aria}>
		<p>
			{T.text} <a href={L('/konfidencialnost#cookies')}>{T.more}</a>
		</p>
		<div class="b">
			<button class="pri" onclick={() => choose('all')}>{T.all}</button>
			<button onclick={() => choose('necessary')}>{T.necessary}</button>
		</div>
	</div>
{/if}

<style>
	.cb {
		position: fixed;
		left: var(--gutter);
		bottom: 20px;
		z-index: 70;
		width: min(460px, calc(100vw - 2 * var(--gutter)));
		display: grid;
		gap: 14px;
		padding: 18px 20px;
		background: var(--bar, rgba(6, 19, 26, 0.94));
		backdrop-filter: blur(10px);
		border: 1px solid var(--line);
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
	}
	p {
		font-size: 13.5px;
		line-height: 1.5;
		color: var(--muted);
	}
	p a {
		color: var(--ink);
		text-underline-offset: 3px;
	}
	.b {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}
	button {
		padding: 10px 16px;
		border: 1px solid var(--line);
		font-size: 14px;
		color: var(--ink);
	}
	button.pri {
		border-color: var(--accent);
		background: rgba(255, 190, 120, 0.14);
	}
	button:hover {
		border-color: var(--accent);
	}
	/* desktop: bottom centre, clear of the page controls on the left and the CTA/video on the right */
	@media (min-width: 1260px) {
		.cb {
			left: 50%;
			bottom: 16px;
			translate: -50% 0;
			width: clamp(400px, calc(100vw - 860px), 500px);
			gap: 10px;
			padding: 14px 18px;
		}
		button {
			padding: 8px 14px;
		}
	}
	@media (max-width: 760px) {
		.cb {
			bottom: max(12px, env(safe-area-inset-bottom));
		}
	}
</style>
