<script>
	// One-off costs on top of the price + yearly costs; the visitor can try his own (negotiated) price.
	import { buyCosts } from '#lib/data/costs.js';
	import { muniLabel } from '#lib/data/costs.js';
	import { trackOnce } from '#lib/track.js';
	import { lang, path, pick, F } from '#lib/i18n/index.svelte.js';
	const DICT = {
		ru: {
			price: 'Цена сделки',
			priceAria: 'Цена сделки, евро',
			example: 'пример: впишите свою цену',
			listing: 'цена объявления',
			reset: 'сбросить',
			over: 'Сверх цены',
			all: 'Всего с покупкой',
			year: 'Каждый год',
			fee: 'Поддержка комплекса',
			tbc: 'уточняем',
			tax: 'Налог на недвижимость и такса за мусор',
			byVal: 'по налоговой оценке',
			taxNote: (m) => `Налог на недвижимость${m ? ` в общине ${m}` : ''}: 2,2 ‰ от налоговой оценки. Оценка обычно в разы ниже рыночной цены. Такса за мусор с 2026 года считается по новым правилам общины. Точные суммы назовём по документам объекта.`,
			excl: 'Не входят перевод документов и услуги юриста, их стоимость по договорённости. Ставки взяты из официальных тарифов и решения общины на 2026 год.'
		},
		en: {
			price: 'Sale price',
			priceAria: 'Sale price, euros',
			example: 'example: enter your own price',
			listing: 'listed price',
			reset: 'reset',
			over: 'On top of the price',
			all: 'Total with the purchase',
			year: 'Every year',
			fee: 'Maintenance fee',
			tbc: 'to be confirmed',
			tax: 'Property tax and waste collection fee',
			byVal: 'based on tax valuation',
			taxNote: (m) => `Property tax${m ? ` in ${m} municipality` : ''} is 2.2‰ of the tax valuation, which is usually several times lower than the market price. From 2026 the waste collection fee is calculated under the municipality's new rules. We will give you the exact amounts from the property's documents.`,
			excl: "Not included: document translation and a lawyer's services, priced by agreement. Rates are taken from the official tariffs and the municipality's decision for 2026."
		},
		bg: {
			price: 'Цена на сделката',
			priceAria: 'Цена на сделката, евро',
			example: 'пример: въведете своя цена',
			listing: 'цената от обявата',
			reset: 'нулиране',
			over: 'Над цената',
			all: 'Общо с покупката',
			year: 'Всяка година',
			fee: 'Такса поддръжка',
			tbc: 'уточняваме',
			tax: 'Данък върху недвижимите имоти и такса битови отпадъци',
			byVal: 'по данъчната оценка',
			taxNote: (m) => `Данъкът върху недвижимите имоти${m ? ` в община ${m}` : ''} е 2,2 ‰ от данъчната оценка, която обикновено е в пъти по-ниска от пазарната цена. От 2026 г. таксата за битови отпадъци се изчислява по новите правила на общината. Точните суми ще ви кажем по документите на имота.`,
			excl: 'Не са включени преводът на документи и услугите на адвокат, цената им е по договаряне. Ставките са взети от официалните тарифи и решението на общината за 2026 г.'
		}
	};
	const T = $derived(pick(DICT));
	let { price, place, fee = null, commission = 0 } = $props();
	let mine = $state(null);
	// no listing price yet («цена по запросу»): start from a round example the visitor overwrites
	const P = $derived(mine ?? price ?? 80000);
	const c = $derived(buyCosts(P, place, { commission, lang: lang() }));
	const eur = (n) => F().eur(n);
	const pct = (n) => `${F().num((n / P) * 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${lang() === 'en' ? '' : '\u00a0'}%`;
</script>

<div class="bc">
	<label class="pr">
		<span>{T.price}</span>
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
					trackOnce('calc_use', { object: path().split('/')[2] || '' });
				}}
				aria-label={T.priceAria}
			/> €
		</span>
		{#if !price && !mine}<span class="reset">{T.example}</span>{/if}
		{#if mine && mine !== price}<button class="reset" onclick={() => (mine = null)}>{price ? T.listing : T.reset}</button>{/if}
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
				<th scope="row">{T.over}</th>
				<td><b>{eur(c.total)}</b><small>{pct(c.total)}</small></td>
			</tr>
			<tr class="all">
				<th scope="row">{T.all}</th>
				<td><b>{eur(P + c.total)}</b></td>
			</tr>
		</tfoot>
	</table>

	<div class="year">
		<p class="yh">{T.year}</p>
		<ul>
			<li><span>{T.fee}</span><b>{fee ? eur(fee) : T.tbc}</b></li>
			<li><span>{T.tax}</span><b>{T.byVal}</b></li>
		</ul>
		<p class="note">{T.taxNote(muniLabel(c.muniName, lang()))}</p>
	</div>
	<p class="note">{T.excl}</p>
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
