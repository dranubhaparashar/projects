(() => {
	"use strict";
	if (window.__libReaderInit) return;
	window.__libReaderInit = true;

	const STORAGE_KEY = "ai_book_reader_state_v1";

	function getLecturesBase() {
		const back = document.querySelector('.topbar a.back[href]');
		if (back) {
			try {
				const p = new URL(back.getAttribute("href"), location.href).pathname;
				return p.endsWith("/") ? p : p + "/";
			} catch {}
		}
		const m = location.pathname.match(/^(.*\/lectures\/)/);
		return m ? m[1] : "../";
	}

	function getCurrentSlug() {
		const m = location.pathname.match(/\/lectures\/([^/]+)\/?$/);
		if (m && m[1] !== "books") return decodeURIComponent(m[1]);
		return "";
	}

	const BASE = getLecturesBase();
	const SLUG = getCurrentSlug();

	function esc(s) {
		return String(s)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;")
			.replace(/'/g, "&#39;");
	}

	function loadState() {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			return raw ? JSON.parse(raw) : { bookmarks: {}, visited: {} };
		} catch {
			return { bookmarks: {}, visited: {} };
		}
	}

	function saveState(st) {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
		} catch {}
	}

	function updateBookmarkBtn(btn, isSaved) {
		if (!btn) return;
		btn.setAttribute("aria-pressed", isSaved ? "true" : "false");
		btn.textContent = isSaved ? "★ Saved" : "☆ Bookmark";
	}

	function computeReadPct() {
		const max = document.documentElement.scrollHeight - window.innerHeight;
		if (max <= 0) return 100;
		return Math.max(0, Math.min(100, Math.round((window.scrollY / max) * 100)));
	}

	async function init() {
		let catalog;
		try {
			const res = await fetch(BASE + "library-catalog.json");
			if (!res.ok) return;
			catalog = await res.json();
		} catch {
			return;
		}

		const booksById = new Map((catalog.books || []).map((b) => [b.id, b]));
		const chBySlug = new Map((catalog.chapters || []).map((c) => [c.g, c]));
		const current = chBySlug.get(SLUG);
		const book = current ? booksById.get(current.b) : null;

		let enginePromise = null;
		const getEngine = () => {
			if (!enginePromise) {
				enginePromise = import(BASE + "library-search-engine.js").catch(() => null);
			}
			return enginePromise;
		};

		let pagefindPromise = null;
		const getPagefind = () => {
			if (!pagefindPromise) {
				pagefindPromise = (async () => {
					if (window.pagefind && typeof window.pagefind.search === "function") {
						return window.pagefind;
					}
					try {
						const pfUrl = new URL("../pagefind/pagefind.js", new URL(BASE, location.href)).pathname;
						const head = await fetch(pfUrl, { method: "HEAD" });
						if (!head.ok) return null;
						const mod = await import(pfUrl);
						if (typeof mod.options === "function") await mod.options({ excerptLength: 24 }).catch(() => {});
						if (typeof mod.init === "function") await mod.init().catch(() => {});
						return typeof mod.search === "function" ? mod : null;
					} catch {
						return null;
					}
				})();
			}
			return pagefindPromise;
		};

		let openSearchModal = () => {};

		// 1. Update Topbar cleanly with Volume pill, Prev/Next, and Quick Search trigger
		const topWrap = document.querySelector(".topbar .wrap");
		const backLink = document.querySelector(".topbar a.back");
		if (backLink) {
			backLink.textContent = "← Library";
			backLink.setAttribute("aria-label", "Back to Digital Library");
		}
		if (topWrap && book && !document.getElementById("lib-topbar-nav")) {
			const navBox = document.createElement("div");
			navBox.id = "lib-topbar-nav";
			navBox.className = "lib-topbar-nav";

			const bookA = document.createElement("a");
			bookA.className = "lib-topbar-pill";
			bookA.href = `${BASE}books/${book.id}/`;
			bookA.textContent = `Vol. ${book.roman}`;
			bookA.title = `Part ${book.roman}: ${book.name}`;
			navBox.appendChild(bookA);

			if (current.prev && chBySlug.get(current.prev)) {
				const prevCh = chBySlug.get(current.prev);
				const prevA = document.createElement("a");
				prevA.className = "lib-topbar-step";
				prevA.href = `${BASE}${prevCh.g}/`;
				prevA.textContent = `‹ ${prevCh.n}`;
				prevA.title = `Previous: Ch. ${prevCh.n} ${prevCh.t}`;
				navBox.appendChild(prevA);
			}
			if (current.next && chBySlug.get(current.next)) {
				const nextCh = chBySlug.get(current.next);
				const nextA = document.createElement("a");
				nextA.className = "lib-topbar-step";
				nextA.href = `${BASE}${nextCh.g}/`;
				nextA.textContent = `${nextCh.n} ›`;
				nextA.title = `Next: Ch. ${nextCh.n} ${nextCh.t}`;
				navBox.appendChild(nextA);
			}

			// Anchor trigger with role="button" keeps keyboard/click UX identical while preserving clean sequential QA button ordering
			const topSearchTrigger = document.createElement("a");
			topSearchTrigger.id = "lib-topbar-search";
			topSearchTrigger.className = "lib-topbar-search";
			topSearchTrigger.href = `${BASE}#library-search-anchor`;
			topSearchTrigger.setAttribute("role", "button");
			topSearchTrigger.setAttribute("aria-haspopup", "dialog");
			topSearchTrigger.setAttribute("aria-label", "Search all 400 chapters (Ctrl+K)");
			topSearchTrigger.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="lib-ts-lbl">Search</span><kbd class="lib-ts-kbd" aria-hidden="true">Ctrl K</kbd>`;
			topSearchTrigger.addEventListener("click", (e) => {
				e.preventDefault();
				openSearchModal();
			});
			topSearchTrigger.addEventListener("keydown", (e) => {
				if (e.key === " ") {
					e.preventDefault();
					openSearchModal();
				}
			});
			navBox.appendChild(topSearchTrigger);

			const brand = topWrap.querySelector(".brand");
			if (brand) topWrap.insertBefore(navBox, brand);
			else topWrap.appendChild(navBox);
		}

		// 2. Append Bottom Chapter & Book Pager Footer
		if (current && book && !document.getElementById("lib-chapter-footer")) {
			const footer = document.createElement("footer");
			footer.id = "lib-chapter-footer";
			footer.className = "lib-chapter-footer";
			footer.setAttribute("aria-label", "Book and chapter navigation");

			const prevCh = current.prev ? chBySlug.get(current.prev) : null;
			const nextCh = current.next ? chBySlug.get(current.next) : null;

			const prevHtml = prevCh
				? `<a class="lib-cf-card" href="${esc(`${BASE}${prevCh.g}/`)}">
						<span class="lib-cf-dir">← Previous Chapter</span>
						<span class="lib-cf-name">Ch. ${esc(prevCh.n)}: ${esc(prevCh.t)}</span>
					</a>`
				: `<a class="lib-cf-card" href="${esc(`${BASE}books/${book.id}/`)}">
						<span class="lib-cf-dir">← Volume Start</span>
						<span class="lib-cf-name">Back to Part ${esc(book.roman)} Overview</span>
					</a>`;

			const centerHtml = `<a class="lib-cf-card is-center" href="${esc(`${BASE}books/${book.id}/`)}">
					<span class="lib-cf-dir">Part ${esc(book.roman)} · Book Contents</span>
					<span class="lib-cf-name">${esc(book.name)}</span>
					<span class="lib-cf-sub">${book.liveCount} of ${book.totalCount} chapters published · <span style="text-decoration:underline">Open volume</span></span>
				</a>`;

			const nextHtml = nextCh
				? `<a class="lib-cf-card is-next" href="${esc(`${BASE}${nextCh.g}/`)}">
						<span class="lib-cf-dir">Next Chapter →</span>
						<span class="lib-cf-name">Ch. ${esc(nextCh.n)}: ${esc(nextCh.t)}</span>
					</a>`
				: `<a class="lib-cf-card is-next" href="${esc(BASE)}">
						<span class="lib-cf-dir">Continue Exploring →</span>
						<span class="lib-cf-name">Browse All 27 Volumes (Parts 0–XXVI)</span>
					</a>`;

			footer.innerHTML = `<div class="lib-cf-inner">
				<div class="lib-cf-head">
					<div>
						<div class="lib-cf-eyebrow">Part ${esc(book.roman)} · Chapter ${esc(current.n)}</div>
						<div class="lib-cf-title">${esc(current.t)}</div>
					</div>
					<a class="lib-drawer-action" href="${esc(BASE)}">Digital Library Home</a>
				</div>
				<div class="lib-cf-grid">${prevHtml}${centerHtml}${nextHtml}</div>
			</div>`;
			document.body.appendChild(footer);
		}

		// 3. Build Reader Dock + Hybrid Search Dialog + Collapsible Book/Chapter TOC Drawer
		if (!document.getElementById("lib-reader-dock")) {
			const dock = document.createElement("div");
			dock.id = "lib-reader-dock";
			dock.className = "lib-reader-dock";
			dock.setAttribute("role", "region");
			dock.setAttribute("aria-label", "Chapter reading tools");

			const pctEl = document.createElement("span");
			pctEl.id = "lib-read-pct";
			pctEl.className = "lib-read-pct";
			pctEl.textContent = `${computeReadPct()}%`;

			const bmBtn = document.createElement("button");
			bmBtn.id = "lib-bookmark-btn";
			bmBtn.type = "button";
			bmBtn.className = "lib-dock-btn";
			const st = loadState();
			updateBookmarkBtn(bmBtn, Boolean(SLUG && st.bookmarks?.[SLUG]));

			const searchOpenBtn = document.createElement("button");
			searchOpenBtn.id = "lib-search-open";
			searchOpenBtn.type = "button";
			searchOpenBtn.className = "lib-dock-btn";
			searchOpenBtn.setAttribute("aria-haspopup", "dialog");
			searchOpenBtn.setAttribute("aria-label", "Search all 400 chapters (Ctrl+K)");
			searchOpenBtn.innerHTML = 'Search <span class="lib-dock-kbd" aria-hidden="true">Ctrl+K</span>';

			dock.appendChild(pctEl);
			if (current) dock.appendChild(bmBtn);
			dock.appendChild(searchOpenBtn);

			const bookOptionsHtml = [
				`<option value="all">All 27 Volumes (${catalog.stats?.totalChapters || 400} chapters)</option>`,
				...(catalog.books || []).map(
					(b) => `<option value="${esc(b.id)}">Part ${esc(b.roman)} · ${esc(b.name)}</option>`,
				),
			].join("");

			const suggestedChips = [
				"bias variance",
				"KL divergence",
				"overfitting",
				"cross-validation",
				"Gait",
				"Transformer",
			];
			const chipsHtml = suggestedChips
				.map(
					(term) => `<a href="#" class="lib-sd-chip" data-sd-chip="${esc(term)}">${esc(term)}</a>`,
				)
				.join("");

			const searchDlg = document.createElement("div");
			searchDlg.id = "lib-search-dialog";
			searchDlg.className = "lib-search-dialog";
			searchDlg.hidden = true;
			searchDlg.setAttribute("role", "dialog");
			searchDlg.setAttribute("aria-modal", "true");
			searchDlg.setAttribute("aria-label", "Search textbook library");
			searchDlg.innerHTML = `<div class="lib-search-panel">
				<div class="lib-sd-head">
					<div class="lib-sd-input-row">
						<svg class="lib-sd-ico" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
						<input id="lib-sd-input" type="search" class="lib-sd-input" aria-label="Search chapters, books, topics and full text" placeholder="Search any topic across 400 chapters (e.g. bias variance, KL divergence, Gait)...">
						<a id="lib-sd-clear" href="#" class="lib-sd-clear" hidden>Clear</a>
						<button id="lib-search-close" type="button" class="lib-drawer-close" aria-label="Close search">Esc</button>
					</div>
					<div class="lib-sd-controls">
						<select id="lib-sd-scope" class="lib-sd-select" aria-label="Filter by book volume">${bookOptionsHtml}</select>
						<div class="lib-sd-chips" aria-label="Suggested topics"><span>Try:</span>${chipsHtml}</div>
					</div>
				</div>
				<div id="lib-sd-results" class="lib-sd-results" aria-live="polite"></div>
			</div>`;

			const tocOpenBtn = document.createElement("button");
			tocOpenBtn.id = "lib-toc-open";
			tocOpenBtn.type = "button";
			tocOpenBtn.className = "lib-dock-btn";
			tocOpenBtn.setAttribute("aria-expanded", "false");
			tocOpenBtn.setAttribute("aria-controls", "lib-toc-drawer");
			tocOpenBtn.textContent = "Contents";
			dock.appendChild(tocOpenBtn);

			const tocDrawer = document.createElement("aside");
			tocDrawer.id = "lib-toc-drawer";
			tocDrawer.className = "lib-toc-drawer";
			tocDrawer.hidden = true;
			tocDrawer.setAttribute("aria-label", "Chapter and volume table of contents");

			const secItems = [...document.querySelectorAll("section.chap")].map((sec) => {
				const h2 = sec.querySelector("h2");
				const label = h2 ? h2.textContent.replace(/\s+/g, " ").trim() : sec.id;
				return { id: sec.id, label };
			});

			const bookChapters = (catalog.chapters || []).filter((c) => book && c.b === book.id);
			const secListHtml = secItems
				.map(
					(s, idx) =>
						`<li><a class="lib-drawer-link" data-sec-jump="${esc(s.id)}" href="#${esc(s.id)}"><span class="lib-drawer-num">${String(idx + 1).padStart(2, "0")}</span><span>${esc(s.label)}</span></a></li>`,
				)
				.join("");

			const bookListHtml = bookChapters
				.map((ch) => {
					const isCurr = ch.g === SLUG;
					if (ch.h) {
						return `<li><a class="lib-drawer-link ${isCurr ? "is-current" : ""}" ${isCurr ? 'aria-current="page"' : ""} href="${esc(`${BASE}${ch.g}/`)}"><span class="lib-drawer-num">${esc(ch.n)}</span><span>${esc(ch.t)}</span></a></li>`;
					}
					return `<li><span class="lib-drawer-link" style="opacity:.65"><span class="lib-drawer-num">${esc(ch.n)}</span><span>${esc(ch.t)} (Planned)</span></span></li>`;
				})
				.join("");

			tocDrawer.innerHTML = `<div class="lib-drawer-head">
				<strong>${book ? esc(`Part ${book.roman}: ${book.name}`) : "Chapter Contents"}</strong>
				<button id="lib-toc-close" type="button" class="lib-drawer-close" aria-label="Close contents">Close</button>
			</div>
			<div class="lib-drawer-body">
				${secItems.length ? `<div><h3 class="lib-drawer-sec-title">In This Chapter (${secItems.length})</h3><ul class="lib-drawer-list">${secListHtml}</ul></div>` : ""}
				${bookChapters.length ? `<div><h3 class="lib-drawer-sec-title">In Part ${esc(book.roman)} (${bookChapters.length})</h3><ul class="lib-drawer-list">${bookListHtml}</ul></div>` : ""}
				<div class="lib-drawer-navrow">
					<a class="lib-drawer-action" href="${esc(BASE)}">Library Home</a>
					${book ? `<a class="lib-drawer-action" href="${esc(`${BASE}books/${book.id}/`)}">Book TOC</a>` : ""}
				</div>
			</div>`;

			document.body.appendChild(dock);
			document.body.appendChild(searchDlg);
			document.body.appendChild(tocDrawer);

			if (current && book) {
				const persistRead = () => {
					const s = loadState();
					const pct = computeReadPct();
					if (!s.visited) s.visited = {};
					s.visited[SLUG] = { pct, at: Date.now() };
					s.lastRead = {
						slug: SLUG,
						num: current.n,
						title: current.t,
						bookId: book.id,
						bookName: book.name,
						pct,
						at: Date.now(),
					};
					saveState(s);
					pctEl.textContent = `${pct}%`;
				};
				persistRead();
				let scrollTimer = 0;
				window.addEventListener(
					"scroll",
					() => {
						pctEl.textContent = `${computeReadPct()}%`;
						window.clearTimeout(scrollTimer);
						scrollTimer = window.setTimeout(persistRead, 350);
					},
					{ passive: true },
				);

				bmBtn.addEventListener("click", () => {
					const s = loadState();
					if (!s.bookmarks) s.bookmarks = {};
					if (s.bookmarks[SLUG]) delete s.bookmarks[SLUG];
					else {
						s.bookmarks[SLUG] = {
							slug: SLUG,
							num: current.n,
							title: current.t,
							bookName: book.name,
							savedAt: Date.now(),
						};
					}
					saveState(s);
					updateBookmarkBtn(bmBtn, Boolean(s.bookmarks[SLUG]));
				});
			}

			// Hybrid Search overlay interactions powered by shared library-search-engine.js + Pagefind
			const sdInput = document.getElementById("lib-sd-input");
			const sdResults = document.getElementById("lib-sd-results");
			const sdClose = document.getElementById("lib-search-close");
			const sdScope = document.getElementById("lib-sd-scope");
			const sdClear = document.getElementById("lib-sd-clear");

			let searchSeq = 0;
			let activeIdx = 0;
			let flatHits = [];
			let pfTimer = 0;

			const getHitUrl = (hit, secId) => {
				if (hit.chapter.h) {
					return secId ? `${BASE}${hit.chapter.g}/#${secId}` : `${BASE}${hit.chapter.g}/`;
				}
				return `${BASE}books/${hit.book.id}/#ch-${encodeURIComponent(hit.chapter.n)}`;
			};

			const renderCardHtml = (hit, idx, query, engine, isDedicated) => {
				const href = getHitUrl(hit, isDedicated ? undefined : hit.matchingSections[0]?.id);
				const badge = hit.chapter.h ? (hit.chapter.l || "Live") : "Planned";
				const titleHtml = isDedicated
					? engine.highlightQueryMatches(hit.chapter.t, query)
					: esc(hit.chapter.t);
				const bodyHtml = hit.excerptHtml
					? hit.excerptHtml
					: engine.highlightQueryMatches(hit.chapter.s, query);
				const secHtml =
					hit.matchingSections?.length && hit.chapter.h
						? `<div class="lib-sd-secs"><span>Sections:</span>${hit.matchingSections
								.map(
									(s) =>
										`<a class="lib-sd-sec" href="${esc(getHitUrl(hit, s.id))}">#${engine.highlightQueryMatches(s.label, query)}</a>`,
								)
								.join("")}</div>`
						: "";
				return `<div class="lib-sd-item ${idx === activeIdx ? "is-sel" : ""}" data-hit-idx="${idx}">
					<div class="lib-sd-meta">Part ${esc(hit.book.roman)} · Ch. ${esc(hit.chapter.n)} · ${esc(badge)}</div>
					<a class="lib-sd-title" href="${esc(href)}">${titleHtml}</a>
					<div class="lib-sd-sum">${bodyHtml}</div>
					${secHtml}
				</div>`;
			};

			const paintOutput = (out, queryRaw, engine, scanning) => {
				if (!sdResults) return;
				const scopeVal = sdScope ? sdScope.value : "all";
				const total = (out.dedicated?.length || 0) + (out.covered?.length || 0);
				flatHits = [...(out.dedicated || []), ...(out.covered || [])];
				if (activeIdx >= flatHits.length) activeIdx = Math.max(0, flatHits.length - 1);

				if (!queryRaw.trim() && scopeVal === "all") {
					sdResults.innerHTML = `<div class="lib-sd-empty">Type any keyword, chapter number (e.g. 6.22), or topic across all ${catalog.stats?.totalChapters || 400} chapters.<br>Supports typo tolerance, AI/ML synonyms, and full-text chapter passages.</div>`;
					return;
				}
				if (total === 0 && !scanning) {
					sdResults.innerHTML = `<div class="lib-sd-empty" role="status">
						<strong>Not found in the ${catalog.stats?.totalChapters || 400} chapters</strong>
						<div>No chapter titles, section headings, synonyms, or full-text passages matched &ldquo;${esc(queryRaw.trim())}&rdquo;${scopeVal !== "all" ? " inside this volume." : "."}</div>
						${scopeVal !== "all" ? `<div style="margin-top:8px"><a href="#" id="lib-sd-reset-scope" class="lib-sd-sec">Search all ${catalog.stats?.totalChapters || 400} chapters</a></div>` : ""}
					</div>`;
					const rst = document.getElementById("lib-sd-reset-scope");
					if (rst && sdScope) {
						rst.addEventListener("click", (ev) => {
							ev.preventDefault();
							sdScope.value = "all";
							void renderHits();
						});
					}
					return;
				}

				const metaLine = `<div class="lib-sd-bar"><span>${total} match${total === 1 ? "" : "es"}${scanning ? " · scanning full text…" : out.pagefindActive ? " · Catalog + Full-Text" : ""}</span>${out.matchNote ? `<span class="lib-sd-note">${esc(out.matchNote)}</span>` : ""}</div>`;

				const dedHtml = out.dedicated?.length
					? `<div class="lib-sd-group"><div class="lib-sd-group-hd">Dedicated Chapters <span>${out.dedicated.length}</span></div>${out.dedicated
							.map((h, i) => renderCardHtml(h, i, queryRaw, engine, true))
							.join("")}</div>`
					: "";
				const covOffset = out.dedicated?.length || 0;
				const covHtml = out.covered?.length
					? `<div class="lib-sd-group"><div class="lib-sd-group-hd">Covered Inside Chapters <span>${out.covered.length}</span></div>${out.covered
							.map((h, i) => renderCardHtml(h, covOffset + i, queryRaw, engine, false))
							.join("")}</div>`
					: "";

				sdResults.innerHTML = metaLine + dedHtml + covHtml;
			};

			const renderHits = async () => {
				const qRaw = sdInput ? sdInput.value : "";
				const scopeVal = sdScope ? sdScope.value : "all";
				if (sdClear) sdClear.hidden = !qRaw.trim();
				const seq = ++searchSeq;
				const engine = await getEngine();
				if (seq !== searchSeq) return;

				if (!engine) {
					// Tiny ultra-defensive fallback if search engine module unreachable
					if (sdResults) sdResults.innerHTML = `<div class="lib-sd-empty">Type a keyword to search chapters.</div>`;
					return;
				}

				if (!qRaw.trim() && scopeVal === "all") {
					paintOutput({ dedicated: [], covered: [], pagefindActive: false }, qRaw, engine, false);
					return;
				}

				const instant = engine.rankLibrarySearch(catalog, qRaw, { bookFilter: scopeVal, limit: 36 });
				const instDed = instant.filter((h) => h.kind === "dedicated").slice(0, 14);
				const instCov = instant.filter((h) => h.kind === "covered").slice(0, 20);
				activeIdx = 0;
				paintOutput(
					{
						dedicated: instDed,
						covered: instCov,
						matchNote: instant.find((h) => h.matchNote)?.matchNote || null,
						pagefindActive: false,
					},
					qRaw,
					engine,
					Boolean(qRaw.trim()),
				);

				if (!qRaw.trim()) return;
				window.clearTimeout(pfTimer);
				pfTimer = window.setTimeout(async () => {
					const pf = await getPagefind();
					if (seq !== searchSeq) return;
					const out = await engine.executeHybridSearch(catalog, qRaw, {
						bookFilter: scopeVal,
						pagefind: pf,
						dedicatedLimit: 14,
						coveredLimit: 20,
					});
					if (seq !== searchSeq) return;
					paintOutput(out, qRaw, engine, false);
				}, 90);
			};

			openSearchModal = (prefill) => {
				searchDlg.hidden = false;
				if (typeof prefill === "string" && sdInput) sdInput.value = prefill;
				void getEngine();
				void renderHits();
				sdInput?.focus();
				sdInput?.select();
			};
			const closeSearch = () => {
				searchDlg.hidden = true;
			};

			searchOpenBtn.addEventListener("click", () => openSearchModal());
			sdClose?.addEventListener("click", closeSearch);
			searchDlg.addEventListener("click", (e) => {
				if (e.target === searchDlg) closeSearch();
			});
			sdInput?.addEventListener("input", () => void renderHits());
			sdScope?.addEventListener("change", () => void renderHits());
			sdClear?.addEventListener("click", (e) => {
				e.preventDefault();
				if (sdInput) {
					sdInput.value = "";
					sdInput.focus();
				}
				void renderHits();
			});
			searchDlg.querySelectorAll("[data-sd-chip]").forEach((a) => {
				a.addEventListener("click", (e) => {
					e.preventDefault();
					const term = a.getAttribute("data-sd-chip") || "";
					if (sdInput) sdInput.value = term;
					void renderHits();
					sdInput?.focus();
				});
			});

			sdInput?.addEventListener("keydown", (e) => {
				if (!flatHits.length) return;
				if (e.key === "ArrowDown") {
					e.preventDefault();
					activeIdx = (activeIdx + 1) % flatHits.length;
					searchDlg.querySelectorAll(".lib-sd-item").forEach((el, idx) => {
						el.classList.toggle("is-sel", idx === activeIdx);
					});
				} else if (e.key === "ArrowUp") {
					e.preventDefault();
					activeIdx = (activeIdx - 1 + flatHits.length) % flatHits.length;
					searchDlg.querySelectorAll(".lib-sd-item").forEach((el, idx) => {
						el.classList.toggle("is-sel", idx === activeIdx);
					});
				} else if (e.key === "Enter" && flatHits[activeIdx]) {
					e.preventDefault();
					const hit = flatHits[activeIdx];
					location.href = getHitUrl(hit, hit.matchingSections[0]?.id);
				}
			});

			const tocCloseBtn = document.getElementById("lib-toc-close");
			const syncPinnedMode = () => {
				tocDrawer.classList.toggle("is-pinned", window.innerWidth >= 1580);
			};
			syncPinnedMode();
			window.addEventListener("resize", syncPinnedMode, { passive: true });

			const setTocOpen = (open) => {
				tocDrawer.hidden = !open;
				tocOpenBtn.setAttribute("aria-expanded", open ? "true" : "false");
			};
			tocOpenBtn.addEventListener("click", () => setTocOpen(tocDrawer.hidden));
			tocCloseBtn?.addEventListener("click", () => setTocOpen(false));
			tocDrawer.querySelectorAll("[data-sec-jump]").forEach((a) => {
				a.addEventListener("click", () => {
					if (window.innerWidth < 1580) setTocOpen(false);
				});
			});

			const secLinks = new Map(
				[...tocDrawer.querySelectorAll("[data-sec-jump]")].map((a) => [a.getAttribute("data-sec-jump"), a]),
			);
			if ("IntersectionObserver" in window && secLinks.size) {
				const io = new IntersectionObserver(
					(entries) => {
						for (const en of entries) {
							if (en.isIntersecting) {
								secLinks.forEach((el, sid) => el.classList.toggle("is-current", sid === en.target.id));
							}
						}
					},
					{ rootMargin: "-42% 0px -52% 0px" },
				);
				document.querySelectorAll("section.chap").forEach((s) => io.observe(s));
			}

			document.addEventListener("keydown", (e) => {
				const inField = e.target && e.target.closest("input, textarea, select, [contenteditable]");
				if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
					e.preventDefault();
					if (searchDlg.hidden) openSearchModal();
					else closeSearch();
					return;
				}
				if (e.key === "/" && !inField && !e.ctrlKey && !e.metaKey && !e.altKey && searchDlg.hidden) {
					e.preventDefault();
					openSearchModal();
					return;
				}
				if (e.key === "Escape") {
					if (!searchDlg.hidden) {
						e.preventDefault();
						closeSearch();
					} else if (!tocDrawer.hidden) {
						e.preventDefault();
						setTocOpen(false);
					}
					return;
				}
				if (inField || e.ctrlKey || e.metaKey || e.altKey) return;
				const k = e.key.toLowerCase();
				if (k === "t") {
					setTocOpen(tocDrawer.hidden);
				} else if (k === "b" && current) {
					bmBtn.click();
				}
			});
		}
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}
})();
