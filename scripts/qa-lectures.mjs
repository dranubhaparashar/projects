#!/usr/bin/env node
// Browser QA for the self-contained lecture chapters in public/lectures/<slug>/index.html.
//
//   node scripts/qa-lectures.mjs <slug> [<slug> ...] [--mathjax <dir>] [--out <dir>] [--no-interact] [--no-shots]
//
// For every chapter, at a desktop and a phone viewport, it:
//   * loads the page from a local static server and waits for MathJax to typeset;
//   * records console errors, uncaught exceptions and failed local requests;
//   * counts MathJax errors and any display/inline maths left untypeset;
//   * checks every in-page anchor (#id) and every relative chapter link;
//   * looks for NaN / undefined / [object Object] / placeholder text in the rendered page;
//   * reports horizontal overflow (elements wider than the viewport);
//   * finds canvases that stay blank after being scrolled into view;
//   * (desktop) drives every range slider to min / max / back, every select option,
//     every checkbox, every button, and drags across every canvas, attributing any
//     exception to the control that raised it, then re-checks the text and canvases;
//   * saves full-page screenshots.
// --mathjax points at an unpacked mathjax@3.2.2 package (its es5/ folder is served in
// place of the cdnjs copy), so equations are checked without network access.
// Exit code 1 if any chapter has errors.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUB = path.join(ROOT, "public");
const VALID_BOOK_IDS = new Set(
	[...fs.readFileSync(path.join(ROOT, "src/pages/lectures/_book.ts"), "utf-8").matchAll(/^\s*id:\s*"([^"]+)",/gm)].map((m) => m[1]),
);
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (k) => { const i = args.indexOf(k); if (i < 0) return false; args.splice(i, 1); return true; };
const MJ = opt("--mathjax", process.env.MATHJAX_DIR || "");
const OUT = path.resolve(opt("--out", path.join(ROOT, "tmp", "qa-lectures")));
const NO_INTERACT = flag("--no-interact");
const NO_SHOTS = flag("--no-shots");
const slugs = args.filter((a) => !a.startsWith("--"));
if (!slugs.length) { console.error("usage: node scripts/qa-lectures.mjs <slug> [...]"); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".csv": "text/csv", ".txt": "text/plain", ".woff2": "font/woff2", ".wasm": "application/wasm", ".bin": "application/octet-stream" };
const server = http.createServer((req, res) => {
	let u = decodeURIComponent(new URL(req.url, "http://x").pathname);
	if (u === "/lectures/" || u === "/lectures") { res.writeHead(200, { "content-type": MIME[".html"] }); res.end("<!doctype html><title>Lectures (stub)</title>"); return; }
	let f = path.join(PUB, u);
	if (!f.startsWith(PUB)) { res.writeHead(403); res.end(); return; }
	if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
	if (!fs.existsSync(f)) { res.writeHead(404); res.end("not found"); return; }
	res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
	fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const VIEWS = [
	{ name: "desktop", viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 },
	{ name: "mobile", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];

async function routeExternal(ctx, ext) {
	await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route) => {
		const url = route.request().url();
		const m = url.match(/cdnjs\.cloudflare\.com\/ajax\/libs\/mathjax\/3\.2\.2\/(.*)$/);
		if (m && MJ) {
			let rel = m[1].split("?")[0];
			if (path.basename(MJ) === "es5" && rel.startsWith("es5/")) rel = rel.slice(4);
			const f = path.join(MJ, rel);
			if (fs.existsSync(f)) return route.fulfill({ status: 200, contentType: "text/javascript", body: fs.readFileSync(f) });
			ext.push("missing local mathjax file: " + m[1]);
			return route.fulfill({ status: 404, body: "" });
		}
		if (/fonts\.(googleapis|gstatic)\.com/.test(url)) return route.fulfill({ status: 200, contentType: "text/css", body: "" });
		ext.push(url);
		return route.abort();
	});
}

// anywhere on the page
const BAD_TEXT = /\bNaN\b|\[object Object\]|\bTODO\b|\bFIXME\b|lorem ipsum|placeholder|coming soon/i;
// in text that scripts write (stats, outputs, live equation lines, notes, tables)
const BAD_DYN = /\bNaN\b|\bundefined\b|\bnull\b|Infinity|\[object/;
const DYN_SEL = "output, .stat .v, .eq-run, p.note[id], figcaption[id], td, .readout, [id$='-say']";

async function pageChecks(page) {
	return page.evaluate(() => {
		const out = {};
		out.title = document.title;
		out.mjx = document.querySelectorAll("mjx-container").length;
		out.mjxErrors = [...document.querySelectorAll("mjx-merror, [data-mjx-error]")].map((e) => (e.getAttribute("data-mjx-error") || e.textContent).slice(0, 120));
		// raw TeX left in visible text (outside script/style/pre/code)
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement.closest("script,style,pre,code,textarea,mjx-container") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
		const raw = []; let n;
		while ((n = walker.nextNode())) { if (/\\\[|\\\]|\\\(|\\\)/.test(n.nodeValue)) raw.push(n.nodeValue.trim().slice(0, 100)); }
		out.rawTex = raw.slice(0, 10);
		// anchors
		const ids = new Set([...document.querySelectorAll("[id]")].map((e) => e.id));
		out.badAnchors = [...new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href").slice(1)).filter((h) => h && !ids.has(h)))];
		out.relLinks = [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => !/^(#|https?:|mailto:|javascript:)/.test(h)))];
		out.extLinks = [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => /^https?:/.test(h)))];
		out.lx = [...document.querySelectorAll(".lx a")].map((a) => [a.getAttribute("href").slice(1), a.textContent.replace(/^\d+/, "").trim()]);
		out.nav = [...document.querySelectorAll("#navlinks a")].map((a) => a.getAttribute("href").slice(1));
		out.sections = [...document.querySelectorAll("section.chap")].map((s) => s.id);
		out.dupIds = (() => { const c = {}; document.querySelectorAll("[id]").forEach((e) => (c[e.id] = (c[e.id] || 0) + 1)); return Object.keys(c).filter((k) => c[k] > 1); })();
		out.text = document.body.innerText;
		out.dyn = [...document.querySelectorAll("output, .stat .v, .eq-run, p.note[id], figcaption[id], td, .readout, [id$='-say']")].map((e) => e.innerText).filter((t) => /\bNaN\b|\bundefined\b|\bnull\b|Infinity|\[object/.test(t)).map((t) => t.slice(0, 160)).slice(0, 10);
		out.controls = { ranges: document.querySelectorAll('input[type="range"]').length, buttons: document.querySelectorAll("button").length, canvases: document.querySelectorAll("canvas").length, selects: document.querySelectorAll("select").length };
		const W = document.documentElement.clientWidth;
		out.scrollW = document.documentElement.scrollWidth; out.clientW = W;
		out.wide = [];
		if (out.scrollW > W + 1) {
			document.querySelectorAll("body *").forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > W + 2 && r.width > 0) { let p = e.parentElement, clipped = false; while (p && p !== document.body) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) { clipped = true; break; } p = p.parentElement; } if (!clipped) out.wide.push(`${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}.${[...e.classList].join(".")} right=${Math.round(r.right)}`); } });
			out.wide = out.wide.slice(0, 12);
		}
		return out;
	});
}

async function blankCanvases(page) {
	const n = await page.evaluate(() => document.querySelectorAll("canvas").length);
	const blank = [];
	for (let i = 0; i < n; i++) {
		const info = await page.evaluate(async (i) => {
			const cv = document.querySelectorAll("canvas")[i];
			const r = cv.getBoundingClientRect();
			if (r.width < 2 || r.height < 2 || cv.closest("[hidden]") || getComputedStyle(cv).display === "none") return { id: cv.id, skip: true };
			cv.scrollIntoView({ block: "center" });
			await new Promise((res) => setTimeout(res, 120));
			try {
				const c = cv.getContext("2d"); if (!c) return { id: cv.id, skip: true };
				const d = c.getImageData(0, 0, cv.width, cv.height).data; let on = 0; const step = 4 * 7;
				for (let k = 3; k < d.length; k += step) if (d[k] > 0) on++;
				return { id: cv.id, on };
			} catch (e) { return { id: cv.id, skip: true }; }
		}, i);
		if (!info.skip && info.on === 0) blank.push(info.id || `canvas[${i}]`);
	}
	return blank;
}

async function interact(page, errs) {
	const log = [];
	const tag = async (label, fn) => { const before = errs.length; try { await fn(); } catch (e) { log.push(`${label}: driver ${e.message.split("\n")[0]}`); } await page.waitForTimeout(60); if (errs.length > before) log.push(`${label}: ${errs.slice(before).join(" | ").slice(0, 300)}`); };
	const ranges = await page.$$('input[type="range"]');
	for (const el of ranges) {
		const id = await el.evaluate((e) => e.id || e.name || e.outerHTML.slice(0, 60));
		await tag(`range#${id}`, async () => {
			await el.evaluate((e) => {
				e.scrollIntoView({ block: "center" });
				const set = (v) => { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
				const v0 = e.value; set(e.min || 0); set(e.max || 100); set(v0);
			});
		});
	}
	for (const el of await page.$$("select")) {
		const id = await el.evaluate((e) => e.id);
		await tag(`select#${id}`, async () => { await el.evaluate((e) => { const v0 = e.value; for (const o of e.options) { e.value = o.value; e.dispatchEvent(new Event("change", { bubbles: true })); e.dispatchEvent(new Event("input", { bubbles: true })); } e.value = v0; e.dispatchEvent(new Event("change", { bubbles: true })); }); });
	}
	for (const el of await page.$$('input[type="checkbox"], input[type="radio"]')) {
		const id = await el.evaluate((e) => e.id || e.name);
		await tag(`check#${id}`, async () => { await el.evaluate((e) => { e.click(); e.click(); }); });
	}
	for (const el of await page.$$('input[type="text"], input[type="number"], textarea')) {
		const id = await el.evaluate((e) => e.id);
		await tag(`text#${id}`, async () => { await el.evaluate((e) => { const v0 = e.value; e.value = e.type === "number" ? "3" : (v0 + " test"); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); e.value = v0; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); }); });
	}
	const nb = await page.evaluate(() => document.querySelectorAll("button").length);
	for (let i = 0; i < nb; i++) {
		const id = await page.evaluate((i) => { const b = document.querySelectorAll("button")[i]; return b ? (b.id || b.textContent.trim().slice(0, 30)) : null; }, i);
		if (id == null) continue;
		await tag(`button#${id}`, async () => { await page.evaluate((i) => { const b = document.querySelectorAll("button")[i]; if (b && !b.disabled) { b.scrollIntoView({ block: "center" }); b.click(); } }, i); });
	}
	await page.waitForTimeout(400);
	const nc = await page.evaluate(() => document.querySelectorAll("canvas").length);
	for (let i = 0; i < nc; i++) {
		await tag(`drag canvas[${i}]`, async () => {
			const box = await page.evaluate((i) => { const c = document.querySelectorAll("canvas")[i]; c.scrollIntoView({ block: "center" }); const r = c.getBoundingClientRect(); return r.width > 2 ? { x: r.left, y: r.top, w: r.width, h: r.height, id: c.id } : null; }, i);
			if (!box) return;
			await page.mouse.move(box.x + box.w * 0.3, box.y + box.h * 0.4);
			await page.mouse.down();
			await page.mouse.move(box.x + box.w * 0.55, box.y + box.h * 0.55, { steps: 4 });
			await page.mouse.up();
			await page.mouse.click(box.x + box.w * 0.62, box.y + box.h * 0.35);
		});
	}
	// keyboard J/K presenter navigation
	await tag("keys J/K", async () => { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press("j"); await page.keyboard.press("j"); await page.keyboard.press("k"); });
	return log;
}

const report = [];
let failed = 0;
for (const slug of slugs) {
	const file = path.join(PUB, "lectures", slug, "index.html");
	const r = { slug, bytes: fs.existsSync(file) ? fs.statSync(file).size : 0, views: {} };
	if (!r.bytes) { r.fatal = "missing file " + file; report.push(r); failed++; console.log(`✗ ${slug}: ${r.fatal}`); continue; }
	for (const V of VIEWS) {
		const ext = [];
		const ctx = await browser.newContext(V);
		await routeExternal(ctx, ext);
		const page = await ctx.newPage();
		const errs = [], failedReq = [];
		page.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });
		page.on("pageerror", (e) => errs.push("pageerror: " + (e.stack || e.message).split("\n").slice(0, 3).join(" ")));
		page.on("requestfailed", (q) => { if (q.url().startsWith(BASE)) failedReq.push(q.url()); });
		page.on("response", (s) => { if (s.url().startsWith(BASE) && s.status() >= 400) failedReq.push(`${s.status()} ${s.url()}`); });
		const t0 = Date.now();
		await page.goto(`${BASE}/lectures/${slug}/`, { waitUntil: "load", timeout: 120000 });
		const mjOk = await page.waitForFunction(() => window.MathJax && MathJax.startup && MathJax.startup.promise, null, { timeout: 30000 }).then(() => true).catch(() => false);
		if (mjOk) await page.evaluate(() => MathJax.startup.promise).catch((e) => errs.push("mathjax: " + e));
		await page.waitForTimeout(1500);
		const loadMs = Date.now() - t0;
		const c = await pageChecks(page);
		const v = { loadMs, mathjax: mjOk, mjx: c.mjx, mjxErrors: c.mjxErrors, rawTex: c.rawTex, badAnchors: c.badAnchors, dupIds: c.dupIds, controls: c.controls, overflow: c.scrollW > c.clientW + 1 ? { scrollW: c.scrollW, clientW: c.clientW, wide: c.wide } : null };
		const badRel = c.relLinks.filter((h) => { const t = new URL(h, `${BASE}/lectures/${slug}/`).pathname; if (t === "/lectures/" || t === "/lectures") return false; const bm = t.match(/^\/lectures\/books\/([^/]+)\/?$/); if (bm) return !VALID_BOOK_IDS.has(bm[1]); const f = path.join(PUB, decodeURIComponent(t)); return !(fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, "index.html")))); });
		v.badRelLinks = badRel;
		const bt = c.text.split("\n").filter((l) => BAD_TEXT.test(l)).slice(0, 10).concat(c.dyn);
		v.badText = bt;
		if (V.name === "desktop") { r.lx = c.lx; r.nav = c.nav; r.sections = c.sections; r.extLinks = c.extLinks; r.title = c.title; }
		v.blankCanvases = await blankCanvases(page);
		if (!NO_SHOTS) await page.screenshot({ path: path.join(OUT, `${slug}-${V.name}.jpg`), fullPage: true, type: "jpeg", quality: 55 }).catch(() => {});
		if (V.name === "desktop" && !NO_INTERACT) {
			await page.evaluate(() => window.scrollTo(0, 0));
			v.interaction = await interact(page, errs);
			await page.waitForTimeout(800);
			const c2 = await pageChecks(page);
			v.badTextAfter = c2.text.split("\n").filter((l) => BAD_TEXT.test(l)).slice(0, 10).concat(c2.dyn);
			v.blankAfter = await blankCanvases(page);
		}
		v.errors = errs; v.failedRequests = [...new Set(failedReq)]; v.external = [...new Set(ext)];
		r.views[V.name] = v;
		await ctx.close();
	}
	const problems = [];
	for (const [vn, v] of Object.entries(r.views)) {
		if (v.errors.length) problems.push(`${vn}: ${v.errors.length} JS errors`);
		if (v.failedRequests.length) problems.push(`${vn}: failed requests ${v.failedRequests.join(", ")}`);
		if (MJ && !v.mathjax) problems.push(`${vn}: MathJax did not start`);
		if (v.mjxErrors.length) problems.push(`${vn}: MathJax errors ${JSON.stringify(v.mjxErrors)}`);
		if (MJ && v.rawTex.length) problems.push(`${vn}: untypeset TeX ${JSON.stringify(v.rawTex)}`);
		if (v.badAnchors.length) problems.push(`${vn}: broken anchors ${v.badAnchors.join(", ")}`);
		if (v.badRelLinks.length) problems.push(`${vn}: broken links ${v.badRelLinks.join(", ")}`);
		if (v.dupIds.length) problems.push(`${vn}: duplicate ids ${v.dupIds.join(", ")}`);
		if (v.overflow) problems.push(`${vn}: horizontal overflow ${v.overflow.scrollW}>${v.overflow.clientW} ${v.overflow.wide.join("; ")}`);
		if (v.blankCanvases.length) problems.push(`${vn}: blank canvases ${v.blankCanvases.join(", ")}`);
		if (v.blankAfter && v.blankAfter.length) problems.push(`${vn}: blank after interaction ${v.blankAfter.join(", ")}`);
		if (v.interaction && v.interaction.length) problems.push(`${vn}: interaction issues:\n      ${v.interaction.join("\n      ")}`);
		if (v.badText.length) problems.push(`${vn}: suspicious text ${JSON.stringify(v.badText)}`);
		if (v.badTextAfter && v.badTextAfter.length) problems.push(`${vn}: suspicious text after interaction ${JSON.stringify(v.badTextAfter)}`);
	}
	const lxIds = (r.lx || []).map((x) => x[0]);
	if (r.sections && lxIds.join() !== r.sections.join()) problems.push(`lecture index pills (${lxIds.join(",")}) differ from sections (${r.sections.join(",")})`);
	if (r.nav && r.nav.join() !== r.sections.join()) problems.push(`top nav (${r.nav.join(",")}) differs from sections (${r.sections.join(",")})`);
	r.problems = problems;
	if (problems.length) failed++;
	const d = r.views.desktop;
	console.log(`${problems.length ? "✗" : "✓"} ${slug}  ${(r.bytes / 1024).toFixed(0)} KB  load ${d.loadMs} ms  maths ${d.mjx}  ranges ${d.controls.ranges}  buttons ${d.controls.buttons}  canvases ${d.controls.canvases}  sections ${r.sections.length}`);
	for (const p of problems) console.log("    - " + p);
	for (const vn of Object.keys(r.views)) for (const e of r.views[vn].errors.slice(0, 8)) console.log(`      [${vn}] ${e.slice(0, 400)}`);
	report.push(r);
}
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 1));
console.log(`\n${slugs.length - failed}/${slugs.length} chapters clean · report and screenshots in ${OUT}`);
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
