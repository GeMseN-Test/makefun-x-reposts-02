// X Reposts 02 entry program (Node 22, standard library only).
//
// What it does: reads POSTS.json from the repository root, checks every
// address in it is a real X post address from one single account, and copies
// the list to /output/POSTS.json, where the house reads it. The posts
// themselves are the entry — quotes and replies to @makefunai's newest posts
// on X, each carrying make.fun or @makefunai and the entrant's play code.
// Nothing this program prints or writes about the posts is scored.
//
// Run the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// One post address, as X shows it: https://x.com/<handle>/status/<digits>.
// twitter.com works too, and so does /i/web/status/<digits>.
const POST_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/)?status\/(\d+)$|^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

function readPostList(): string[] {
  let raw: string;
  try {
    raw = readFileSync(join(BOT_DIR, "POSTS.json"), "utf8");
  } catch (err) {
    fail(`could not read POSTS.json from ${BOT_DIR}: ${(err as Error).message}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(raw!);
  } catch (err) {
    fail(`not valid JSON: ${(err as Error).message}`);
  }
  if (typeof data !== "object" || data === null || !("posts" in data)) {
    fail('must be an object of the form {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
  }
  const posts = (data as { posts: unknown }).posts;
  if (!Array.isArray(posts)) fail('"posts" must be a list of post addresses');
  if (posts.length < 1 || posts.length > 15) {
    fail(`names ${posts.length} posts, but the list must hold 1 to 15`);
  }
  return posts as string[];
}

function handleOf(address: string): string | null {
  const m = POST_URL.exec(address);
  if (!m) fail(`not an X post address: ${address}`);
  // The /i/web/status/<id> form names no handle; the house checks that
  // post's account itself, so it takes no part in the one-account check.
  return m[2] ?? null;
}

const posts = readPostList();
const seen = new Set<string>();
const handles = new Set<string>();
for (const address of posts) {
  if (typeof address !== "string") fail(`every post must be a text address, got: ${String(address)}`);
  const clean = address.split(/[?#]/)[0];
  if (seen.has(clean)) fail(`the same post is named twice: ${clean}`);
  seen.add(clean);
  const handle = handleOf(clean);
  if (handle !== null) handles.add(handle);
}
if (handles.size > 1) {
  fail(`posts come from ${handles.size} different X accounts, but they must all come from one`);
}
const handleShown = handles.size === 1 ? [...handles][0] : "(handles not named in the URLs)";

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, "POSTS.json"), JSON.stringify({ posts }, null, 2) + "\n", "utf8");

console.log(`OK: ${posts.length} post(s) from @${handleShown} written to ${join(OUTPUT_DIR, "POSTS.json")}`);
for (const address of posts) console.log(`  - ${address}`);
