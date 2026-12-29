<script>
	import { reopenConsent } from '#lib/consent.svelte.js';
	import { L, lang, pick } from '#lib/i18n/index.svelte.js';
	import { page } from '$app/state';
	const DICT = {
		ru: {
			copy: '© 2026 Sea Estate · Недвижимость у моря · Болгария',
			docs: 'Документы',
			privacy: 'Конфиденциальность',
			cookies: 'Настройки cookies',
			note: 'Фото и видео объектов: реальная съёмка. Сгенерированные изображения подписаны «визуализация».'
		},
		en: {
			copy: '© 2026 Sea Estate · Property by the sea · Bulgaria',
			docs: 'Documents',
			privacy: 'Privacy',
			cookies: 'Cookie settings',
			note: 'Property photos and videos are real footage. Generated images are labelled “visualisation”.'
		},
		bg: {
			copy: '© 2026 Sea Estate · Имоти край морето · България',
			docs: 'Документи',
			privacy: 'Поверителност',
			cookies: 'Настройки на бисквитките',
			note: 'Снимките и видеата на имотите са реални. Генерираните изображения са с надпис „визуализация“.'
		}
	};
	const T = $derived(pick(DICT));
</script>

<footer class="foot">
	<span>{T.copy}</span>
	<nav aria-label={T.docs}>
		{#if page.data.journal && lang() === 'ru'}<a href="/zhurnal">Журнал</a>{/if}
		<a href={L('/konfidencialnost')}>{T.privacy}</a>
		<button onclick={reopenConsent}>{T.cookies}</button>
	</nav>
	<span class="note">{T.note}</span>
</footer>

<style>
	.foot {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 12px 28px;
		padding: 28px 0 34px;
		border-top: 1px solid var(--line);
		font-size: 12.5px;
		color: var(--muted);
		pointer-events: auto;
	}
	nav {
		display: flex;
		gap: 18px;
	}
	a,
	button {
		color: var(--ink);
		font-size: 12.5px;
		text-decoration: underline;
		text-decoration-color: var(--line);
		text-underline-offset: 3px;
		padding: 0;
	}
	a:hover,
	button:hover {
		color: var(--accent);
	}
	.note {
		flex-basis: 100%;
	}
</style>
