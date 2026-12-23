/**
 * Purpose:
 *   Build-time German translation of the demo text with the DeepL API. Reads the
 *   English message files (src/i18n/en/*.ts), translates every value, and writes the
 *   German files (src/i18n/de/*.ts), which are committed so reviewers can edit them.
 *   The key stays on this machine: it is read from DEEPL_API_KEY (environment or an
 *   untracked .env.local) and is never bundled into the site.
 *
 * Dependencies:
 *   - Node 20+, esbuild (already installed with Vite)
 *   - scripts/glossary-de.tsv (English<TAB>German terms, MDR and AI Act wording)
 *
 * Usage:
 *   DEEPL_API_KEY=... node scripts/translate-de.mjs            # translate only keys missing in German
 *   DEEPL_API_KEY=... node scripts/translate-de.mjs --all      # re-translate everything
 *   node scripts/translate-de.mjs --check                      # no network: list keys missing in German
 *
 * Changes:
 *   2026-12-22: Initial. Formal address (Sie), glossary, placeholders and <b>/<a> tags preserved.
 */
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

const ROOT = resolve(import.meta.dirname, '..');
const EN_DIR = join(ROOT, 'src/i18n/en');
const DE_DIR = join(ROOT, 'src/i18n/de');
const args = new Set(process.argv.slice(2));

function loadEnvLocal() {
  const p = join(ROOT, '.env.local');
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*(DEEPL_API_KEY)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

async function loadModule(file) {
  const out = join(tmpdir(), `i18n-${Date.now()}-${Math.random().toString(36).slice(2)}.mjs`);
  await build({ entryPoints: [file], outfile: out, bundle: true, format: 'esm', logLevel: 'silent' });
  return import(pathToFileURL(out).href);
}

const areas = readdirSync(EN_DIR).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3));

async function load(area) {
  const en = (await loadModule(join(EN_DIR, `${area}.ts`)))[area];
  const deFile = join(DE_DIR, `${area}.ts`);
  const de = existsSync(deFile) ? (await loadModule(deFile))[area] ?? {} : {};
  return { en, de };
}

// {name} -> <x>{name}</x> so DeepL leaves placeholders alone; & is escaped for XML handling.
const protect = (s) => s.replace(/&/g, '&amp;').replace(/\{(\w+)\}/g, '<x>{$1}</x>');
const restore = (s) => s.replace(/<\/?x>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

async function deepl(path, body, key) {
  const host = key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
  const res = await fetch(host + path, {
    method: 'POST',
    headers: { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`DeepL ${path} ${res.status}: ${await res.text()}`);
  return res.json();
}

async function makeGlossary(key) {
  const tsv = readFileSync(join(ROOT, 'scripts/glossary-de.tsv'), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).join('\n');
  const g = await deepl('/v2/glossaries', { name: 'mdr-aiact-demo', source_lang: 'EN', target_lang: 'DE', entries: tsv, entries_format: 'tsv' }, key);
  return g.glossary_id;
}

function writeDe(area, en, de) {
  const lines = Object.keys(en).map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(de[k] ?? '')},`);
  writeFileSync(
    join(DE_DIR, `${area}.ts`),
    `/** German strings for the '${area}' area (same keys as en/${area}.ts). Edit freely: re-running the script only fills missing keys. */\nimport type { ${area} as en } from '../en/${area}';\n\nexport const ${area}: Record<keyof typeof en, string> = {\n${lines.join('\n')}\n};\n`,
  );
}

loadEnvLocal();
let missingTotal = 0;
const todo = [];
for (const area of areas) {
  const { en, de } = await load(area);
  const keys = Object.keys(en).filter((k) => args.has('--all') || !de[k]);
  missingTotal += keys.length;
  todo.push({ area, en, de, keys });
  console.log(`${area}: ${Object.keys(en).length} keys, ${keys.length} to translate`);
}
if (args.has('--check')) { console.log(`missing total: ${missingTotal}`); process.exit(missingTotal ? 1 : 0); }

if (missingTotal === 0) { console.log('Nothing to translate; no DeepL call made (use --all to re-translate).'); process.exit(0); }

const key = process.env.DEEPL_API_KEY;
if (!key) { console.error('DEEPL_API_KEY is not set (put it in .env.local, which is not committed).'); process.exit(2); }
const glossary_id = await makeGlossary(key);

try {
for (const { area, en, de, keys } of todo) {
  for (let i = 0; i < keys.length; i += 40) {
    const batch = keys.slice(i, i + 40);
    const r = await deepl('/v2/translate', {
      text: batch.map((k) => protect(en[k])),
      source_lang: 'EN', target_lang: 'DE', formality: 'prefer_more', glossary_id,
      tag_handling: 'xml', ignore_tags: ['x'], context: `Short text from a demo about EU medical device (MDR) and AI Act rules. Area: ${area}.`,
    }, key);
    batch.forEach((k, j) => { de[k] = restore(r.translations[j].text); });
  }
  writeDe(area, en, de);
  console.log(`wrote src/i18n/de/${area}.ts`);
}
} finally {
  // Remove the temporary glossary, even if a translation call failed, so runs do not pile up glossaries.
  const host = key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
  try {
    const r = await fetch(`${host}/v2/glossaries/${glossary_id}`, { method: 'DELETE', headers: { Authorization: `DeepL-Auth-Key ${key}` } });
    if (!r.ok) console.warn(`Could not delete glossary ${glossary_id}: ${r.status}`);
  } catch (e) { console.warn('Could not delete glossary:', e.message); }
}
