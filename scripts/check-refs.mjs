#!/usr/bin/env node
/**
 * ドキュメント間 §参照の整合チェック (AGENTS.md §5-5-1)。
 *
 * 規約は、毎回読む AGENTS.md と、場面で読む docs/agents/*.md (AGENTS.md の節の本文を移した先) に分かれている。
 * 見出しと § の番号は両方で同じ。ここで見るのは 3 つ:
 *
 * 1. コマンド・PR テンプレ・スクリプト・eslint config と、AGENTS.md・docs/agents/*.md 自身が参照する
 *    `§N` / `§N-M` / `§N-M-K` が、AGENTS.md か docs/agents/*.md の実在見出し
 *    (`## N.` / `### N-M.` / `#### N-M-K.`、§3 の太字の番号 `**N-M. …**`) を指しているか。
 *    § の改番でドキュメントがサイレントに古い規約を指す事故 (Principles リンク切れと同型) の予防。
 * 2. docs/agents/*.md の番号つきの見出しが、AGENTS.md にも残っているか
 *    (番号は AGENTS.md から消さない。本文だけを移す)。
 * 3. AGENTS.md が指す docs/agents/ の文書が実在し、docs/agents/ の文書がすべて AGENTS.md から指されているか
 *    (指されていない文書は、開かれないまま古くなる)。
 *
 * 不在なら fail → exit 1 (エラーは file:line + 不在 § + 修正方向)。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DOCS_DIR = 'docs/agents';

// 見出し (`## 5.` / `### 5-3.` / `#### 5-5-1.`) と、§3 の太字の番号 (`**3-1. …**`、箇条書きの中でもよい)
const HEADING = /^(?:#{2,4}\s+|(?:-\s+)?\*\*)(\d+(?:-\d+)*)\./gm;
const headingIds = (text) => new Set([...text.matchAll(HEADING)].map((m) => m[1]));

// 1. AGENTS.md と docs/agents/*.md の見出しから有効な §id を集める
const agents = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8');
const agentsIds = headingIds(agents);
const docs = fs.existsSync(path.join(ROOT, DOCS_DIR))
  ? fs.readdirSync(path.join(ROOT, DOCS_DIR)).filter((f) => f.endsWith('.md')).map((f) => `${DOCS_DIR}/${f}`)
  : [];
const valid = new Set(agentsIds);
const fails = [];
for (const rel of docs) {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  for (const id of headingIds(text)) {
    valid.add(id);
    // 2. 行き先の見出しは AGENTS.md にも残っていること
    if (!agentsIds.has(id)) {
      fails.push(`${rel}: 見出し ${id} が AGENTS.md に無い → AGENTS.md に見出し (番号) を残す。本文だけを ${DOCS_DIR}/ に置く`);
    }
  }
  // 3. 行き先の文書は AGENTS.md から指されていること
  if (!agents.includes(`./${rel}`)) {
    fails.push(`${rel}: AGENTS.md から指されていない → AGENTS.md の該当する見出しの下に、いつ読むかと行き先を書く`);
  }
}
// 3. AGENTS.md が指す docs/agents/ の文書は実在すること
const linked = new Set([...agents.matchAll(/\]\(\.\/(docs\/agents\/[^)#\s]+\.md)/g)].map((m) => m[1]));
for (const rel of linked) {
  if (!fs.existsSync(path.join(ROOT, rel))) {
    fails.push(`AGENTS.md: 行き先 ${rel} が無い → パスを確認 (名前を変えた・消した可能性)`);
  }
}

// 4. 参照元ファイル群
const sources = [
  'AGENTS.md',
  ...docs,
  ...fs.readdirSync(path.join(ROOT, '.claude/commands')).filter((f) => f.endsWith('.md')).map((f) => `.claude/commands/${f}`),
  '.github/pull_request_template.md',
  ...fs.readdirSync(path.join(ROOT, 'scripts')).filter((f) => f.endsWith('.mjs')).map((f) => `scripts/${f}`),
  'eslint.config.mjs',
];

// 5. 各ファイルの §参照を抽出し、有効見出しに実在するか検証
for (const rel of sources) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) continue;
  const lines = fs.readFileSync(abs, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/§(\d+(?:-\d+)*)/g)) {
      if (!valid.has(m[1])) {
        fails.push(`${rel}:${i + 1}: §${m[1]} が AGENTS.md・${DOCS_DIR}/ の見出しに無い → §番号を確認 (改番された可能性)`);
      }
    }
  });
}

// 6. レポート
if (fails.length) {
  console.error(`\n✗ check:refs — ${fails.length} 件:\n`);
  fails.forEach((f) => console.error(`  - ${f}`));
  process.exit(1);
}
console.log(`✓ check:refs OK — ${sources.length} ファイルの §参照がすべて AGENTS.md・${DOCS_DIR}/ の見出しに実在 (有効 ${valid.size} 見出し、${DOCS_DIR}/ の文書 ${docs.length})。`);
