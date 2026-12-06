<script>
	import { reopenConsent } from '#lib/consent.svelte.js';
</script>

<footer class="foot">
	<span>© 2026 Sea Estate · Недвижимость у моря · Болгария</span>
	<nav aria-label="Документы">
		<a href="/konfidencialnost">Конфиденциальность</a>
		<button onclick={reopenConsent}>Настройки cookies</button>
	</nav>
	<span class="note">Фото и видео объектов — реальная съёмка. Сгенерированные изображения подписаны «визуализация».</span>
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
