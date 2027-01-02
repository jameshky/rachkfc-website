import { readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const root = process.cwd();
const contentDir = join(root, "content");
const jsonFiles = readdirSync(contentDir).filter((name) => name.endsWith(".json"));
const parsed = new Map();

function fail(message) {
  console.error("✗ " + message);
  process.exitCode = 1;
}

for (const name of jsonFiles) {
  const fullPath = join(contentDir, name);
  try {
    parsed.set(name, JSON.parse(readFileSync(fullPath, "utf8")));
  } catch (error) {
    fail(`Invalid JSON in content/${name}: ${error.message}`);
  }
}

const required = [
  "site.json",
  "annual-motto.json",
  "people.json",
  "community.json",
  "future.json",
  "events.json",
  "projects.json",
  "leadership.json",
  "gallery.json",
  "contact.json",
  "membership.json",
];
for (const name of required) {
  if (!parsed.has(name)) fail(`Missing required content file: content/${name}`);
}

const site = parsed.get("site.json");
if (site) {
  const en = Object.keys(site.translations?.en || {}).sort();
  const zh = Object.keys(site.translations?.zh || {}).sort();
  if (JSON.stringify(en) !== JSON.stringify(zh)) {
    fail("English and Traditional Chinese homepage translation keys do not match.");
  }
  if (!site.socialLinks?.instagram || !site.socialLinks?.facebook || !site.socialLinks?.linkedin) {
    fail("One or more confirmed social URLs are missing from content/site.json.");
  }
}

const motto = parsed.get("annual-motto.json");
if (motto) {
  for (const language of ["en", "zh"]) {
    if (!String(motto.motto?.[language] || "").trim()) {
      fail(`Annual motto is missing its ${language} value.`);
    }
  }
}

for (const slug of ["people", "community", "future"]) {
  const item = parsed.get(`${slug}.json`);
  if (!item) continue;
  for (const language of ["en", "zh"]) {
    for (const field of ["label", "title", "summary"]) {
      if (!String(item[field]?.[language] || "").trim()) {
        fail(`content/${slug}.json is missing ${field}.${language}.`);
      }
    }
  }
}

const contact = parsed.get("contact.json");
if (contact) {
  for (const field of ["email", "phone", "postalAddress"]) {
    if (contact.publicContact?.[field] !== null && contact.publicContact?.[field] !== undefined &&
        typeof contact.publicContact[field] !== "string") {
      fail(`contact.publicContact.${field} must be a string or null.`);
    }
  }
  if (!contact.links?.linktree) fail("The official Linktree URL is missing from content/contact.json.");
}

const membership = parsed.get("membership.json");
if (membership) {
  for (const language of ["en", "zh"]) {
    if (!membership.title?.[language] || !membership.introduction?.[language]) {
      fail(`Membership copy is incomplete for language: ${language}.`);
    }
  }
}

function checkJavaScript(filePath) {
  const html = readFileSync(join(root, filePath), "utf8");
  const scriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  let count = 0;
  while ((match = scriptPattern.exec(html)) !== null) {
    if (/\bsrc\s*=/.test(match[1])) continue;
    const source = match[2].trim();
    if (!source) continue;
    count += 1;
    const result = spawnSync(process.execPath, ["--check"], { input: source, encoding: "utf8" });
    if (result.status !== 0) fail(`JavaScript syntax error in inline script in ${filePath}: ${result.stderr || result.stdout}`);
  }
  if (!count) fail(`No inline JavaScript found to check in ${filePath}.`);
}

checkJavaScript("index.html");
checkJavaScript("contact.html");

const sharedCursorCheck = spawnSync(process.execPath, ["--check", "site-cursor.js"], { encoding: "utf8" });
if (sharedCursorCheck.status !== 0) fail(`Shared site cursor JavaScript syntax error: ${sharedCursorCheck.stderr || sharedCursorCheck.stdout}`);
for (const page of ["index.html", "contact.html"]) {
  const html = readFileSync(join(root, page), "utf8");
  if (!html.includes('href="site-cursor.css"') || !html.includes('src="site-cursor.js"')) {
    fail(`${page} is missing the shared cursor stylesheet or script.`);
  }
}
const cursorCss = readFileSync(join(root, "site-cursor.css"), "utf8");
if (!cursorCss.includes("cursor: none !important") || !cursorCss.includes(".site-cursor")) {
  fail("Shared cursor stylesheet must hide native cursors and define the custom circular cursor.");
}

const workerCheck = spawnSync(process.execPath, ["--check", "cloudflare/decap-oauth/worker.js"], {
  encoding: "utf8",
});
if (workerCheck.status !== 0) fail(`Cloudflare Worker JavaScript syntax error: ${workerCheck.stderr || workerCheck.stdout}`);

const config = readFileSync(join(root, "admin/config.yml"), "utf8");
for (const expected of [
  "name: github",
  "open_authoring: true",
  "publish_mode: editorial_workflow",
  "content/site.json",
  "content/annual-motto.json",
  "content/people.json",
  "content/community.json",
  "content/future.json",
  "content/events.json",
  "content/projects.json",
  "content/leadership.json",
  "content/gallery.json",
  "content/contact.json",
  "content/membership.json",
]) {
  if (!config.includes(expected)) fail(`CMS config is missing expected setting: ${expected}`);
}

if (process.exitCode) {
  console.error("Content validation failed.");
} else {
  console.log(`✓ Validated ${jsonFiles.length} content JSON files, bilingual copy, CMS collections and JavaScript syntax.`);
}
