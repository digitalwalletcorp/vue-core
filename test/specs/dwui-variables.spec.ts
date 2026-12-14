import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

/**
 * docs/dwui-variables.css(全 --dwui-* 変数の一覧)が、docs の変数表とソースの既定値から外れていないことを検証する
 */
const root = path.resolve(__dirname, '../..');
const read = (p: string): string => fs.readFileSync(path.join(root, p), 'utf8');
const walk = (dir: string): string[] => fs.readdirSync(path.join(root, dir), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);

// 一覧ファイルの変数と値
const listed = new Map<string, string>();
for (const m of read('docs/dwui-variables.css').matchAll(/^\s*(--dwui-[a-z0-9-]+):\s*(.+);$/gm)) listed.set(m[1], m[2]);

// docs(各部品の文書と README)の変数表
const documented = new Set<string>();
for (const f of [...walk('docs/components').filter(f => f.endsWith('.md')), 'README.md']) {
  for (const m of read(f).matchAll(/^\| `(--dwui-[a-z0-9-]+)`/gm)) documented.add(m[1]);
}

// ソースの var(--dwui-xxx, 既定値)。括弧の対応を取って既定値を切り出す
const sourceDefaults = new Map<string, Set<string>>();
for (const f of walk('src').filter(f => /\.(vue|css)$/.test(f))) {
  const text = read(f);
  let i = 0;
  while ((i = text.indexOf('var(--dwui-', i)) >= 0) {
    let depth = 0;
    let j = i + 3;
    for (; j < text.length; j++) {
      if (text[j] === '(') depth++;
      else if (text[j] === ')' && --depth === 0) break;
    }
    const inner = text.slice(i + 4, j);
    const comma = inner.indexOf(',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    if (!sourceDefaults.has(name)) sourceDefaults.set(name, new Set());
    if (comma >= 0) sourceDefaults.get(name)!.add(inner.slice(comma + 1).trim());
    i = j;
  }
}

describe('docs/dwui-variables.css', () => {
  it('docs の変数表にある変数をすべて載せていること', () => {
    expect([...documented].filter(name => !listed.has(name))).toEqual([]);
  });
  it('docs の変数表にない変数を載せていないこと', () => {
    expect([...listed.keys()].filter(name => !documented.has(name))).toEqual([]);
  });
  it('値がソースの既定値と一致していること', () => {
    const mismatches = [...listed].filter(([name, value]) => !sourceDefaults.get(name)?.has(value)).map(([name, value]) => `${name}: ${value} (source: ${[...sourceDefaults.get(name) ?? []].join(' | ')})`);
    expect(mismatches).toEqual([]);
  });
});
