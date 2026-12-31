import { applyAccentToDocument } from "./setting-utils";
import { normalizeNavPath, pathsEqual, url } from "./url-utils";

interface ScrollPosition {
	x: number;
	y: number;
}

interface SwupVisitLike {
	to: {
		url: string;
		hash: string;
		document?: Document;
	};
	from: {
		url: string;
		hash: string;
	};
	containers: string[];
	history: {
		popstate: boolean;
		direction?: string;
	};
	scroll: {
		reset: boolean;
		animate?: boolean;
		target?: string | false;
	};
	abort: () => void;
}

interface SwupHookRegistryLike {
	on: (
		hook: string,
		handler: (visit: SwupVisitLike) => void | Promise<void>,
		options?: { priority?: number },
	) => void;
	before: (
		hook: string,
		handler: (visit: SwupVisitLike) => void | Promise<void>,
		options?: { priority?: number },
	) => void;
}

interface SwupHeadPluginLike {
	options?: {
		persistAssets?: boolean;
		persistTags?: string | boolean;
		timeout?: number;
	};
}

interface SwupScrollPluginLike {
	options?: {
		animateScroll?:
			| boolean
			| {
					betweenPages?: boolean;
					samePageWithHash?: boolean;
					samePage?: boolean;
			  };
	};
	scrl?: {
		_raf?: number | null;
		options?: {
			onCancel?: () => void;
		};
	};
}

interface SwupInstanceLike {
	location: URL & { url: string };
	navigating: boolean;
	currentHistoryIndex?: number;
	options: {
		ignoreVisit?: (
			rawUrl: string,
			context?: { el?: Element; event?: Event },
		) => boolean;
		skipPopStateHandling?: (event: PopStateEvent) => boolean;
	};
	hooks: SwupHookRegistryLike;
	classes?: {
		clear?: () => void;
	};
	findPlugin?: (
		name: string,
	) => (SwupHeadPluginLike & SwupScrollPluginLike) | undefined;
}

interface EntrySnapshot {
	pathname: string;
	search: string;
	urlPath: string;
	hash: string;
	inPageNav: boolean;
	scrollKey: string;
}

const SCROLL_STORAGE_KEY = "__astro_nav_scroll_cache_v1";
const LIBRARY_STATE_STORAGE_KEY = "__astro_library_ui_state_v1";
const MAX_SCROLL_ENTRIES = 80;
const STUCK_SWUP_CLASSES = [
	"is-changing",
	"is-animating",
	"is-leaving",
	"is-rendering",
	"is-popstate",
];

let lifecycleInitialized = false;
let historyPatched = false;
let swupHooksBound = false;
let scrollKeyCounter = 0;

const executedExternalModules = new Set<string>();
const executedInlineModuleHashes = new Set<string>();

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nextScrollKey(): string {
	scrollKeyCounter += 1;
	return `sk_${Date.now().toString(36)}_${scrollKeyCounter.toString(36)}`;
}

function hashText(input: string): string {
	let hash = 2166136261;
	for (let i = 0; i < input.length; i += 1) {
		hash ^= input.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0).toString(36);
}

export function isSwupIgnoredUrl(rawUrl: string): boolean {
	if (!rawUrl) return false;
	let pathname = rawUrl;
	try {
		const parsed = new URL(rawUrl, window.location.href);
		if (parsed.origin !== window.location.origin) return true;
		pathname = parsed.pathname;
	} catch {
		pathname = rawUrl.split(/[?#]/)[0] || "";
	}
	if (
		/\.(?:html?|pdf|json|xml|txt|csv|png|jpe?g|webp|svg|woff2?|wasm|bin)$/i.test(
			pathname,
		)
	) {
		return true;
	}
	const normalized = normalizeNavPath(pathname);
	if (normalized.includes("/downloads/")) {
		return true;
	}
	const lectureMatch = normalized.match(/^(?:\/projects)?\/lectures\/(.+)$/);
	if (lectureMatch) {
		const rest = lectureMatch[1] || "";
		// Only /lectures/ and /lectures/books/.../ are Astro pages; chapters live in public/lectures/<slug>/.
		if (rest && rest !== "books/" && !rest.startsWith("books/")) {
			return true;
		}
	}
	return false;
}

function readScrollMap(): Record<string, ScrollPosition> {
	try {
		const raw = sessionStorage.getItem(SCROLL_STORAGE_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw) as unknown;
		return isPlainObject(parsed)
			? (parsed as Record<string, ScrollPosition>)
			: {};
	} catch {
		return {};
	}
}

function writeScrollMap(map: Record<string, ScrollPosition>): void {
	try {
		const keys = Object.keys(map);
		if (keys.length > MAX_SCROLL_ENTRIES) {
			for (const staleKey of keys.slice(0, keys.length - MAX_SCROLL_ENTRIES)) {
				delete map[staleKey];
			}
		}
		sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(map));
	} catch {
		// Ignore storage quota or private browsing errors.
	}
}

function saveScrollPosition(scrollKey: string, fallbackUrl: string): void {
	const pos: ScrollPosition = {
		x: Math.round(window.scrollX),
		y: Math.round(window.scrollY),
	};
	const map = readScrollMap();
	if (scrollKey) {
		delete map[scrollKey];
		map[scrollKey] = pos;
	}
	if (fallbackUrl) {
		const urlKey = `url:${fallbackUrl}`;
		delete map[urlKey];
		map[urlKey] = pos;
	}
	writeScrollMap(map);
}

function readSavedScrollPosition(
	scrollKey?: string,
	fallbackUrl?: string,
): ScrollPosition | null {
	const map = readScrollMap();
	if (scrollKey && map[scrollKey]) {
		return map[scrollKey];
	}
	if (fallbackUrl) {
		const urlKey = `url:${fallbackUrl}`;
		if (map[urlKey]) return map[urlKey];
	}
	return null;
}

function restoreScrollPosition(target: ScrollPosition): void {
	const apply = () => {
		window.scrollTo({
			left: target.x,
			top: target.y,
			behavior: "instant" as ScrollBehavior,
		});
	};
	apply();
	requestAnimationFrame(() => {
		apply();
		window.setTimeout(() => {
			if (Math.abs(window.scrollY - target.y) > 4) {
				apply();
			}
		}, 120);
	});
}

function closeFloatingPanels(): void {
	for (const id of [
		"display-setting",
		"nav-menu-panel",
		"search-panel",
		"light-dark-panel",
	]) {
		document.getElementById(id)?.classList.add("float-panel-closed");
	}
}

function clearStuckTransitionState(): void {
	document.documentElement.classList.remove(...STUCK_SWUP_CLASSES);
	const heightExtend = document.getElementById("page-height-extend");
	heightExtend?.classList.add("hidden");
	const toc = document.getElementById("toc-wrapper");
	toc?.classList.remove("toc-not-ready");
}

function syncHomeBodyClass(targetUrl: string): void {
	const body = document.body;
	if (!body) return;
	body.classList.toggle("lg:is-home", pathsEqual(targetUrl, url("/")));
}

function readLibraryUiMap(): Record<string, Record<string, unknown>> {
	try {
		const raw = sessionStorage.getItem(LIBRARY_STATE_STORAGE_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw) as unknown;
		return isPlainObject(parsed)
			? (parsed as Record<string, Record<string, unknown>>)
			: {};
	} catch {
		return {};
	}
}

function writeLibraryUiState(
	key: string,
	state: Record<string, unknown>,
): void {
	try {
		const map = readLibraryUiMap();
		map[key] = state;
		sessionStorage.setItem(LIBRARY_STATE_STORAGE_KEY, JSON.stringify(map));
	} catch {
		// Ignore storage access errors.
	}
}

function saveLibraryOrBookUiState(): void {
	const libShell = document.querySelector<HTMLElement>(".lib-shell");
	if (libShell && libShell.dataset.bound === "1") {
		const activeGroup =
			libShell.querySelector<HTMLElement>("[data-shelf-group].is-active")
				?.dataset.shelfGroup || "all";
		const activeStatus =
			libShell.querySelector<HTMLElement>("[data-status-filter].is-active")
				?.dataset.statusFilter || "all";
		writeLibraryUiState("library-shelf", { activeGroup, activeStatus });
	}

	const bookShell = document.querySelector<HTMLElement>(".book-page-shell");
	if (bookShell && bookShell.dataset.bound === "1") {
		const bookId = bookShell.dataset.bookId || "";
		if (bookId) {
			const filterInput = document.getElementById(
				"book-chapter-filter",
			) as HTMLInputElement | null;
			const expandBtn = document.getElementById("expand-all-previews");
			const collapseBtn = document.getElementById("desktop-toc-collapse");
			writeLibraryUiState(`book:${bookId}`, {
				query: filterInput?.value || "",
				previewsExpanded: expandBtn?.getAttribute("aria-pressed") === "true",
				tocCollapsed: collapseBtn?.getAttribute("aria-expanded") === "false",
			});
		}
	}
}

function whenShellBound(
	shell: HTMLElement,
	applyFn: (target: HTMLElement) => void,
): void {
	if (shell.dataset.bound === "1") {
		applyFn(shell);
		return;
	}
	if (shell.dataset.navWaitBound === "1") return;
	shell.dataset.navWaitBound = "1";

	let settled = false;
	const observer = new MutationObserver(() => {
		if (settled) return;
		if (!shell.isConnected) {
			settled = true;
			observer.disconnect();
			return;
		}
		if (shell.dataset.bound === "1") {
			settled = true;
			observer.disconnect();
			queueMicrotask(() => applyFn(shell));
		}
	});
	observer.observe(shell, {
		attributes: true,
		attributeFilter: ["data-bound"],
	});
	window.setTimeout(() => {
		if (!settled) {
			settled = true;
			observer.disconnect();
			if (shell.isConnected && shell.dataset.bound === "1") {
				applyFn(shell);
			}
		}
	}, 2500);
}

function applySavedLibraryShelfState(libShell: HTMLElement): void {
	const map = readLibraryUiMap();
	const saved = map["library-shelf"];
	if (!saved) return;
	const group = typeof saved.activeGroup === "string" ? saved.activeGroup : "";
	const status =
		typeof saved.activeStatus === "string" ? saved.activeStatus : "";
	if (group) {
		const tab = libShell.querySelector<HTMLButtonElement>(
			`[data-shelf-group="${CSS.escape(group)}"]`,
		);
		if (tab && tab.getAttribute("aria-selected") !== "true") {
			tab.click();
		}
	}
	if (status) {
		const pill = libShell.querySelector<HTMLButtonElement>(
			`[data-status-filter="${CSS.escape(status)}"]`,
		);
		if (pill && pill.getAttribute("aria-pressed") !== "true") {
			pill.click();
		}
	}
}

function applySavedBookPageState(bookShell: HTMLElement): void {
	const bookId = bookShell.dataset.bookId || "";
	if (!bookId) return;
	const map = readLibraryUiMap();
	const saved = map[`book:${bookId}`];
	if (!saved) return;
	const filterInput = document.getElementById(
		"book-chapter-filter",
	) as HTMLInputElement | null;
	if (
		filterInput &&
		typeof saved.query === "string" &&
		filterInput.value !== saved.query
	) {
		filterInput.value = saved.query;
		filterInput.dispatchEvent(new Event("input", { bubbles: true }));
	}
	const expandBtn = document.getElementById("expand-all-previews");
	if (
		expandBtn &&
		saved.previewsExpanded === true &&
		expandBtn.getAttribute("aria-pressed") !== "true"
	) {
		expandBtn.click();
	}
	const collapseBtn = document.getElementById("desktop-toc-collapse");
	if (
		collapseBtn &&
		saved.tocCollapsed === true &&
		collapseBtn.getAttribute("aria-expanded") !== "false"
	) {
		collapseBtn.click();
	}
}

function restoreLibraryOrBookUiState(): void {
	const libShell = document.querySelector<HTMLElement>(".lib-shell");
	if (libShell) {
		whenShellBound(libShell, applySavedLibraryShelfState);
		if (libShell.dataset.navPersistenceBound !== "1") {
			libShell.dataset.navPersistenceBound = "1";
			libShell.addEventListener("click", (event) => {
				const target = event.target instanceof Element ? event.target : null;
				if (target?.closest("[data-shelf-group], [data-status-filter]")) {
					queueMicrotask(saveLibraryOrBookUiState);
				}
			});
		}
	}

	const bookShell = document.querySelector<HTMLElement>(".book-page-shell");
	if (bookShell) {
		whenShellBound(bookShell, applySavedBookPageState);
		if (bookShell.dataset.navPersistenceBound !== "1") {
			bookShell.dataset.navPersistenceBound = "1";
			bookShell.addEventListener("input", (event) => {
				if (
					event.target instanceof HTMLElement &&
					event.target.id === "book-chapter-filter"
				) {
					saveLibraryOrBookUiState();
				}
			});
			bookShell.addEventListener("click", (event) => {
				const target = event.target instanceof Element ? event.target : null;
				if (
					target?.closest(
						"#book-filter-clear, #expand-all-previews, #desktop-toc-collapse",
					)
				) {
					queueMicrotask(saveLibraryOrBookUiState);
				}
			});
		}
	}
}

function seedExecutedScriptsRegistry(): void {
	for (const script of document.querySelectorAll("script")) {
		const srcAttr = script.getAttribute("src");
		if (srcAttr) {
			try {
				executedExternalModules.add(
					new URL(srcAttr, window.location.href).href,
				);
			} catch {
				executedExternalModules.add(srcAttr);
			}
			continue;
		}
		if (script.type === "module") {
			const code = script.textContent?.trim() || "";
			if (code) executedInlineModuleHashes.add(hashText(code));
		}
	}
}

async function runReplacedContainerScripts(): Promise<void> {
	const scripts = Array.from(
		document.querySelectorAll<HTMLScriptElement>("main script, #toc script"),
	);
	const pendingLoads: Promise<void>[] = [];

	for (const oldScript of scripts) {
		if (oldScript.hasAttribute("data-swup-ignore-script")) continue;
		const type = (oldScript.getAttribute("type") || "").trim().toLowerCase();
		if (
			type &&
			type !== "module" &&
			type !== "text/javascript" &&
			type !== "application/javascript"
		) {
			continue;
		}

		const srcAttr = oldScript.getAttribute("src");
		if (srcAttr) {
			let resolvedSrc = srcAttr;
			try {
				resolvedSrc = new URL(srcAttr, window.location.href).href;
			} catch {
				resolvedSrc = srcAttr;
			}
			if (executedExternalModules.has(resolvedSrc)) {
				continue;
			}
			executedExternalModules.add(resolvedSrc);
			const fresh = document.createElement("script");
			for (const attr of Array.from(oldScript.attributes)) {
				fresh.setAttribute(attr.name, attr.value);
			}
			const loadPromise = new Promise<void>((resolve) => {
				const timer = window.setTimeout(resolve, 2000);
				const done = () => {
					window.clearTimeout(timer);
					resolve();
				};
				fresh.addEventListener("load", done, { once: true });
				fresh.addEventListener("error", done, { once: true });
			});
			pendingLoads.push(loadPromise);
			oldScript.replaceWith(fresh);
			continue;
		}

		const code = oldScript.textContent || "";
		if (!code.trim()) continue;
		if (type === "module") {
			const sig = hashText(code.trim());
			if (executedInlineModuleHashes.has(sig)) {
				continue;
			}
			executedInlineModuleHashes.add(sig);
		}
		const fresh = document.createElement("script");
		for (const attr of Array.from(oldScript.attributes)) {
			fresh.setAttribute(attr.name, attr.value);
		}
		fresh.textContent = code;
		oldScript.replaceWith(fresh);
	}

	if (pendingLoads.length > 0) {
		await Promise.all(pendingLoads);
	}
}

export function initNavigationLifecycle(options?: {
	onPageView?: () => void;
	onContentReplace?: () => void;
	onScrollSync?: () => void;
}): void {
	if (lifecycleInitialized) return;
	lifecycleInitialized = true;

	seedExecutedScriptsRegistry();

	if ("scrollRestoration" in window.history) {
		window.history.scrollRestoration = "manual";
	}

	let currentEntry: EntrySnapshot = {
		pathname: normalizeNavPath(window.location.pathname),
		search: window.location.search,
		urlPath: `${window.location.pathname}${window.location.search}`,
		hash: window.location.hash,
		inPageNav: Boolean(
			isPlainObject(window.history.state) && window.history.state.inPageNav,
		),
		scrollKey:
			(isPlainObject(window.history.state) &&
			typeof window.history.state.scrollKey === "string"
				? window.history.state.scrollKey
				: "") || nextScrollKey(),
	};

	let swupTransitionActive = false;
	let swupSettleRaf = 0;
	let scrollSaveTimer = 0;

	const origPushState = window.history.pushState.bind(window.history);
	const origReplaceState = window.history.replaceState.bind(window.history);

	const ensureInitialScrollKey = () => {
		const rawState = isPlainObject(window.history.state)
			? window.history.state
			: {};
		if (rawState.scrollKey !== currentEntry.scrollKey) {
			origReplaceState(
				{
					...rawState,
					scrollKey: currentEntry.scrollKey,
				},
				"",
				window.location.href,
			);
		}
	};
	ensureInitialScrollKey();

	const getSwup = (): SwupInstanceLike | undefined =>
		window.swup as unknown as SwupInstanceLike | undefined;

	if (!historyPatched) {
		historyPatched = true;

		window.history.pushState = (
			data: unknown,
			unused: string,
			nextUrl?: string | URL | null,
		) => {
			const prevState = isPlainObject(window.history.state)
				? window.history.state
				: {};
			const callerState = isPlainObject(data) ? data : {};
			const isSwupCall =
				callerState.source === "swup" &&
				typeof callerState.random === "number" &&
				callerState.random !== prevState.random;

			if (!isSwupCall && !swupTransitionActive) {
				saveScrollPosition(currentEntry.scrollKey, currentEntry.urlPath);
			}

			const resolved = nextUrl
				? new URL(String(nextUrl), window.location.href)
				: new URL(window.location.href);
			const relativeUrl = `${resolved.pathname}${resolved.search}${resolved.hash}`;
			const scrollKey =
				typeof callerState.scrollKey === "string" && callerState.scrollKey
					? callerState.scrollKey
					: nextScrollKey();

			const mergedState: Record<string, unknown> = isSwupCall
				? { ...callerState, scrollKey }
				: {
						...prevState,
						...callerState,
						...(prevState.source ? { source: prevState.source } : {}),
						...(prevState.index !== undefined
							? { index: prevState.index }
							: {}),
						...(prevState.random !== undefined
							? { random: prevState.random }
							: {}),
						...(prevState.source === "swup" ? { url: relativeUrl } : {}),
						inPageNav: true,
						scrollKey,
					};

			origPushState(mergedState, unused, nextUrl);

			const prevPathname = currentEntry.pathname;
			currentEntry = {
				pathname: normalizeNavPath(resolved.pathname),
				search: resolved.search,
				urlPath: `${resolved.pathname}${resolved.search}`,
				hash: resolved.hash,
				inPageNav: Boolean(mergedState.inPageNav),
				scrollKey,
			};

			const swup = getSwup();
			if (swup && !isSwupCall && currentEntry.pathname === prevPathname) {
				try {
					swup.location.href = resolved.href;
				} catch {
					// Ignore if Swup Location rejects updates.
				}
			}
		};

		window.history.replaceState = (
			data: unknown,
			unused: string,
			nextUrl?: string | URL | null,
		) => {
			const prevState = isPlainObject(window.history.state)
				? window.history.state
				: {};
			const callerState = isPlainObject(data) ? data : {};
			const isSwupCall =
				callerState.source === "swup" &&
				typeof callerState.random === "number" &&
				callerState.random !== prevState.random;

			const resolved = nextUrl
				? new URL(String(nextUrl), window.location.href)
				: new URL(window.location.href);
			const relativeUrl = `${resolved.pathname}${resolved.search}${resolved.hash}`;
			const scrollKey =
				(typeof callerState.scrollKey === "string" && callerState.scrollKey) ||
				(typeof prevState.scrollKey === "string" && prevState.scrollKey) ||
				currentEntry.scrollKey ||
				nextScrollKey();

			const mergedState: Record<string, unknown> = isSwupCall
				? { ...prevState, ...callerState, scrollKey }
				: {
						...prevState,
						...callerState,
						...(prevState.source ? { source: prevState.source } : {}),
						...(prevState.index !== undefined
							? { index: prevState.index }
							: {}),
						...(prevState.random !== undefined
							? { random: prevState.random }
							: {}),
						...(prevState.source === "swup" ? { url: relativeUrl } : {}),
						scrollKey,
					};

			origReplaceState(mergedState, unused, nextUrl);

			const prevPathname = currentEntry.pathname;
			currentEntry = {
				pathname: normalizeNavPath(resolved.pathname),
				search: resolved.search,
				urlPath: `${resolved.pathname}${resolved.search}`,
				hash: resolved.hash,
				inPageNav: Boolean(mergedState.inPageNav),
				scrollKey,
			};

			const swup = getSwup();
			if (swup && !isSwupCall && currentEntry.pathname === prevPathname) {
				try {
					swup.location.href = resolved.href;
				} catch {
					// Ignore if Swup Location rejects updates.
				}
			}
		};
	}

	window.addEventListener(
		"scroll",
		() => {
			if (swupTransitionActive) return;
			window.clearTimeout(scrollSaveTimer);
			scrollSaveTimer = window.setTimeout(() => {
				if (swupTransitionActive) return;
				saveScrollPosition(currentEntry.scrollKey, currentEntry.urlPath);
			}, 90);
		},
		{ passive: true },
	);

	window.addEventListener("pagehide", () => {
		saveScrollPosition(currentEntry.scrollKey, currentEntry.urlPath);
		saveLibraryOrBookUiState();
	});

	let pendingPopstateScroll: ScrollPosition | null = null;
	let pendingSkipHashRestore: ScrollPosition | null = null;

	const cancelPendingSmoothScroll = (swup: SwupInstanceLike | undefined) => {
		const scrollPlugin = swup?.findPlugin?.("SwupScrollPlugin");
		const scrl = scrollPlugin?.scrl;
		if (scrl && typeof scrl._raf === "number") {
			window.cancelAnimationFrame(scrl._raf);
			scrl._raf = null;
			scrl.options?.onCancel?.();
		}
	};

	const setupSwup = () => {
		const swup = getSwup();
		if (!swup || swupHooksBound) return;
		swupHooksBound = true;

		const headPlugin = swup.findPlugin?.("SwupHeadPlugin");
		if (headPlugin?.options) {
			headPlugin.options.persistAssets = true;
			headPlugin.options.persistTags =
				'link[rel="stylesheet"], style, script[src]';
			headPlugin.options.timeout = 1500;
		}

		const scrollPlugin = swup.findPlugin?.("SwupScrollPlugin");
		if (scrollPlugin?.options) {
			scrollPlugin.options.animateScroll = {
				betweenPages: false,
				samePageWithHash: true,
				samePage: false,
			};
		}

		const originalIgnoreVisit = swup.options.ignoreVisit;
		swup.options.ignoreVisit = (rawUrl, context) => {
			if (context?.el?.closest("[data-no-swup]")) return true;
			if (isSwupIgnoredUrl(rawUrl)) return true;
			return originalIgnoreVisit ? originalIgnoreVisit(rawUrl, context) : false;
		};

		swup.options.skipPopStateHandling = (event: PopStateEvent) => {
			cancelPendingSmoothScroll(swup);
			const destHref = window.location.href;
			if (isSwupIgnoredUrl(destHref)) {
				window.location.reload();
				return true;
			}

			const destPathname = normalizeNavPath(window.location.pathname);
			const destSearch = window.location.search;
			const destHash = window.location.hash;
			const curPathname = normalizeNavPath(swup.location.pathname);
			const curSearch = swup.location.search;
			const destState = isPlainObject(event.state) ? event.state : {};
			const destScrollKey =
				typeof destState.scrollKey === "string" ? destState.scrollKey : "";

			const samePathname = destPathname === curPathname;
			const hashOnlyChange = samePathname && destSearch === curSearch;
			const inPageTransition =
				samePathname &&
				(Boolean(destState.inPageNav) || currentEntry.inPageNav);

			if (hashOnlyChange || inPageTransition) {
				if (hashOnlyChange && !destHash) {
					pendingSkipHashRestore = readSavedScrollPosition(
						destScrollKey,
						`${window.location.pathname}${window.location.search}`,
					);
				}
				try {
					swup.location.href = destHref;
				} catch {
					// Ignore if URL update fails.
				}
				currentEntry = {
					pathname: destPathname,
					search: destSearch,
					urlPath: `${window.location.pathname}${destSearch}`,
					hash: destHash,
					inPageNav: Boolean(destState.inPageNav),
					scrollKey: destScrollKey || currentEntry.scrollKey,
				};
				if (pendingSkipHashRestore) {
					const target = pendingSkipHashRestore;
					pendingSkipHashRestore = null;
					requestAnimationFrame(() => restoreScrollPosition(target));
				}
				return true;
			}

			// Cross-pathname or distinct Swup query visit: ensure Swup ALWAYS restores it.
			return false;
		};

		// Abort BEFORE SwupHeadPlugin touches <head> if any Swup container is missing in target DOM.
		swup.hooks.before(
			"content:replace",
			(visit) => {
				const doc = visit.to.document;
				if (!doc) return;
				const missingContainer = visit.containers.some(
					(selector) =>
						!document.querySelector(selector) || !doc.querySelector(selector),
				);
				if (missingContainer) {
					visit.abort();
					clearStuckTransitionState();
					swup.navigating = false;
					window.location.assign(`${visit.to.url}${visit.to.hash || ""}`);
				}
			},
			{ priority: -100 },
		);

		swup.hooks.on(
			"visit:start",
			(visit) => {
				cancelPendingSmoothScroll(swup);
				window.clearTimeout(scrollSaveTimer);
				window.cancelAnimationFrame(swupSettleRaf);
				if (!swupTransitionActive) {
					saveScrollPosition(currentEntry.scrollKey, currentEntry.urlPath);
				}
				swupTransitionActive = true;
				saveLibraryOrBookUiState();
				closeFloatingPanels();
				syncHomeBodyClass(visit.to.url);

				const heightExtend = document.getElementById("page-height-extend");
				heightExtend?.classList.remove("hidden");

				const toc = document.getElementById("toc-wrapper");
				toc?.classList.add("toc-not-ready");

				if (visit.history.popstate) {
					const stateObj = isPlainObject(window.history.state)
						? window.history.state
						: {};
					const sk =
						typeof stateObj.scrollKey === "string" ? stateObj.scrollKey : "";
					pendingPopstateScroll = visit.to.hash
						? null
						: readSavedScrollPosition(sk, visit.to.url);
					visit.scroll.reset = false;
					visit.scroll.animate = false;
					visit.scroll.target = visit.to.hash || false;
				} else {
					pendingPopstateScroll = null;
					if (!visit.to.hash) {
						visit.scroll.animate = false;
					}
				}
			},
			{ priority: -100 },
		);

		swup.hooks.on("content:replace", async () => {
			options?.onContentReplace?.();
			await runReplacedContainerScripts();
		});

		swup.hooks.on(
			"content:scroll",
			(visit) => {
				if (visit.history.popstate && !visit.to.hash && pendingPopstateScroll) {
					cancelPendingSmoothScroll(swup);
					const saved = pendingPopstateScroll;
					pendingPopstateScroll = null;
					restoreScrollPosition(saved);
				}
				options?.onScrollSync?.();
			},
			{ priority: 100 },
		);

		swup.hooks.on("page:view", () => {
			const heightExtend = document.getElementById("page-height-extend");
			heightExtend?.classList.add("hidden");

			const stateObj = isPlainObject(window.history.state)
				? window.history.state
				: {};
			currentEntry = {
				pathname: normalizeNavPath(window.location.pathname),
				search: window.location.search,
				urlPath: `${window.location.pathname}${window.location.search}`,
				hash: window.location.hash,
				inPageNav: Boolean(stateObj.inPageNav),
				scrollKey:
					(typeof stateObj.scrollKey === "string" && stateObj.scrollKey) ||
					currentEntry.scrollKey,
			};

			options?.onPageView?.();
			options?.onScrollSync?.();
		});

		// Priority 100 runs AFTER page-level scripts bind click/input listeners in page:view.
		swup.hooks.on(
			"page:view",
			() => {
				restoreLibraryOrBookUiState();
				options?.onScrollSync?.();
			},
			{ priority: 100 },
		);

		swup.hooks.on("visit:end", () => {
			window.cancelAnimationFrame(swupSettleRaf);
			swupSettleRaf = requestAnimationFrame(() => {
				swupTransitionActive = false;
			});
			window.setTimeout(() => {
				swupTransitionActive = false;
				clearStuckTransitionState();
				options?.onScrollSync?.();
			}, 200);
		});

		swup.hooks.on("visit:abort", () => {
			pendingPopstateScroll = null;
			window.cancelAnimationFrame(swupSettleRaf);
			swupTransitionActive = false;
			clearStuckTransitionState();
			swup.navigating = false;
		});
	};

	if (getSwup()?.hooks) {
		setupSwup();
	} else {
		document.addEventListener("swup:enable", setupSwup, { once: true });
	}

	window.addEventListener("pageshow", (event: PageTransitionEvent) => {
		window.cancelAnimationFrame(swupSettleRaf);
		swupTransitionActive = false;
		clearStuckTransitionState();
		closeFloatingPanels();
		applyAccentToDocument();
		syncHomeBodyClass(window.location.pathname);

		const swup = getSwup();
		if (swup) {
			swup.navigating = false;
			swup.classes?.clear?.();
			try {
				swup.location.href = window.location.href;
			} catch {
				// Ignore if Swup Location rejects updates.
			}
		}

		const stateObj = isPlainObject(window.history.state)
			? window.history.state
			: {};
		currentEntry = {
			pathname: normalizeNavPath(window.location.pathname),
			search: window.location.search,
			urlPath: `${window.location.pathname}${window.location.search}`,
			hash: window.location.hash,
			inPageNav: Boolean(stateObj.inPageNav),
			scrollKey:
				(typeof stateObj.scrollKey === "string" && stateObj.scrollKey) ||
				currentEntry.scrollKey,
		};

		restoreLibraryOrBookUiState();

		if (!event.persisted && !window.location.hash) {
			const navEntry = performance.getEntriesByType("navigation")[0] as
				| PerformanceNavigationTiming
				| undefined;
			if (navEntry?.type === "back_forward") {
				const saved = readSavedScrollPosition(
					currentEntry.scrollKey,
					`${window.location.pathname}${window.location.search}`,
				);
				if (saved) {
					restoreScrollPosition(saved);
				}
			}
		}

		options?.onScrollSync?.();
		document.dispatchEvent(
			new CustomEvent("site:pageshow", {
				detail: { persisted: event.persisted },
			}),
		);
	});

	const initialShell = document.querySelector<HTMLElement>(
		".lib-shell, .book-page-shell",
	);
	if (initialShell && initialShell.dataset.bound !== "1") {
		requestAnimationFrame(() => restoreLibraryOrBookUiState());
	} else {
		restoreLibraryOrBookUiState();
	}
}
