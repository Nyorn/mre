<script>
	import { consent, initConsent, choose } from '#lib/consent.svelte.js';
	import { onMount } from 'svelte';
	import { stage } from '#lib/stage/state.svelte.js';
	onMount(initConsent);
	// not over the loader / the 3D reveal: ask a couple of seconds after the scene is up
	let late = $state(false);
	$effect(() => {
		if (!stage.ready || late) return;
		const t = setTimeout(() => (late = true), stage.webgl ? 2600 : 300);
		return () => clearTimeout(t);
	});
</script>

{#if consent.open && late}
	<div class="cb" role="dialog" aria-live="polite" aria-label="Настройки cookies">
		<p>
			Необходимые cookies нужны, чтобы сайт работал. Статистику (Google, Matomo) включаем только с вашего согласия — она
			помогает понять, что читают и где неудобно. <a href="/konfidencialnost#cookies">Подробнее</a>
		</p>
		<div class="b">
			<button class="pri" onclick={() => choose('all')}>Принять всё</button>
			<button onclick={() => choose('necessary')}>Только необходимые</button>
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
		background: rgba(6, 19, 26, 0.94);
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
	@media (max-width: 760px) {
		.cb {
			bottom: max(12px, env(safe-area-inset-bottom));
		}
	}
</style>
