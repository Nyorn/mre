<script>
	// Scroll story in layers (Nano Banana visualisations): sky & sea far away, the terrace balustrade, the table in front.
	// Scrolling slides along the table — each step of the purchase has its own object — while morning turns to sunset.
	import { onMount } from 'svelte';
	import { pick } from '#lib/i18n/index.svelte.js';
	const DICT = {
		ru: { hint: 'Листайте вниз', steps: 'Шаги', step: 'Шаг', viz: 'визуализация' },
		en: { hint: 'Scroll down', steps: 'Steps', step: 'Step', viz: 'visualisation' },
		bg: { hint: 'Превъртете надолу', steps: 'Стъпки', step: 'Стъпка', viz: 'визуализация' }
	};
	const T = $derived(pick(DICT));
	let { steps, title, kicker, note = '' } = $props();
	const N = $derived(steps.length);
	let sec, pin;
	let s = $state(0); // 0 = title, 1..N = steps (eased, rests on whole numbers)
	let reduce = false;
	const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
	const smooth = (t) => t * t * (3 - 2 * t);
	// hold each step while it is read, glide between them
	const ease = (x) => {
		const i = Math.floor(x), f = x - i;
		return i + smooth(clamp((f - 0.3) / 0.4, 0, 1));
	};
	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		let raf = 0;
		const upd = () => {
			raf = 0;
			const r = sec.getBoundingClientRect();
			const p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
			const x = p * N;
			s = reduce ? Math.round(x) : ease(Math.min(N, x));
			const k = s / N;
			const st = pin.style;
			st.setProperty('--k', k.toFixed(4));
			st.setProperty('--s', s.toFixed(4));
		};
		const on = () => (raf ||= requestAnimationFrame(upd));
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		upd();
		return () => {
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
			cancelAnimationFrame(raf);
		};
	});
	const active = $derived(Math.round(s));
	// object i (1..N) sits in the middle at s = i, comes in from the right, leaves to the left
	const objX = (i) => clamp(i - s, -1.6, 1.6);
	const go = (i) => {
		const r = sec.getBoundingClientRect();
		const top = scrollY + r.top + (i / N) * (r.height - innerHeight);
		scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
	};
</script>

<section class="px" bind:this={sec} style:height="{(N + 1) * 115}vh" aria-label={title}>
	<div class="pin" bind:this={pin}>
		<div class="L far">
			<img src="/viz/px-far-1920.webp" srcset="/viz/px-far-960.webp 960w, /viz/px-far-1920.webp 1920w" sizes="120vw" alt="" />
			<img class="eve" src="/viz/px-far2-1920.webp" srcset="/viz/px-far2-960.webp 960w, /viz/px-far2-1920.webp 1920w" sizes="120vw" alt="" loading="lazy" />
		</div>
		<div class="L mid"><img src="/viz/px-mid.webp" alt="" /></div>
		<div class="L objs" aria-hidden="true">
			{#each steps as st, j}
				{@const x = objX(j + 1)}
				<img class="obj" src="/viz/px-o{j + 1}.webp" alt="" loading={j ? 'lazy' : 'eager'} style:--x={x} style:opacity={Math.max(0, 1 - Math.abs(x) * 0.8)} />
			{/each}
		</div>
		<div class="L table"></div>
		<div class="warm" aria-hidden="true"></div>
		<div class="shade" aria-hidden="true"></div>

		<div class="cards">
			<div class="card intro" class:on={active === 0} aria-hidden={active !== 0}>
				<p class="k">{kicker}</p>
				<h1>{title}</h1>
				{#if note}<p class="note">{note}</p>{/if}
				<p class="hint">{T.hint} <span aria-hidden="true">↓</span></p>
			</div>
			{#each steps as [t, d], j}
				<div class="card" class:on={active === j + 1}>
					<p class="n"><span>{String(j + 1).padStart(2, '0')}</span> / {String(N).padStart(2, '0')}</p>
					<h2>{t}</h2>
					<p class="d">{d}</p>
				</div>
			{/each}
		</div>

		<ol class="dots" aria-label={T.steps}>
			{#each steps as [t], j}
				<li><button class:on={active === j + 1} onclick={() => go(j + 1)} aria-label="{T.step} {j + 1}: {t}"></button></li>
			{/each}
		</ol>
		<p class="cap">{T.viz}</p>
	</div>
</section>

<style>
	.px {
		position: relative;
		width: 100%;
	}
	:global(body:has(.px) .sound) {
		display: none;
	}
	.pin {
		--k: 0;
		--s: 0;
		--u: min(1vw, 1.55vh);
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
		background: #c9b8a6;
		color: #f6f1e8;
	}
	.L {
		position: absolute;
		pointer-events: none;
		will-change: transform;
	}
	.L img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* far: sky and sea, barely moves; morning -> sunset */
	.far {
		inset: -6% -10%;
		transform: translate3d(calc(var(--k) * -4vw), calc(var(--k) * 2vh), 0) scale(calc(1.06 - var(--k) * 0.04));
	}
	.far .eve {
		position: absolute;
		inset: 0;
		opacity: clamp(0, calc((var(--k) - 0.35) * 1.7), 1);
	}
	/* the balustrade: middle distance. Sized in --u (vw, capped by height) so wide screens don't blow it up;
	   anchored right — on wide screens it ends in the bougainvillea on the left, behind the text */
	.mid {
		right: calc(-12 * var(--u));
		width: calc(124 * var(--u));
		/* the balustrade foot hides behind the table edge (table height = 18.3 u) */
		bottom: calc(13.3 * var(--u) - 4vh);
		transform: translate3d(calc(var(--k) * -12vw), calc(var(--k) * 3vh), 0);
	}
	.mid img {
		height: auto;
	}
	/* the table edge in front moves the most; repeats sideways */
	.table {
		left: -12%;
		right: -30%;
		bottom: -4vh;
		height: calc(18.3 * var(--u));
		background: url(/viz/px-table.webp) no-repeat left bottom / 100% 100%; /* stretched a little on wide screens: wood grain hides it, a repeat shows the tile's rounded end */
		transform: translate3d(calc(var(--k) * -26vw), 0, 0);
	}
	.objs {
		inset: 0;
	}
	.objs .obj {
		position: absolute;
		left: 63%;
		bottom: calc(15.5 * var(--u) - 4vh);
		width: min(30 * var(--u), 500px);
		height: auto !important;
		object-fit: contain;
		transform: translate3d(calc(-50% + var(--x) * 62vw), 0, 0);
		filter: drop-shadow(0 18px 18px rgba(40, 24, 10, 0.35));
	}
	/* sunset warmth over everything as the story ends */
	.warm {
		position: absolute;
		inset: 0;
		background: radial-gradient(90% 70% at 70% 40%, rgba(255, 150, 70, 0.28), transparent 70%);
		opacity: clamp(0, calc((var(--k) - 0.4) * 1.6), 1);
		mix-blend-mode: soft-light;
	}
	.shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgba(8, 16, 20, 0.62) 0%, rgba(8, 16, 20, 0.3) 38%, transparent 60%);
	}
	.cards {
		position: absolute;
		left: var(--gutter);
		top: 50%;
		transform: translateY(-50%);
		width: min(500px, 42vw);
		height: 60vh;
	}
	.card {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 16px;
		opacity: 0;
		transform: translateY(18px);
		transition: opacity 0.55s var(--ease), transform 0.7s var(--ease);
		pointer-events: none;
		text-shadow: 0 1px 18px rgba(0, 0, 0, 0.35);
	}
	.card.on {
		opacity: 1;
		transform: none;
		pointer-events: auto;
	}
	.k {
		color: var(--accent);
		font-size: 14px;
	}
	h1 {
		font-size: clamp(42px, 6vw, 88px);
		font-weight: 500;
		line-height: 0.95;
		letter-spacing: -0.045em;
	}
	.note {
		font-size: 13px;
		color: rgba(246, 241, 232, 0.75);
		border: 1px solid rgba(246, 241, 232, 0.3);
		padding: 6px 10px;
		align-self: flex-start;
	}
	.hint {
		font-size: 14px;
		color: rgba(246, 241, 232, 0.75);
	}
	.n {
		font-size: 14px;
		color: rgba(246, 241, 232, 0.65);
		font-variant-numeric: tabular-nums;
	}
	.n span {
		color: var(--accent);
		font-size: 44px;
		font-weight: 500;
		letter-spacing: -0.03em;
		margin-right: 4px;
	}
	h2 {
		font-size: clamp(30px, 3.4vw, 48px);
		font-weight: 500;
		line-height: 1.02;
		letter-spacing: -0.03em;
	}
	.d {
		font-size: 17px;
		line-height: 1.6;
		color: rgba(246, 241, 232, 0.9);
	}
	.dots {
		position: absolute;
		right: var(--gutter);
		top: 50%;
		transform: translateY(-50%);
		list-style: none;
		display: grid;
		gap: 4px;
	}
	.dots button {
		display: block;
		width: 24px;
		height: 24px;
		position: relative;
	}
	.dots button::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: 6px;
		height: 6px;
		margin: -3px 0 0 -3px;
		border-radius: 50%;
		background: rgba(246, 241, 232, 0.45);
		transition: transform 0.4s var(--ease), background 0.4s;
	}
	.dots button.on::after {
		background: var(--accent);
		transform: scale(1.6);
	}
	.cap {
		position: absolute;
		right: 12px;
		bottom: 10px;
		font-size: 11px;
		letter-spacing: 0.08em;
		color: rgba(255, 255, 255, 0.72);
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.6);
	}
	@media (max-width: 760px) {
		.shade {
			background: linear-gradient(to top, rgba(8, 16, 20, 0.85) 0%, rgba(8, 16, 20, 0.55) 40%, transparent 62%);
		}
		.cards {
			top: auto;
			bottom: 0;
			transform: none;
			width: auto;
			right: var(--gutter);
			height: 50svh;
		}
		.card {
			justify-content: flex-end;
			padding-bottom: 34px;
			gap: 12px;
		}
		.d {
			font-size: 16px;
		}
		.n span {
			font-size: 34px;
		}
		.objs .obj {
			left: 56%;
			bottom: 43%;
			width: 58vw;
			transform: translate3d(calc(-50% + var(--x) * 90vw), 0, 0);
		}
		.mid {
			left: -60%;
			right: -60%;
			width: auto;
			bottom: 47%;
		}
		.table {
			left: -90%;
			right: -90%;
			bottom: 0;
			/* the table edge plus its dark front down to the screen bottom: no sea under the table */
			height: calc(36% + 36vw);
			background:
				url(/viz/px-table.webp) no-repeat left top / 100% 36vw,
				linear-gradient(#5a4836 calc(36vw - 2px), #2a2119 calc(36vw + 30px), #0e1114);
		}
		.dots {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.L,
		.obj {
			transition: none;
		}
	}
</style>
