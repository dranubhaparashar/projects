#!/usr/bin/env node
// Annotates all 400 built lecture HTML files in dist/lectures/<slug>/index.html
// with Pagefind body/metadata attributes so Pagefind indexes every chapter's
// full text and section anchors cleanly without mutating tracked source files.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CATALOG_PATH = path.join(ROOT, "public/lectures/library-catalog.json");
const DIST_LECTURES = path.join(ROOT, "dist/lectures");

if (!fs.existsSync(CATALOG_PATH)) {
	throw new Error(`Missing library catalog: ${CATALOG_PATH}`);
}
if (!fs.existsSync(DIST_LECTURES)) {
	throw new Error(`Missing dist/lectures directory: ${DIST_LECTURES}`);
}

const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf-8"));
const esc = (s) => String(s).replace(/[,:"']/g, " ").replace(/\s+/g, " ").trim();

let updated = 0;
const missing = [];

for (const ch of catalog.chapters || []) {
	if (!ch.h) continue;
	const htmlPath = path.join(DIST_LECTURES, ch.g, "index.html");
	if (!fs.existsSync(htmlPath)) {
		missing.push(ch.g);
		continue;
	}

	let html = fs.readFileSync(htmlPath, "utf-8");

	// Annotate hero header (chapter title, subtitle, lead & quick facts) as indexed body
	if (!/<header\b[^>]*data-pagefind-body/i.test(html)) {
		html = html.replace(
			/<header(\b[^>]*class=["'][^"']*\bhero\b[^"']*["'][^>]*)>/i,
			'<header$1 data-pagefind-body>',
		);
	}

	// Annotate <main> as indexed body with chapter metadata & filter tags
	if (!/<main\b[^>]*data-pagefind-body/i.test(html)) {
		const metaVal = `kind:chapter,slug:${esc(ch.g)},num:${esc(ch.n)},book:${esc(ch.b)}`;
		html = html.replace(
			/<main(\b[^>]*)>/i,
			`<main$1 data-pagefind-body data-pagefind-filter="kind:chapter" data-pagefind-meta="${metaVal}">`,
		);
	}

	fs.writeFileSync(htmlPath, html, "utf-8");
	updated++;
}

if (missing.length) {
	throw new Error(`Missing built lecture HTML files in dist/lectures/: ${missing.join(", ")}`);
}

console.log(`Prepared Pagefind indexing attributes across ${updated} chapters in dist/lectures/.`);
