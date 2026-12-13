// Journal articles: src/lib/articles/*.md (YAML-ish frontmatter + Markdown), rendered at build time.
import { marked } from 'marked';
import { LIVE } from './context.js';

const files = import.meta.glob('../articles/*.md', { query: '?raw', import: 'default', eager: true });

const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const anchor = (s) =>
	s
		.toLowerCase()
		.replace(/[а-яё]/g, (c) => TR[c] ?? '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 60);

function front(src) {
	const m = src.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
	if (!m) return [{}, src];
	const meta = {};
	for (const line of m[1].split(/\r?\n/)) {
		const k = line.match(/^(\w+):\s*(.*)$/);
		if (!k) continue;
		let v = k[2].trim();
		if (v.startsWith('[')) v = v.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
		else v = v.replace(/^["']|["']$/g, '');
		meta[k[1]] = v;
	}
	return [meta, src.slice(m[0].length)];
}

function render(md) {
	const toc = [];
	const r = new marked.Renderer();
	r.heading = function ({ tokens, depth }) {
		const text = this.parser.parseInline(tokens);
		const plain = text.replace(/<[^>]+>/g, '');
		const id = anchor(plain) || `s${toc.length}`;
		if (depth === 2) toc.push({ id, t: plain });
		return `<h${depth} id="${id}">${text}</h${depth}>\n`;
	};
	r.table = function (t) {
		return `<div class="tbl">${marked.Renderer.prototype.table.call(this, t)}</div>`;
	};
	r.link = function ({ href, title, tokens }) {
		const text = this.parser.parseInline(tokens);
		const ext = /^https?:/.test(href) && !href.includes('sea-estate.com');
		return `<a href="${href}"${title ? ` title="${title}"` : ''}${ext ? ' target="_blank" rel="noopener nofollow"' : ''}>${text}</a>`;
	};
	let html = marked.parse(md, { renderer: r, gfm: true });
	// research markers stay visible in drafts until a human checks them
	html = html.replace(/\[проверить\]/g, '<mark class="chk" title="Ещё не подтверждено источником">проверить</mark>');
	return { html, toc };
}

const words = (s) => (s.match(/[\p{L}\d]+/gu) || []).length;

const all = Object.entries(files)
	.map(([path, src]) => {
		const [meta, body] = front(src);
		const slug = meta.slug || path.split('/').pop().replace(/\.md$/, '');
		const { html, toc } = render(body);
		const n = words(body);
		return {
			slug,
			title: meta.title || slug,
			description: meta.description || '',
			lead: meta.lead || '',
			cover: meta.cover || null,
			date: meta.date || null,
			updated: meta.updated || meta.date || null,
			tags: Array.isArray(meta.tags) ? meta.tags : [],
			order: +(meta.order || 99),
			draft: /\[проверить\]/.test(body) || meta.draft === 'true',
			mins: Math.max(3, Math.round(n / 180)),
			html,
			toc
		};
	})
	.sort((a, b) => a.order - b.order || String(b.date).localeCompare(String(a.date)));

/** list without bodies. Live site: drafts (unchecked by the lawyer) are left out entirely; previews keep them. */
const shown = LIVE ? all.filter((a) => !a.draft) : all;
export const articles = () => shown.map(({ html, toc, ...a }) => a);
export const article = (slug) => shown.find((a) => a.slug === slug) ?? null;
