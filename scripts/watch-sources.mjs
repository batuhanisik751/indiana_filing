// Checks that what the tool keeps from its sources still matches them:
//  - each official form in forms/ is still linked from its Indiana Legal Help page, and the file there is byte for byte
//    the same;
//  - each fact or rule the tool repeats (fees, the Help Desk's hours and focus, the court rules it quotes) is still said
//    on its page.
// The list is the app's own: OFFICIAL[...].ilh and QUOTED in app/official-forms.js. GitHub Actions runs this every
// week (.github/workflows/watch-sources.yml) and fails when something changed. Run it from the repo root:
//
//   node scripts/watch-sources.mjs
//
// No dependencies. It only reads public pages; nothing a person typed into the tool is involved.

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// The forms and quoted facts, read from app/official-forms.js, so there is one list.
export function loadSources(root = ROOT) {
  const code = readFileSync(path.join(root, "app/official-forms.js"), "utf8");
  const { OFFICIAL, QUOTED } = vm.runInNewContext(`${code}\n;({ OFFICIAL, QUOTED })`, { window: { appParts: 0 } });
  return {
    forms: Object.entries(OFFICIAL).map(([key, o]) => ({ key, file: path.join(root, o.source), page: o.ilh.page, pdf: o.ilh.pdf })),
    quotes: Object.entries(QUOTED).map(([key, q]) => ({ key, href: q.href, says: q.says, checked: q.checked })),
  };
}

// A page's words with tags, entities and spacing evened out, so a phrase split across tags still matches.
export function pageText(html) {
  return html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&")
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/\s+/g, " ").replace(/ ([.,;:!?])/g, "$1");
}

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const HEADERS = { "user-agent": "indiana-court-form-helper source check" };

async function get(url, fetchImpl) {
  const res = await fetchImpl(url, { headers: HEADERS, redirect: "follow" });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}

// Returns one line per problem; an empty list means everything still matches.
export async function watch({ forms, quotes }, fetchImpl = fetch) {
  const problems = [];
  for (const f of forms) {
    try {
      const html = await (await get(f.page, fetchImpl)).text();
      if (!html.includes(f.pdf)) problems.push(`Form ${f.key}: ${f.page} no longer links to ${f.pdf}. Indiana Legal Help may have posted a new version.`);
      const theirs = sha(Buffer.from(await (await get(f.pdf, fetchImpl)).arrayBuffer()));
      if (theirs !== sha(readFileSync(f.file))) problems.push(`Form ${f.key}: ${f.pdf} is no longer the same file as ${path.relative(ROOT, f.file)}. Indiana Legal Help may have revised it.`);
    } catch (e) { problems.push(`Form ${f.key}: ${e.message}`); }
  }
  for (const q of quotes) {
    try {
      const text = pageText(await (await get(q.href, fetchImpl)).text()).toLowerCase();
      for (const phrase of q.says)
        if (!text.includes(phrase.toLowerCase())) problems.push(`Quoted ${q.key}: ${q.href} no longer says "${phrase}" (last checked ${q.checked}). Update the tool's wording, then QUOTED.${q.key} in app/official-forms.js.`);
    } catch (e) { problems.push(`Quoted ${q.key}: ${e.message}`); }
  }
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sources = loadSources();
  const problems = await watch(sources);
  if (problems.length) {
    console.error(`${problems.length} thing(s) changed at the sources:\n${problems.map(p => `- ${p}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`All ${sources.forms.length} forms and ${sources.quotes.length} quoted facts and rules still match their sources.`);
}
