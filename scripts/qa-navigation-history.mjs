#!/usr/bin/env node
// Comprehensive browser history (Back/Forward), BFCache, rendering & lifecycle QA suite.
//
// Usage:
//   node scripts/qa-navigation-history.mjs [--dist <dir>] [--mathjax <es5-dir>] [--shots <dir>] [--browsers chromium,firefox,webkit]

import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, firefox, webkit } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (flag, fallback) => {
	const idx = args.indexOf(flag);
	if (idx < 0) return fallback;
	const val = args[idx + 1];
	args.splice(idx, 2);
	return val;
};

const DIST = path.resolve(opt("--dist", path.join(ROOT, "dist")));
const MJ = opt("--mathjax", process.env.MATHJAX_DIR || "");
const SHOTS = opt("--shots", "");
const BROWSERS = opt("--browsers", "chromium")
	.split(",")
	.map((s) => s.trim().toLowerCase())
	.filter(Boolean);

if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const MIME = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".mjs": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".svg": "image/svg+xml",
	".ico": "image/x-icon",
	".woff2": "font/woff2",
	".woff": "font/woff",
	".pdf": "application/pdf",
	".wasm": "application/wasm",
	".bin": "application/octet-stream",
};

const server = http.createServer((req, res) => {
	const reqUrl = new URL(req.url, "http://127.0.0.1");
	const pathname = decodeURIComponent(reqUrl.pathname);
	if (pathname === "/") {
		res.writeHead(302, { Location: "/projects/" });
		res.end();
		return;
	}
	if (pathname === "/favicon.ico") {
		res.writeHead(204);
		res.end();
		return;
	}
	if (!pathname.startsWith("/projects")) {
		res.writeHead(404);
		res.end("Not found");
		return;
	}
	let rel = pathname.slice("/projects".length) || "/";
	if (rel.startsWith("/")) rel = rel.slice(1);
	let filePath = path.join(DIST, rel);
	if (!filePath.startsWith(DIST)) {
		res.writeHead(403);
		res.end();
		return;
	}
	if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
		filePath = path.join(filePath, "index.html");
	} else if (!fs.existsSync(filePath) && fs.existsSync(`${filePath}.html`)) {
		filePath = `${filePath}.html`;
	}
	if (!fs.existsSync(filePath)) {
		res.writeHead(404);
		res.end(`Not found: ${pathname}`);
		return;
	}
	res.writeHead(200, {
		"Content-Type":
			MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
	});
	fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const BASE = `${ORIGIN}/projects/`;
const hasLibraryBooks = fs.existsSync(path.join(DIST, "lectures", "books"));

async function waitForSwupIdle(page, timeoutMs = 6000) {
	await page
		.waitForFunction(
			() => {
				const cls = document.documentElement.classList;
				const stuck =
					cls.contains("is-changing") ||
					cls.contains("is-animating") ||
					cls.contains("is-leaving") ||
					cls.contains("is-rendering");
				const nav = window.swup ? Boolean(window.swup.navigating) : false;
				const main = document.querySelector("main");
				const opOk =
					!main ||
					Number.parseFloat(getComputedStyle(main).opacity || "1") > 0.9;
				return !stuck && !nav && opOk;
			},
			null,
			{ timeout: timeoutMs },
		)
		.catch(() => {});
	await page.waitForTimeout(120);
}

async function safeBack(page) {
	await page.goBack({ timeout: 6000, waitUntil: "commit" }).catch(() => {});
	await page.waitForTimeout(250);
	await waitForSwupIdle(page);
}

async function safeForward(page) {
	await page.goForward({ timeout: 6000, waitUntil: "commit" }).catch(() => {});
	await page.waitForTimeout(250);
	await waitForSwupIdle(page);
}

async function assertAstroPageHealthy(page, expectedPathRe, label, baseline) {
	await waitForSwupIdle(page);
	const state = await page.evaluate(() => {
		const html = document.documentElement;
		const body = document.body;
		const nav = document.getElementById("navbar");
		const h1 = document.querySelector("h1, .hero-title");
		const main = document.querySelector("main");
		const svgs = [
			...document.querySelectorAll("svg:not(.impact-graph-svg)"),
		].map((s) => {
			const r = s.getBoundingClientRect();
			return {
				w: Math.round(r.width),
				h: Math.round(r.height),
				cls: s.getAttribute("class") || "",
			};
		});
		const bigSvgs = svgs.filter((s) => s.w > 100 || s.h > 100);
		return {
			pathname: window.location.pathname,
			href: window.location.href,
			title: document.title,
			htmlClass: html.className,
			htmlFontSize: getComputedStyle(html).fontSize,
			bodyFontSize: getComputedStyle(body).fontSize,
			h1FontSize: h1 ? Number.parseFloat(getComputedStyle(h1).fontSize) : null,
			navHeight: nav ? Math.round(nav.getBoundingClientRect().height) : null,
			mainOpacity: main
				? Number.parseFloat(getComputedStyle(main).opacity)
				: null,
			mainTextLen: main?.textContent?.trim().length ?? 0,
			cssLinks: [
				...document.head.querySelectorAll('link[rel="stylesheet"]'),
			].map((l) => l.getAttribute("href")),
			bigSvgs,
			scrollW: html.scrollWidth,
			clientW: html.clientWidth,
			scrollY: Math.round(window.scrollY),
			swupNavigating: window.swup?.navigating ?? null,
		};
	});

	assert.match(
		state.pathname,
		expectedPathRe,
		`${label}: wrong URL ${state.href}`,
	);
	assert.equal(
		state.htmlFontSize,
		"16px",
		`${label}: html font-size shifted: ${state.htmlFontSize}`,
	);
	assert.equal(
		state.bodyFontSize,
		"16px",
		`${label}: body font-size shifted: ${state.bodyFontSize}`,
	);
	assert.ok(
		state.navHeight !== null && state.navHeight >= 50 && state.navHeight <= 100,
		`${label}: navbar height distorted (${state.navHeight}px)`,
	);
	assert.ok(
		state.mainOpacity > 0.9,
		`${label}: <main> invisible/stuck (opacity=${state.mainOpacity})`,
	);
	assert.ok(
		state.mainTextLen > 80,
		`${label}: <main> empty (${state.mainTextLen} chars)`,
	);
	assert.equal(
		state.bigSvgs.length,
		0,
		`${label}: oversized non-chart SVGs: ${JSON.stringify(state.bigSvgs)}`,
	);
	assert.ok(
		state.scrollW <= state.clientW + 1,
		`${label}: horizontal overflow (${state.scrollW} > ${state.clientW})`,
	);
	assert.equal(state.swupNavigating, false, `${label}: swup still navigating`);
	for (const stuckCls of [
		"is-changing",
		"is-animating",
		"is-leaving",
		"is-rendering",
	]) {
		assert.equal(
			state.htmlClass.includes(stuckCls),
			false,
			`${label}: stuck html class ${stuckCls} (${state.htmlClass})`,
		);
	}
	if (baseline) {
		assert.ok(
			state.cssLinks.length >= baseline.cssLinks.length - 2,
			`${label}: missing stylesheets (${state.cssLinks.length} vs baseline ${baseline.cssLinks.length})`,
		);
		for (const astroCss of baseline.astroCss) {
			assert.ok(
				state.cssLinks.includes(astroCss),
				`${label}: lost core Astro stylesheet ${astroCss}`,
			);
		}
	}
	if (state.h1FontSize !== null) {
		assert.ok(
			state.h1FontSize >= 24 && state.h1FontSize <= 72,
			`${label}: abnormal h1 font-size ${state.h1FontSize}px`,
		);
	}
	return state;
}

async function assertLectureChapterHealthy(page, expectedPathRe, label) {
	await page.waitForTimeout(350);
	const state = await page.evaluate(() => {
		const html = document.documentElement;
		const h1 = document.querySelector("h1");
		const topbar = document.querySelector("nav.topbar");
		const canvases = [...document.querySelectorAll("canvas")];
		const nonEmptyCanvases = canvases.filter((c) => {
			const r = c.getBoundingClientRect();
			return r.width > 10 && r.height > 10;
		});
		const mjxCount = document.querySelectorAll("mjx-container").length;
		const mjxErrs = document.querySelectorAll(
			"mjx-merror, [data-mjx-error]",
		).length;
		return {
			pathname: window.location.pathname,
			href: window.location.href,
			bodyFontSize: getComputedStyle(document.body).fontSize,
			h1FontSize: h1 ? Number.parseFloat(getComputedStyle(h1).fontSize) : null,
			topbarHeight: topbar
				? Math.round(topbar.getBoundingClientRect().height)
				: null,
			canvasCount: canvases.length,
			nonEmptyCanvasCount: nonEmptyCanvases.length,
			mjxCount,
			mjxErrs,
			scrollW: html.scrollWidth,
			clientW: html.clientWidth,
			scrollY: Math.round(window.scrollY),
		};
	});

	assert.match(
		state.pathname,
		expectedPathRe,
		`${label}: wrong lecture URL ${state.href}`,
	);
	assert.ok(
		state.topbarHeight !== null &&
			state.topbarHeight >= 40 &&
			state.topbarHeight <= 80,
		`${label}: lecture topbar broken (${state.topbarHeight}px)`,
	);
	assert.ok(
		state.canvasCount > 0 && state.nonEmptyCanvasCount === state.canvasCount,
		`${label}: lecture canvases missing/collapsed`,
	);
	if (MJ) {
		assert.ok(state.mjxCount > 0, `${label}: MathJax failed to typeset`);
		assert.equal(state.mjxErrs, 0, `${label}: MathJax errors detected`);
	}
	assert.ok(
		state.scrollW <= state.clientW + 1,
		`${label}: lecture horizontal overflow (${state.scrollW} > ${state.clientW})`,
	);
	return state;
}

async function attachErrorCollectors(context, page, errors) {
	await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route) => {
		const reqUrl = route.request().url();
		if (MJ) {
			const m = reqUrl.match(
				/cdnjs\.cloudflare\.com\/ajax\/libs\/mathjax\/3\.2\.2\/(.*)$/,
			);
			if (m) {
				let rel = m[1].split("?")[0];
				if (path.basename(MJ) === "es5" && rel.startsWith("es5/"))
					rel = rel.slice(4);
				const mjFile = path.join(MJ, rel);
				if (fs.existsSync(mjFile)) {
					return route.fulfill({
						status: 200,
						contentType: "text/javascript",
						body: fs.readFileSync(mjFile),
					});
				}
			}
		}
		if (/fonts\.(googleapis|gstatic)\.com/.test(reqUrl)) {
			return route.fulfill({
				status: 200,
				contentType: "text/css",
				body: "",
			});
		}
		if (/api\.(iconify\.design|unisvg\.com|simplesvg\.com)/.test(reqUrl)) {
			return route.fulfill({
				status: 200,
				contentType: "application/json",
				body: "{}",
			});
		}
		return route.abort();
	});

	page.on("pageerror", (err) =>
		errors.push(`pageerror [${page.url()}]: ${err.message}`),
	);
	page.on("console", (msg) => {
		if (msg.type() !== "error") return;
		const txt = msg.text();
		if (
			/ERR_NAME_NOT_RESOLVED|ERR_FAILED|fonts\.googleapis|gc\.zgo\.at|firestore|googleapis|cdnjs/i.test(
				txt,
			)
		) {
			return;
		}
		errors.push(`console.error [${page.url()}]: ${txt}`);
	});
	page.on("response", (res) => {
		if (res.url().startsWith(ORIGIN) && res.status() >= 400) {
			errors.push(`http ${res.status()}: ${res.url()}`);
		}
	});
}

async function runSuiteForBrowser(browserName, launcher) {
	console.log(
		`\n==================== ${browserName.toUpperCase()} ====================`,
	);
	let browser;
	if (browserName === "chromium") {
		try {
			browser = await launcher.launch({
				channel: "chrome",
				headless: true,
				ignoreDefaultArgs: ["--disable-back-forward-cache"],
			});
		} catch {
			browser = await launcher.launch({
				headless: true,
				ignoreDefaultArgs: ["--disable-back-forward-cache"],
			});
		}
	} else {
		try {
			browser = await launcher.launch({ headless: true });
		} catch (launchErr) {
			const msPw = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
			const dirs = fs.existsSync(msPw) ? fs.readdirSync(msPw) : [];
			const matchDir = dirs.find((d) => d.startsWith(`${browserName}-`));
			const fallbackExe = matchDir
				? browserName === "webkit"
					? path.join(msPw, matchDir, "Playwright.exe")
					: path.join(msPw, matchDir, "firefox", "firefox.exe")
				: "";
			if (!fallbackExe || !fs.existsSync(fallbackExe)) throw launchErr;
			browser = await launcher.launch({
				headless: true,
				executablePath: fallbackExe,
			});
		}
	}

	const errors = [];
	try {
		// 1. Desktop test suite
		const desktopCtx = await browser.newContext({
			viewport: { width: 1366, height: 900 },
		});
		const page = await desktopCtx.newPage();
		await attachErrorCollectors(desktopCtx, page, errors);

		await page.goto(BASE, { waitUntil: "domcontentloaded" });
		const homeBase = await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Desktop initial Home",
		);
		homeBase.astroCss = homeBase.cssLinks.filter((href) =>
			href.includes("/_astro/"),
		);

		// Seq 1: Home -> Lectures -> #speech -> speech chapter -> Back -> Back
		console.log(
			"Seq 1: Home -> Lectures -> Speech -> Speech chapter -> Back -> Back",
		);
		await page
			.locator('nav[aria-label="Primary navigation"] a', {
				hasText: "Lectures",
			})
			.click();
		await assertAstroPageHealthy(
			page,
			/^\/projects\/lectures\/$/,
			"Seq1 Lectures",
			homeBase,
		);
		if (SHOTS && browserName === "chromium") {
			await page.screenshot({
				path: path.join(SHOTS, "after-lectures-initial.png"),
			});
		}

		if (hasLibraryBooks) {
			await page
				.locator('a.book-cover-link[href*="/lectures/books/speech/"]')
				.click();
			await assertAstroPageHealthy(
				page,
				/\/lectures\/books\/speech\/$/,
				"Seq1 Speech Book",
				homeBase,
			);
		} else {
			await page.locator('.lectures-jump a[href="#speech"]').click();
			await page.waitForTimeout(200);
		}

		await page.locator('a[href*="/lectures/speech-features/"]').first().click();
		await page.waitForURL(/\/lectures\/speech-features\//);
		await assertLectureChapterHealthy(
			page,
			/\/lectures\/speech-features\/$/,
			"Seq1 Speech chapter",
		);

		// Drive a slider in the chapter to confirm interactivity
		const heroSlider = page.locator("#hero-f");
		if (await heroSlider.count()) {
			await heroSlider.fill("180");
			await heroSlider.dispatchEvent("input");
			assert.equal(await page.locator("#hero-f-o").textContent(), "180");
		}

		await safeBack(page);
		if (hasLibraryBooks) {
			await assertAstroPageHealthy(
				page,
				/\/lectures\/books\/speech\/$/,
				"Seq1 Back to Speech Book",
				homeBase,
			);
			await safeBack(page);
		}
		await assertAstroPageHealthy(
			page,
			/^\/projects\/lectures\/$/,
			"Seq1 Back to Lectures",
			homeBase,
		);
		if (SHOTS && browserName === "chromium") {
			await page.screenshot({
				path: path.join(SHOTS, "after-lectures-back-from-chapter.png"),
			});
		}

		await safeBack(page);
		await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq1 Back to Home",
			homeBase,
		);
		assert.equal(
			(await page.locator("[data-project-card]").count()) > 0,
			true,
			"Home project cards missing after Back",
		);

		// Seq 2 & 3: Lectures -> Chapter section anchor -> Back -> Forward -> Back
		console.log(
			"Seq 2 & 3: Lectures -> chapter section anchor -> Back -> Forward",
		);
		await page.goto(`${BASE}lectures/`, { waitUntil: "domcontentloaded" });
		await assertAstroPageHealthy(
			page,
			/^\/projects\/lectures\/$/,
			"Seq2 Lectures",
			homeBase,
		);
		if (hasLibraryBooks) {
			await page
				.locator('a.book-cover-link[href*="/lectures/books/foundations/"]')
				.click();
			await assertAstroPageHealthy(
				page,
				/\/lectures\/books\/foundations\/$/,
				"Seq2 Foundations Book",
				homeBase,
			);
			// Open preview if collapsed & click anchor
			const previewSummary = page
				.locator("details.chapter-preview summary")
				.first();
			if (await previewSummary.count()) await previewSummary.click();
		}
		await page
			.locator('a[href*="/lectures/what-is-ai/#turing"]')
			.first()
			.click();
		await page.waitForURL(/\/lectures\/what-is-ai\/#turing/);
		const chap2 = await assertLectureChapterHealthy(
			page,
			/\/lectures\/what-is-ai\/$/,
			"Seq2 what-is-ai #turing",
		);
		assert.ok(
			chap2.scrollY > 100,
			`Expected anchor scroll > 100, got ${chap2.scrollY}`,
		);

		await safeBack(page);
		await assertAstroPageHealthy(
			page,
			hasLibraryBooks
				? /\/lectures\/books\/foundations\/$/
				: /^\/projects\/lectures\/$/,
			"Seq2 Back",
			homeBase,
		);
		await safeForward(page);
		await assertLectureChapterHealthy(
			page,
			/\/lectures\/what-is-ai\/$/,
			"Seq3 Forward to chapter",
		);

		// Seq 4: Home -> Problem tab -> Problem area -> Project detail (Technical tab) -> Back x4
		console.log("Seq 4: Home -> Problem tab -> Project detail -> Back -> Back");
		await page.goto(BASE, { waitUntil: "domcontentloaded" });
		await assertAstroPageHealthy(page, /^\/projects\/$/, "Seq4 Home", homeBase);
		await page.evaluate(() => window.scrollTo(0, 750));
		await page.waitForTimeout(160);
		await page.getByRole("tab", { name: "Choose a Problem" }).click();
		await page.waitForTimeout(200);
		assert.match(page.url(), /view=problems/);
		await page
			.locator("#project-discovery-panel-problems [data-problem-option]")
			.first()
			.click();
		await page.waitForTimeout(200);
		assert.match(page.url(), /problem=/);
		await page
			.locator(
				'#project-discovery-panel-problems .problem-detail:not([hidden]) [data-problem-card] h3 a[href*="/posts/"]:not([href*="medclaim-sentinel"])',
			)
			.first()
			.click();
		await page.waitForURL(/\/posts\//);
		await assertAstroPageHealthy(
			page,
			/\/posts\//,
			"Seq4 Project detail",
			homeBase,
		);

		await page.locator('[data-project-view-tab="technical"]').click();
		await page.waitForTimeout(200);
		assert.equal(
			await page
				.locator("project-view-switcher")
				.getAttribute("data-active-view"),
			"technical",
		);

		await safeBack(page);
		assert.equal(
			await page
				.locator("project-view-switcher")
				.getAttribute("data-active-view"),
			"executive",
		);
		await safeBack(page);
		await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq4 Back to Home problem detail",
			homeBase,
		);
		assert.match(page.url(), /view=problems/);
		assert.match(page.url(), /problem=/);
		await safeBack(page);
		await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq4 Back to Home problem overview",
			homeBase,
		);
		assert.match(page.url(), /view=problems/);
		await safeBack(page);
		await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq4 Back to Home projects",
			homeBase,
		);
		assert.match(page.url(), /view=projects/);
		if (SHOTS && browserName === "chromium") {
			await page.screenshot({
				path: path.join(SHOTS, "after-home-back-from-archive-or-problems.png"),
			});
		}

		// Seq 5: Lectures -> Home -> Archive -> Article -> Back -> Back, PLUS scrolled Home -> Project -> Back
		console.log(
			"Seq 5: Lectures -> Home -> Archive -> Article -> Back -> Back -> Back",
		);
		await page.goto(`${BASE}lectures/`, { waitUntil: "domcontentloaded" });
		await assertAstroPageHealthy(
			page,
			/^\/projects\/lectures\/$/,
			"Seq5 Lectures",
			homeBase,
		);
		await page
			.locator('nav[aria-label="Primary navigation"] a', { hasText: "Home" })
			.click();
		await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq5 Home via Swup",
			homeBase,
		);

		// Scroll Home down to project cards and click an in-viewport card, then Back must restore exact scroll
		const targetCardLink = page
			.locator(
				'[data-project-card] .project-card-title a:not([href*="medclaim-sentinel"])',
			)
			.nth(3);
		await targetCardLink.scrollIntoViewIfNeeded();
		await page.waitForTimeout(200);
		const preClickHomeScrollY = await page.evaluate(() =>
			Math.round(window.scrollY),
		);
		assert.ok(
			preClickHomeScrollY >= 400,
			`Expected scrolled Home position >= 400 before card click, got ${preClickHomeScrollY}`,
		);
		await targetCardLink.click();
		await assertAstroPageHealthy(page, /\/posts\//, "Seq5 Card Post", homeBase);
		await safeBack(page);
		const restoredHome = await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq5 Back to Scrolled Home",
			homeBase,
		);
		assert.ok(
			Math.abs(restoredHome.scrollY - preClickHomeScrollY) <= 80,
			`Seq5 Home scroll position not restored: expected ~${preClickHomeScrollY}, got ${restoredHome.scrollY}`,
		);
		if (SHOTS && browserName === "chromium") {
			await page.screenshot({
				path: path.join(SHOTS, "after-home-restored-from-archive.png"),
			});
		}

		await page
			.locator('nav[aria-label="Primary navigation"] a', { hasText: "Archive" })
			.click();
		await assertAstroPageHealthy(
			page,
			/^\/projects\/archive\/$/,
			"Seq5 Archive",
			homeBase,
		);
		await page.locator('main a[href*="/posts/"]').first().waitFor();
		await page.evaluate(() => window.scrollTo(0, 220));
		await page.waitForTimeout(180);
		const archiveLastLink = page
			.locator('main a[href*="/posts/"]:not([href*="medclaim-sentinel"])')
			.nth(4);
		await archiveLastLink.scrollIntoViewIfNeeded();
		await page.waitForTimeout(160);
		const preClickArchiveY = await page.evaluate(() =>
			Math.round(window.scrollY),
		);
		await archiveLastLink.click();
		await assertAstroPageHealthy(page, /\/posts\//, "Seq5 Article", homeBase);

		await safeBack(page);
		const restoredArchive = await assertAstroPageHealthy(
			page,
			/^\/projects\/archive\/$/,
			"Seq5 Back to Archive",
			homeBase,
		);
		await page.locator('main a[href*="/posts/"]').first().waitFor();
		assert.ok(
			Math.abs(restoredArchive.scrollY - preClickArchiveY) <= 80,
			`Seq5 Archive scroll position not restored: expected ~${preClickArchiveY}, got ${restoredArchive.scrollY}`,
		);

		await safeBack(page);
		await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq5 Back to Home from Archive",
			homeBase,
		);

		// Seq 6: 10 repeated navigation cycles + duplicate listener check
		console.log("Seq 6: 10 repeated navigation cycles");
		await page.goto(BASE, { waitUntil: "domcontentloaded" });
		await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq6 Home start",
			homeBase,
		);
		for (let i = 0; i < 10; i++) {
			await page
				.locator('nav[aria-label="Primary navigation"] a', {
					hasText: "Lectures",
				})
				.click();
			await assertAstroPageHealthy(
				page,
				/^\/projects\/lectures\/$/,
				`Cycle ${i + 1} Lectures`,
				homeBase,
			);
			await page
				.locator('nav[aria-label="Primary navigation"] a', {
					hasText: "Impact Domain",
				})
				.click();
			await assertAstroPageHealthy(
				page,
				/^\/projects\/impact-domain\/$/,
				`Cycle ${i + 1} Impact`,
				homeBase,
			);
			await page
				.locator('nav[aria-label="Primary navigation"] a', {
					hasText: "Archive",
				})
				.click();
			await assertAstroPageHealthy(
				page,
				/^\/projects\/archive\/$/,
				`Cycle ${i + 1} Archive`,
				homeBase,
			);
			await page
				.locator('nav[aria-label="Primary navigation"] a', { hasText: "Home" })
				.click();
			await assertAstroPageHealthy(
				page,
				/^\/projects\/$/,
				`Cycle ${i + 1} Home`,
				homeBase,
			);
		}

		// Verify card detail toggle & Display Settings did not accumulate duplicate listeners (single click must open)
		const firstCard = page.locator("[data-project-card]").first();
		await firstCard
			.locator("[data-project-detail-toggle]")
			.evaluate((el) =>
				el.dispatchEvent(
					new MouseEvent("click", { bubbles: true, cancelable: true }),
				),
			);
		assert.equal(
			await firstCard.evaluate((el) => el.hasAttribute("data-detail-open")),
			true,
			"Project detail toggle failed after 10 cycles (duplicate click listener!)",
		);

		// Verify Display Settings toggle works cleanly after 10 cycles
		await page.locator("#display-settings-switch").click();
		assert.equal(
			await page
				.locator("#display-setting")
				.evaluate((el) => !el.classList.contains("float-panel-closed")),
			true,
			"Display settings panel failed to open after 10 cycles",
		);
		await page.locator("#display-settings-switch").click();

		// Verify Impact Domain layout switch + Back -> Back
		await page
			.locator('nav[aria-label="Primary navigation"] a', {
				hasText: "Impact Domain",
			})
			.click();
		await assertAstroPageHealthy(
			page,
			/^\/projects\/impact-domain\/$/,
			"Seq6 Impact Domain",
			homeBase,
		);
		await page.locator('[data-impact-layout="tree"]').click();
		await page.waitForTimeout(200);
		assert.match(page.url(), /layout=tree/);
		await safeBack(page);
		assert.match(page.url(), /layout=cluster/);
		await safeBack(page);
		await assertAstroPageHealthy(
			page,
			/^\/projects\/$/,
			"Seq6 Back from Impact Domain to Home",
			homeBase,
		);

		// Seq 7: Direct URL entry, reload, pagination, admin link, theme persistence
		console.log("Seq 7: Direct entry, reload, pagination, theme persistence");
		await page.goto(`${BASE}2/`, { waitUntil: "domcontentloaded" });
		await assertAstroPageHealthy(
			page,
			/^\/projects\/2\/$/,
			"Seq7 Page 2 direct",
			homeBase,
		);
		await page.reload({ waitUntil: "domcontentloaded" });
		await assertAstroPageHealthy(
			page,
			/^\/projects\/2\/$/,
			"Seq7 Page 2 reload",
			homeBase,
		);

		await page.goto(`${BASE}posts/healthbook-ai/healthbook-ai/`, {
			waitUntil: "domcontentloaded",
		});
		await assertAstroPageHealthy(
			page,
			/\/posts\/healthbook-ai\/healthbook-ai\/$/,
			"Seq7 Post direct",
			homeBase,
		);
		await page.reload({ waitUntil: "domcontentloaded" });
		await assertAstroPageHealthy(
			page,
			/\/posts\/healthbook-ai\/healthbook-ai\/$/,
			"Seq7 Post reload",
			homeBase,
		);

		// Library flow (when 27-volume library is present)
		if (hasLibraryBooks) {
			console.log(
				"Seq 8: 27-Volume Digital Library -> Book -> Chapter -> Back -> Book -> Back -> Library",
			);
			await page.goto(`${BASE}lectures/`, { waitUntil: "domcontentloaded" });
			await assertAstroPageHealthy(
				page,
				/^\/projects\/lectures\/$/,
				"Lib start",
				homeBase,
			);
			await page.locator('[data-shelf-group="language-perception"]').click();
			await page.locator('[data-status-filter="live"]').click();
			await page.evaluate(() => window.scrollTo(0, 340));
			await page.waitForTimeout(160);
			await page
				.locator('a.book-cover-link[href*="/lectures/books/speech/"]')
				.click();
			await assertAstroPageHealthy(
				page,
				/\/lectures\/books\/speech\/$/,
				"Lib Book Speech",
				homeBase,
			);
			await page.locator("#book-chapter-filter").fill("mfcc");
			await page.waitForTimeout(160);
			await page.evaluate(() => window.scrollTo(0, 260));
			await page.waitForTimeout(160);
			await page
				.locator('a.chapter-title-link[href*="/lectures/speech-features/"]')
				.click();
			await page.waitForURL(/\/lectures\/speech-features\//);
			await assertLectureChapterHealthy(
				page,
				/\/lectures\/speech-features\/$/,
				"Lib Chapter Speech",
			);

			await safeBack(page);
			await assertAstroPageHealthy(
				page,
				/\/lectures\/books\/speech\/$/,
				"Lib Back to Book",
				homeBase,
			);
			assert.equal(
				await page.locator("#book-chapter-filter").inputValue(),
				"mfcc",
				"Book chapter filter lost on Back",
			);

			await safeBack(page);
			await assertAstroPageHealthy(
				page,
				/^\/projects\/lectures\/$/,
				"Lib Back to Library",
				homeBase,
			);
			assert.equal(
				await page
					.locator('[data-shelf-group="language-perception"]')
					.getAttribute("aria-selected"),
				"true",
				"Library shelf tab lost on Back",
			);
			assert.equal(
				await page
					.locator('[data-status-filter="live"]')
					.getAttribute("aria-pressed"),
				"true",
				"Library status filter lost on Back",
			);
		}

		// 2. Mobile viewport suite
		console.log("Mobile viewport checks (390x844)");
		const mobileCtx = await browser.newContext({
			viewport: { width: 390, height: 844 },
			isMobile: browserName !== "firefox",
			hasTouch: true,
		});
		const mPage = await mobileCtx.newPage();
		await attachErrorCollectors(mobileCtx, mPage, errors);

		await mPage.goto(BASE, { waitUntil: "domcontentloaded" });
		const mobileBase = await assertAstroPageHealthy(
			mPage,
			/^\/projects\/$/,
			"Mobile Home",
		);
		mobileBase.astroCss = mobileBase.cssLinks.filter((href) =>
			href.includes("/_astro/"),
		);

		await mPage.locator("#nav-menu-switch").click();
		await mPage.locator("#nav-menu-panel a", { hasText: "Lectures" }).click();
		await assertAstroPageHealthy(
			mPage,
			/^\/projects\/lectures\/$/,
			"Mobile Lectures",
			mobileBase,
		);
		if (hasLibraryBooks) {
			await mPage
				.locator('a.book-cover-link[href*="/lectures/books/speech/"]')
				.click();
			await assertAstroPageHealthy(
				mPage,
				/\/lectures\/books\/speech\/$/,
				"Mobile Speech Book",
				mobileBase,
			);
		}
		await mPage
			.locator('a[href*="/lectures/speech-features/"]')
			.first()
			.click();
		await mPage.waitForURL(/\/lectures\/speech-features\//);
		await assertLectureChapterHealthy(
			mPage,
			/\/lectures\/speech-features\/$/,
			"Mobile Speech Chapter",
		);

		await safeBack(mPage);
		await assertAstroPageHealthy(
			mPage,
			hasLibraryBooks
				? /\/lectures\/books\/speech\/$/
				: /^\/projects\/lectures\/$/,
			"Mobile Back from Chapter",
			mobileBase,
		);
		if (hasLibraryBooks) {
			await safeBack(mPage);
			await assertAstroPageHealthy(
				mPage,
				/^\/projects\/lectures\/$/,
				"Mobile Back to Library",
				mobileBase,
			);
		}
		await safeBack(mPage);
		await assertAstroPageHealthy(
			mPage,
			/^\/projects\/$/,
			"Mobile Back to Home",
			mobileBase,
		);

		await desktopCtx.close();
		await mobileCtx.close();
	} finally {
		await browser.close();
	}

	assert.equal(
		errors.length,
		0,
		`${browserName} reported errors:\n${errors.join("\n")}`,
	);
	console.log(`${browserName.toUpperCase()} PASSED`);
}

const launchers = { chromium, firefox, webkit };
try {
	for (const name of BROWSERS) {
		const launcher = launchers[name];
		if (!launcher) throw new Error(`Unknown browser: ${name}`);
		await runSuiteForBrowser(name, launcher);
	}
	console.log("\nALL NAVIGATION & HISTORY REGRESSION TESTS PASSED!");
} finally {
	server.close();
}
