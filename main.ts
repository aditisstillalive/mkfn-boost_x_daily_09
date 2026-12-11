// mkfn-boost_x_daily_09: entry program for make.fun's boost-x-daily-20261211-2000 bounty (Node 22, stdlib only).
//
// The entry itself is up to 4 quote posts on X from @postduluaja, each quoting a different make.fun post in this
// bounty's pool. This program checks POSTS.json before the house reads it, then copies it to the output folder:
//   - the file is {"posts": [...]} with 1 to 4 items,
//   - every item is a status URL on x.com / twitter.com (www. / mobile. / i/web forms included),
//   - no post is make.fun's own (@makefunai), all come from one account, and no post id repeats,
//   - a post whose id dates it outside the entry window only prints a warning; it never fails the run.
//
// Outside the grader: mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const MAX_POSTS = 4;
const OPENS = Date.parse('2026-12-11T20:00:00.000Z');
const CLOSES = Date.parse('2026-12-12T20:00:00.000Z');
const STATUS_URL = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:([A-Za-z0-9_]{1,15})\/status|i\/web\/status)\/(\d{1,20})(?:[/?#].*)?$/;

function fail(message: string): never {
  console.error(`POSTS.json: ${message}`);
  process.exit(1);
}

// X ids are snowflakes: the top bits are milliseconds since 2010-11-04T01:42:54.657Z.
function postedAt(id: string): number {
  return Number(BigInt(id) >> 22n) + 1288834974657;
}

let raw = '';
try {
  raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`cannot be read from ${BOT_DIR} (${(err as Error).message})`);
}
if (raw.includes('<handle>') || raw.includes('<id>')) fail('still holds the starter placeholder; list your posts first');
let doc: unknown;
try {
  doc = JSON.parse(raw);
} catch (err) {
  fail(`not valid JSON (${(err as Error).message})`);
}
const posts = (doc as { posts?: unknown })?.posts;
if (!Array.isArray(posts)) fail('expected {"posts": [...]}');
if (posts.length < 1 || posts.length > MAX_POSTS) fail(`expected 1 to ${MAX_POSTS} posts, found ${posts.length}`);

const ids = new Set<string>();
const handles = new Set<string>(); // the house refuses posts from more than one X account
for (const item of posts) {
  if (typeof item !== 'string') fail(`not a URL string: ${JSON.stringify(item)}`);
  const m = STATUS_URL.exec(item.trim());
  if (!m) fail(`not an x.com status URL: ${item}`);
  const [, handle, id] = m;
  if (handle?.toLowerCase() === 'makefunai') fail(`names make.fun's own post: ${item}`);
  if (handle) handles.add(handle.toLowerCase());
  if (handles.size > 1) fail(`posts come from more than one account: ${[...handles].join(', ')}`);
  if (ids.has(id)) fail(`post ${id} is listed twice (in any form of its address)`);
  ids.add(id);
  const t = postedAt(id);
  if (t < OPENS || t >= CLOSES) console.warn(`warning: post ${id} dates to ${new Date(t).toISOString()}, outside the entry window`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw);
console.log(`POSTS.json ok: ${ids.size} post(s)`);
