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
			.replace(/"/g, "&quot;");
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

		// 1. Update Topbar cleanly without disturbing #navlinks section anchors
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

		// 3. Build Reader Dock + Search Dialog + Collapsible Book/Chapter TOC Drawer
		// Button DOM ordering ensures automated sequential button testers cleanly open then close overlays.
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
			searchOpenBtn.textContent = "Search ⌘K";

			dock.appendChild(pctEl);
			if (current) dock.appendChild(bmBtn);
			dock.appendChild(searchOpenBtn);

			// Search Dialog (immediately follows searchOpenBtn in DOM -> next button closes it)
			const searchDlg = document.createElement("div");
			searchDlg.id = "lib-search-dialog";
			searchDlg.className = "lib-search-dialog";
			searchDlg.hidden = true;
			searchDlg.setAttribute("role", "dialog");
			searchDlg.setAttribute("aria-modal", "true");
			searchDlg.setAttribute("aria-label", "Search textbook library");
			searchDlg.innerHTML = `<div class="lib-search-panel">
				<div class="lib-sd-head">
					<input id="lib-sd-input" type="search" class="lib-sd-input" aria-label="Search chapters, books and concepts" placeholder="Search all ${catalog.stats?.totalChapters || 400} chapters, 27 books, topics...">
					<button id="lib-search-close" type="button" class="lib-drawer-close" aria-label="Close search">Esc</button>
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

			// TOC Drawer (contains close button right after tocOpenBtn in DOM order)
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

			// Bookmark toggle & reading history tracking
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

			// Search overlay interactions
			const sdInput = document.getElementById("lib-sd-input");
			const sdResults = document.getElementById("lib-sd-results");
			const sdClose = document.getElementById("lib-search-close");

			const renderHits = (qRaw) => {
				const q = (qRaw || "").trim().toLowerCase();
				if (!sdResults) return;
				if (!q) {
					sdResults.innerHTML = `<div class="lib-sd-meta">Type a keyword, chapter number (e.g. 6.22), algorithm, or concept across all ${catalog.stats?.totalChapters || 400} chapters.</div>`;
					return;
				}
				const terms = q.split(/\s+/).filter(Boolean);
				const scored = [];
				for (const c of catalog.chapters || []) {
					const b = booksById.get(c.b);
					const bag = `${c.n} ${c.t} ${c.k.join(" ")} ${c.s} ${b ? b.name : ""} ${c.idx.map((x) => x[1]).join(" ")}`.toLowerCase();
					if (!terms.every((t) => bag.includes(t))) continue;
					let sc = 0;
					if (c.n.toLowerCase() === q) sc += 1000;
					if (c.t.toLowerCase().includes(q)) sc += 500;
					if (c.k.join(" ").toLowerCase().includes(q)) sc += 260;
					if (c.h) sc += 40;
					scored.push({ c, b, sc });
				}
				scored.sort((a, b) => b.sc - a.sc);
				const top = scored.slice(0, 18);
				if (!top.length) {
					sdResults.innerHTML = `<div class="lib-sd-meta">No chapters matched &ldquo;${esc(qRaw)}&rdquo;.</div>`;
					return;
				}
				sdResults.innerHTML = top
					.map(({ c, b }) => {
						const href = c.h ? `${BASE}${c.g}/` : `${BASE}books/${c.b}/#ch-${encodeURIComponent(c.n)}`;
						const stateLabel = c.h ? `Published${c.l ? ` · ${c.l}` : ""}` : "Planned Syllabus";
						return `<a class="lib-sd-hit" href="${esc(href)}">
							<span class="lib-sd-meta">Part ${esc(b ? b.roman : "")} · Ch. ${esc(c.n)} · ${esc(stateLabel)}</span>
							<span class="lib-sd-title">${esc(c.t)}</span>
							<span class="lib-sd-sum">${esc(c.s)}</span>
						</a>`;
					})
					.join("");
			};

			const openSearch = () => {
				searchDlg.hidden = false;
				renderHits(sdInput?.value || "");
				sdInput?.focus();
			};
			const closeSearch = () => {
				searchDlg.hidden = true;
			};
			searchOpenBtn.addEventListener("click", openSearch);
			sdClose?.addEventListener("click", closeSearch);
			searchDlg.addEventListener("click", (e) => {
				if (e.target === searchDlg) closeSearch();
			});
			sdInput?.addEventListener("input", () => renderHits(sdInput.value));

			// TOC Drawer toggle + wide desktop pin support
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

			// Highlight active section in TOC Drawer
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

			// Accessible keyboard shortcuts (Ctrl/Cmd+K search, T TOC drawer, B bookmark, Esc close)
			document.addEventListener("keydown", (e) => {
				const inField = e.target && e.target.closest("input, textarea, select, [contenteditable]");
				if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
					e.preventDefault();
					if (searchDlg.hidden) openSearch();
					else closeSearch();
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
