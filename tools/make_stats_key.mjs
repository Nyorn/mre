// Makes the private stats key: the key goes ONLY to D:/Projects/sea-estate/stats-link.txt (outside the repo),
// the repo gets its SHA-256 (netlify/lib/statskey.mjs). Re-run to rotate. Prints nothing secret.
import { randomBytes, createHash } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';
const key = randomBytes(18).toString('base64url');
const hash = createHash('sha256').update(key).digest('hex');
mkdirSync(new URL('../netlify/lib/', import.meta.url), { recursive: true });
writeFileSync(new URL('../netlify/lib/statskey.mjs', import.meta.url), `// SHA-256 of the stats key (the key itself is kept locally, see tools/make_stats_key.mjs)\nexport const KEY_SHA256 = '${hash}';\n`);
writeFileSync(
	'D:/Projects/sea-estate/stats-link.txt',
	`Статистика сайта (не публиковать):\nhttps://sea-estate.com/api/stats?key=${key}\n\nПревью (тестовые данные):\nhttps://deploy-preview-5--transcendent-bienenstitch-70f249.netlify.app/api/stats?key=${key}\n`
);
console.log('stats key written, hash length', hash.length);
