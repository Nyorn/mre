// Quick compile check of given .svelte / .svelte.js files without a full build (safe to run in parallel):
//   node tools/check_svelte.mjs src/routes/+page.svelte src/lib/LeadForm.svelte
import { compile, compileModule } from 'svelte/compiler';
import { readFileSync } from 'node:fs';
let bad = 0;
for (const f of process.argv.slice(2)) {
	const src = readFileSync(f, 'utf8');
	try {
		const r = f.endsWith('.svelte') ? compile(src, { filename: f, generate: 'client' }) : f.endsWith('.svelte.js') ? compileModule(src, { filename: f }) : (await import('node:url').then(({ pathToFileURL }) => import(pathToFileURL(f).href + '?t=' + Date.now())), { warnings: [] });
		const w = (r.warnings || []).filter((x) => !/a11y|css_unused/.test(x.code));
		console.log(`ok   ${f}${w.length ? `  (${w.length} warnings: ${w.map((x) => x.code).join(', ')})` : ''}`);
	} catch (e) {
		bad++;
		console.log(`FAIL ${f}\n     ${e.message.split('\n').slice(0, 4).join('\n     ')}`);
	}
}
process.exit(bad ? 1 : 0);
