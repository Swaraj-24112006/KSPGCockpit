#!/usr/bin/env node
// Design guard. Zero dependencies.
//   node scripts/design-guard.mjs            fail if a migrated folder breaks the design rules
//   node scripts/design-guard.mjs --report   count every rule across all of src/ (progress meter)
// Migrated folders are listed in src/design/migrated.txt, one per line, relative to src/.
// A line that must break a rule on purpose can end with:  // design-guard-allow
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve('src');
const FAMILIES = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const RULES = [
  ['palette', new RegExp(`\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|shadow|decoration|accent|caret|placeholder)-(?:${FAMILIES})-\\d{2,3}\\b`), 'raw palette color: use a token (bg-surface, text-ink-muted, bg-ok-tint ...)'],
  ['hex-class', /\[#[0-9a-fA-F]{3,8}\]/, 'hex color inside a class: use a token'],
  ['hex-literal', /(['"`])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\1/, 'hex color in code: use var(--color-...)'],
  ['tiny-text', /text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/, 'text under 12px: use text-xs or larger'],
  ['gradient-blur', /\b(?:bg-gradient-to-\w+|bg-linear-to-\w+|backdrop-blur(?:-\w+)?|blur-(?:2xl|3xl))\b/, 'gradient or blur: flat surfaces only'],
  ['heavy-weight', /\bfont-(?:bold|extrabold|black)\b/, 'font weight above 600: use font-medium or font-semibold'],
  ['big-radius', /\brounded(?:-[a-z]+)?-(?:2xl|3xl|4xl|\[[^\]]+\])/, 'radius above 8px: use rounded-md or rounded-lg'],
  ['heavy-shadow', /\bshadow-(?:lg|xl|2xl|inner)\b/, 'heavy shadow: shadow-sm, or shadow-overlay for dialogs and menus'],
  ['loud-motion', /\banimate-(?:pulse|bounce|ping)\b/, 'decorative animation: use the Skeleton / Spinner primitives', ['/ui/']],
  ['caps-tracking', /\b(?:uppercase|tracking-(?:wide|wider|widest))\b/, 'ALL CAPS or tracked labels: sentence case everywhere'],
  ['mono-font', /\bfont-mono\b/, 'font-mono: use font-code, and only for IDs and part numbers'],
  ['ai-icon', /(?:<|:\s*|=\s*\{?\s*)(?:Sparkles|Wand2|Stars|Bot|Brain)\b(?!\w)/, 'sparkle / bot icon: use a plain, meaningful icon'],
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'design') walk(p, out); }
    else if (/\.(tsx|ts)$/.test(e.name)) out.push(p);
  }
  return out;
}

function scan(files) {
  const hits = [];
  for (const f of files) {
    const rel = '/' + path.relative(SRC, f).split(path.sep).join('/');
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (line.includes('design-guard-allow')) return;
      for (const [id, re, msg, skip] of RULES) {
        if (skip?.some(s => rel.includes(s))) continue;
        if (re.test(line)) hits.push({ id, msg, rel, line: i + 1, text: line.trim().slice(0, 110) });
      }
    });
  }
  return hits;
}

if (process.argv.includes('--report')) {
  const files = walk(SRC);
  const hits = scan(files);
  const count = (key) => hits.reduce((m, h) => (m[key(h)] = (m[key(h)] || 0) + 1, m), {});
  console.log(`${files.length} files scanned\n\nBy rule`);
  Object.entries(count(h => h.id)).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => console.log(`  ${String(n).padStart(6)}  ${k}`));
  console.log('\nBy folder (lines with at least one violation)');
  Object.entries(count(h => h.rel.split('/')[1])).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => console.log(`  ${String(n).padStart(6)}  ${k}`));
  process.exit(0);
}

const listFile = path.join(SRC, 'design', 'migrated.txt');
const migrated = fs.existsSync(listFile)
  ? fs.readFileSync(listFile, 'utf8').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'))
  : [];
const files = migrated.flatMap(m => walk(path.join(SRC, m)));
const hits = scan(files);
for (const h of hits) console.log(`${h.rel}:${h.line}  [${h.id}] ${h.msg}\n    ${h.text}`);
console.log(`\ndesign-guard: ${migrated.length} migrated folder(s), ${files.length} files, ${hits.length} violation(s)`);
process.exit(hits.length ? 1 : 0);
