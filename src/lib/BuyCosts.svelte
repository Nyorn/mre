<script>
	// One-off costs on top of the price + yearly costs; the visitor can try his own (negotiated) price.
	import { buyCosts } from '#lib/data/costs.js';
	import { trackOnce } from '#lib/track.js';
	let { price, place, fee = null, commission = 0 } = $props();
	let mine = $state(null);
	// no listing price yet («цена по запросу»): start from a round example the visitor overwrites
	const P = $derived(mine ?? price ?? 80000);
	const c = $derived(buyCosts(P, place, { commission }));
	const eur = (n) => `${Math.round(n).toLocaleString('ru-RU')} €`;
	const pct = (n) => `${((n / P) * 100).toFixed(1).replace('.', ',')} %`;
</script>

<div class="bc">
	<label class="pr">
		<span>Цена сделки</span>
		<span class="in">
			<input
				type="number"
				inputmode="numeric"
				min="1000"
				step="500"
				value={P}
				oninput={(e) => {
					const v = +e.currentTarget.value;
					mine = v >= 1000 ? v : null;
					trackOnce('calc_use', { object: location.pathname.split('/')[2] || '' });
				}}
				aria-label="Цена сделки, евро"
			/> €
		</span>
		{#if !price && !mine}<span class="reset">пример: впишите свою цену</span>{/if}
		{#if mine && mine !== price}<button class="reset" onclick={() => (mine = null)}>{price ? 'цена объявления' : 'сбросить'}</button>{/if}
	</label>

	<table>
		<tbody>
			{#each c.rows as r (r.k)}
				<tr>
					<th scope="row">{r.name}<small>{r.note}</small></th>
					<td>{r.v ? eur(r.v) : '0 €'}</td>
				</tr>
			{/each}
		</tbody>
		<tfoot>
			<tr>
				<th scope="row">Сверх цены</th>
				<td><b>{eur(c.total)}</b><small>{pct(c.total)}</small></td>
			</tr>
			<tr class="all">
				<th scope="row">Всего с покупкой</th>
				<td><b>{eur(P + c.total)}</b></td>
			</tr>
		</tfoot>
	</table>

	<div class="year">
		<p class="yh">Каждый год</p>
		<ul>
			<li><span>Поддержка комплекса</span><b>{fee ? eur(fee) : 'уточняем'}</b></li>
			<li><span>Налог на недвижимость и такса за мусор</span><b>по налоговой оценке</b></li>
		</ul>
		<p class="note">Налог на недвижимость в общине {c.muniName ?? ''} — 2,2 ‰ от налоговой оценки, она обычно в разы ниже рыночной цены. Такса за мусор с 2026 года считается по новым правилам общины. Точные суммы назовём по документам объекта.</p>
	</div>
	<p class="note">Не входят: перевод документов и юрист — по договорённости. Ставки — из официальных тарифов и решения общины на 2026 год.</p>
</div>

<style>
	.bc {
		display: grid;
		gap: 18px;
	}
	.pr {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 8px 16px;
		font-size: 13px;
		color: var(--muted);
	}
	.in {
		display: inline-flex;
		align-items: baseline;
		gap: 6px;
		font-size: 22px;
		color: var(--ink);
	}
	.in input {
		width: 8.5ch;
		background: transparent;
		border: 0;
		border-bottom: 1px solid var(--line);
		color: inherit;
		font: inherit;
		font-variant-numeric: tabular-nums;
		padding: 2px 0;
		-moz-appearance: textfield;
		appearance: textfield;
	}
	.in input::-webkit-inner-spin-button,
	.in input::-webkit-outer-spin-button {
		-webkit-appearance: none;
	}
	.in input:focus {
		outline: none;
		border-color: var(--accent);
	}
	.reset {
		background: none;
		border: 0;
		color: var(--accent);
		font: inherit;
		font-size: 12px;
		cursor: pointer;
		padding: 0;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 10px 0;
		border-bottom: 1px solid var(--line);
		vertical-align: baseline;
	}
	th {
		text-align: left;
		font-weight: 400;
		font-size: 15px;
	}
	th small,
	td small {
		display: block;
		font-size: 12px;
		color: var(--muted);
		margin-top: 2px;
	}
	td {
		text-align: right;
		white-space: nowrap;
		font-size: 15px;
	}
	tfoot th {
		color: var(--muted);
	}
	tfoot b {
		font-weight: 400;
		font-size: 20px;
		color: #ffd29a;
	}
	tfoot .all b {
		color: var(--ink);
	}
	.year {
		display: grid;
		gap: 8px;
	}
	.yh {
		font-size: 13px;
		color: var(--muted);
	}
	.year ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
	}
	.year li {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 8px 0;
		border-bottom: 1px solid var(--line);
		font-size: 15px;
	}
	.year b {
		font-weight: 400;
		text-align: right;
	}
	.note {
		font-size: 12px;
		color: var(--muted);
		line-height: 1.5;
	}
</style>
