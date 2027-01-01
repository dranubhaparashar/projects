#!/usr/bin/env node
// Generates public/lectures/library-catalog.json cleanly from src/pages/lectures/_book.ts
// and src/lib/lectures-library.ts so both Astro and static lecture HTML pages share one source of truth.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const ts = require("typescript");

function loadTsModule(tsPath, mocks = {}) {
	const source = fs.readFileSync(tsPath, "utf-8");
	const compiled = ts.transpileModule(source, {
		compilerOptions: {
			module: ts.ModuleKind.CommonJS,
			target: ts.ScriptTarget.ES2022,
			esModuleInterop: true,
		},
	});
	const mod = { exports: {} };
	const fn = new vm.Script(compiled.outputText, { filename: tsPath });
	const customRequire = (spec) => {
		if (mocks[spec]) return mocks[spec];
		if (spec.startsWith(".")) {
			const resolved = path.resolve(path.dirname(tsPath), spec);
			if (fs.existsSync(resolved + ".ts")) return loadTsModule(resolved + ".ts", mocks);
			if (fs.existsSync(resolved)) return loadTsModule(resolved, mocks);
		}
		return require(spec);
	};
	const wrapper = `(function(exports, require, module, __filename, __dirname) {\n${compiled.outputText}\n})`;
	const compiledFn = vm.runInThisContext(wrapper, { filename: tsPath });
	compiledFn(mod.exports, customRequire, mod, tsPath, path.dirname(tsPath));
	return mod.exports;
}

const bookMod = loadTsModule(path.join(ROOT, "src/pages/lectures/_book.ts"));
const libMod = loadTsModule(path.join(ROOT, "src/lib/lectures-library.ts"), {
	"../pages/lectures/_book": bookMod,
	"./book-icons": {},
});

const payload = libMod.buildLibraryCatalogPayload();
const outPath = path.join(ROOT, "public/lectures/library-catalog.json");
fs.writeFileSync(outPath, JSON.stringify(payload), "utf-8");
const kb = (Buffer.byteLength(JSON.stringify(payload), "utf-8") / 1024).toFixed(1);
console.log(
	`Synced library-catalog.json: ${payload.stats.totalBooks} books, ${payload.stats.totalChapters} chapters (${payload.stats.liveChapters} live, ${payload.stats.plannedChapters} planned) · ${kb} KB`,
);

// Also emit standalone ESM library-search-engine.js for public/lectures/library-reader.js
const engineTsPath = path.join(ROOT, "src/lib/library-search-engine.ts");
const engineJs = ts.transpileModule(fs.readFileSync(engineTsPath, "utf-8"), {
	compilerOptions: {
		module: ts.ModuleKind.ES2022,
		target: ts.ScriptTarget.ES2022,
		removeComments: false,
	},
}).outputText;
const engineOutPath = path.join(ROOT, "public/lectures/library-search-engine.js");
fs.writeFileSync(
	engineOutPath,
	`// Auto-generated from src/lib/library-search-engine.ts by scripts/sync-library-catalog.mjs\n${engineJs}`,
	"utf-8",
);
console.log(`Synced public/lectures/library-search-engine.js (${(Buffer.byteLength(engineJs, "utf-8") / 1024).toFixed(1)} KB)`);
