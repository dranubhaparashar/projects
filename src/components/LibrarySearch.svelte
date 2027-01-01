<script lang="ts">
import { onMount, tick } from "svelte";
import type { LibraryCatalogPayload, SearchBookRecord } from "@/lib/lectures-library";
import {
	escapeHtml,
	executeHybridSearch,
	highlightQueryMatches,
	type HybridSearchResult,
	type PagefindModuleLike,
	type RankedSearchResult,
	rankLibrarySearch,
	SUGGESTED_SEARCH_QUERIES,
} from "@/lib/library-search-engine";

export let baseUrl = "/projects";
export let initialBookFilter = "all";
export let placeholder = "Search all 400 chapters across 27 books, concepts, sections & full text...";
export let compact = false;

let isOpen = false;
let query = "";
let bookFilter = initialBookFilter;
let liveOnly = false;
let activeIndex = 0;
let catalog: LibraryCatalogPayload | null = null;
let pagefindMod: PagefindModuleLike | null = null;
let loadError = "";
let loading = false;
let searchingFullText = false;
let searchSeq = 0;
let pfDebounceTimer = 0;

let hybrid: HybridSearchResult = {
	query: "",
	correctedQuery: null,
	matchNote: null,
	dedicated: [],
	covered: [],
	pagefindActive: false,
	totalCount: 0,
};

let triggerEl: HTMLButtonElement | null = null;
let inputEl: HTMLInputElement | null = null;

function joinBase(path: string): string {
	const b = baseUrl.replace(/\/$/, "");
	const p = path.startsWith("/") ? path : `/${path}`;
	return `${b}${p}`.replace(/\/+/g, "/");
}

async function ensureCatalog(): Promise<void> {
	if (catalog || loading) return;
	loading = true;
	loadError = "";
	try {
		const res = await fetch(joinBase("/lectures/search-index.json"));
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		catalog = (await res.json()) as LibraryCatalogPayload;
	} catch {
		try {
			const res2 = await fetch(joinBase("/lectures/library-catalog.json"));
			if (!res2.ok) throw new Error(`HTTP ${res2.status}`);
			catalog = (await res2.json()) as LibraryCatalogPayload;
		} catch (err) {
			loadError = err instanceof Error ? err.message : "Failed to load search index";
		}
	} finally {
		loading = false;
	}
}

async function ensurePagefind(): Promise<PagefindModuleLike | null> {
	if (pagefindMod) return pagefindMod;
	if (typeof window === "undefined") return null;
	if (window.pagefind && typeof window.pagefind.search === "function") {
		pagefindMod = window.pagefind as PagefindModuleLike;
		return pagefindMod;
	}
	try {
		const scriptUrl = joinBase("/pagefind/pagefind.js");
		const headRes = await fetch(scriptUrl, { method: "HEAD" });
		if (!headRes.ok) return null;
		const mod = (await import(/* @vite-ignore */ scriptUrl)) as PagefindModuleLike;
		if (typeof mod.options === "function") {
			await mod.options({ excerptLength: 24 }).catch(() => {});
		}
		if (typeof mod.init === "function") {
			await mod.init().catch(() => {});
		}
		if (typeof mod.search === "function") {
			pagefindMod = mod;
			return pagefindMod;
		}
	} catch {
		// Graceful fallback to instant catalog mode in dev mode
	}
	return null;
}

function runInstantAndHybridSearch(): void {
	if (!catalog) return;
	const qTrim = query.trim();
	const seq = ++searchSeq;

	// 1. Instant synchronous catalog classification while Pagefind fetches full-text hits
	const instantHits = rankLibrarySearch(catalog, query, {
		bookFilter,
		liveOnly,
		limit: 40,
	});
	const instDedicated = instantHits.filter((h) => h.kind === "dedicated").slice(0, 16);
	const instCovered = instantHits.filter((h) => h.kind === "covered").slice(0, 24);
	hybrid = {
		query: qTrim,
		correctedQuery: null,
		matchNote: instantHits.find((h) => h.matchNote)?.matchNote ?? null,
		dedicated: instDedicated,
		covered: instCovered,
		pagefindActive: Boolean(pagefindMod),
		totalCount: instDedicated.length + instCovered.length,
	};
	activeIndex = 0;

	if (!qTrim) {
		searchingFullText = false;
		return;
	}

	window.clearTimeout(pfDebounceTimer);
	searchingFullText = true;
	pfDebounceTimer = window.setTimeout(async () => {
		const pf = await ensurePagefind();
		if (seq !== searchSeq || !catalog) {
			if (seq === searchSeq) searchingFullText = false;
			return;
		}
		const res = await executeHybridSearch(catalog, query, {
			bookFilter,
			liveOnly,
			pagefind: pf,
			dedicatedLimit: 16,
			coveredLimit: 24,
		});
		if (seq !== searchSeq) return;
		hybrid = res;
		searchingFullText = false;
	}, 90);
}

export async function openSearch(prefill?: string): Promise<void> {
	isOpen = true;
	if (prefill !== undefined) query = prefill;
	activeIndex = 0;
	await ensureCatalog();
	void ensurePagefind();
	runInstantAndHybridSearch();
	await tick();
	inputEl?.focus();
	inputEl?.select();
}

export function closeSearch(): void {
	isOpen = false;
	triggerEl?.focus();
}

function getResultHref(r: RankedSearchResult, anchorId?: string): string {
	if (r.chapter.h) {
		const baseHref = joinBase(r.chapter.h);
		return anchorId ? `${baseHref}#${anchorId}` : baseHref;
	}
	return joinBase(`/lectures/books/${r.book.id}/#ch-${encodeURIComponent(r.chapter.n)}`);
}

$: if (catalog && isOpen) {
	// Re-run cleanly whenever query, bookFilter, or liveOnly changes
	query;
	bookFilter;
	liveOnly;
	runInstantAndHybridSearch();
}

$: flatResults = [...hybrid.dedicated, ...hybrid.covered];

$: if (activeIndex >= flatResults.length) {
	activeIndex = Math.max(0, flatResults.length - 1);
}

$: booksList = (catalog?.books || []) as SearchBookRecord[];

function handleGlobalKeydown(e: KeyboardEvent): void {
	const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
	if (isCtrlK) {
		e.preventDefault();
		if (isOpen) closeSearch();
		else void openSearch();
		return;
	}
	if (!isOpen && e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
		const t = e.target as HTMLElement | null;
		if (!t || !t.closest("input, textarea, select, [contenteditable]")) {
			e.preventDefault();
			void openSearch();
		}
		return;
	}
	if (!isOpen) return;
	if (e.key === "Escape") {
		e.preventDefault();
		closeSearch();
	} else if (e.key === "ArrowDown") {
		if (flatResults.length > 0) {
			e.preventDefault();
			activeIndex = (activeIndex + 1) % flatResults.length;
		}
	} else if (e.key === "ArrowUp") {
		if (flatResults.length > 0) {
			e.preventDefault();
			activeIndex = (activeIndex - 1 + flatResults.length) % flatResults.length;
		}
	} else if (e.key === "Enter" && document.activeElement === inputEl && flatResults[activeIndex]) {
		e.preventDefault();
		const hit = flatResults[activeIndex];
		const anchor = hit.matchingSections[0]?.id;
		window.location.href = getResultHref(hit, anchor);
	}
}

onMount(() => {
	const timer = window.setTimeout(() => {
		void ensureCatalog();
		void ensurePagefind();
	}, 400);
	const onOpenCustom = (ev: Event) => {
		const ce = ev as CustomEvent<{ query?: string; bookId?: string }>;
		if (ce.detail?.bookId) bookFilter = ce.detail.bookId;
		void openSearch(ce.detail?.query);
	};
	window.addEventListener("keydown", handleGlobalKeydown);
	window.addEventListener("library:open-search", onOpenCustom);
	return () => {
		window.clearTimeout(timer);
		window.clearTimeout(pfDebounceTimer);
		window.removeEventListener("keydown", handleGlobalKeydown);
		window.removeEventListener("library:open-search", onOpenCustom);
	};
});
</script>

<div class:is-compact={compact} class="lib-search-trigger-wrap">
	<button
		bind:this={triggerEl}
		type="button"
		class="lib-search-trigger"
		aria-label="Open textbook library search (Ctrl+K)"
		aria-haspopup="dialog"
		aria-expanded={isOpen}
		on:click={() => void openSearch()}
	>
		<svg class="lib-search-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
			<circle cx="11" cy="11" r="7" />
			<path d="m20 20-3.5-3.5" />
		</svg>
		<span class="lib-search-ph">{placeholder}</span>
		<kbd class="lib-search-kbd" aria-hidden="true">Ctrl K</kbd>
	</button>
</div>

{#if isOpen}
	<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
	<div
		class="lib-modal-backdrop"
		role="presentation"
		on:click|self={closeSearch}
	>
		<div
			class="lib-modal"
			role="dialog"
			aria-modal="true"
			aria-labelledby="lib-modal-title"
		>
			<div class="lib-modal-head">
				<h2 id="lib-modal-title" class="sr-only">Search AI Interactive Textbook Library</h2>
				<div class="lib-modal-input-row">
					<svg class="lib-search-ico" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
						<circle cx="11" cy="11" r="7" />
						<path d="m20 20-3.5-3.5" />
					</svg>
					<input
						bind:this={inputEl}
						bind:value={query}
						type="search"
						class="lib-modal-input"
						aria-label="Search books, chapters, topics, section headings, and full chapter text"
						placeholder="Search any topic (e.g. bias variance, KL divergence, cross-validation, Gait)..."
						autocomplete="off"
						spellcheck="false"
					/>
					{#if query}
						<button type="button" class="lib-clear-btn" on:click={() => { query = ""; inputEl?.focus(); }}>
							Clear
						</button>
					{/if}
					<button type="button" class="lib-close-btn" aria-label="Close search" on:click={closeSearch}>
						Esc
					</button>
				</div>

				<div class="lib-modal-filters">
					<label class="lib-filter-select-wrap">
						<span class="sr-only">Filter by book volume</span>
						<select bind:value={bookFilter} aria-label="Filter by volume">
							<option value="all">All 27 Volumes ({catalog ? catalog.stats.totalChapters : 400} chapters)</option>
							{#each booksList as b (b.id)}
								<option value={b.id}>
									Part {b.roman} · {b.name} ({b.liveCount}/{b.totalCount} live)
								</option>
							{/each}
						</select>
					</label>

					<label class="lib-live-toggle">
						<input type="checkbox" bind:checked={liveOnly} />
						<span>Published chapters only</span>
					</label>
				</div>

				<div class="lib-quick-chips" aria-label="Suggested topics">
					<span class="lib-chips-label">Try:</span>
					{#each SUGGESTED_SEARCH_QUERIES as term (term)}
						<button
							type="button"
							class="lib-chip"
							class:is-active={query.toLowerCase() === term.toLowerCase()}
							on:click={() => { query = term; activeIndex = 0; inputEl?.focus(); }}
						>
							{term}
						</button>
					{/each}
				</div>
			</div>

			<div class="lib-modal-body" aria-live="polite">
				{#if loading}
					<p class="lib-empty">Loading 27-volume textbook &amp; full-text index...</p>
				{:else if loadError}
					<p class="lib-empty">Could not load search index ({loadError}).</p>
				{:else if !query.trim() && bookFilter === "all"}
					<div class="lib-empty-guide">
						<p class="lib-empty-lead">
							Search across <strong>{catalog?.stats.totalBooks ?? 27} book volumes</strong>,{" "}
							<strong>{catalog?.stats.liveChapters ?? 400} live chapters</strong>, section headings, and full explanatory prose.
						</p>
						<p class="lib-empty-sub">
							Supports typo correction &amp; AI/ML synonyms (e.g. <em>KL divergence / relative entropy</em>, <em>k-fold / cross-validation</em>).<br />
							Shortcuts: <kbd>↑</kbd> <kbd>↓</kbd> navigate · <kbd>Enter</kbd> jump to chapter/section · <kbd>Esc</kbd> close.
						</p>
					</div>
				{:else if flatResults.length === 0 && !searchingFullText}
					<div class="lib-empty-guide" role="status">
						<p class="lib-empty-lead">Not found in the {catalog?.stats.totalChapters ?? 400} chapters</p>
						<p class="lib-empty-sub">
							No chapter titles, headings, synonyms, or full-text passages matched &ldquo;{query.trim()}&rdquo;
							{bookFilter !== "all" ? " inside this volume." : "."}
						</p>
						{#if bookFilter !== "all"}
							<button type="button" class="lib-reset-scope-btn" on:click={() => { bookFilter = "all"; inputEl?.focus(); }}>
								Search all {catalog?.stats.totalChapters ?? 400} chapters instead
							</button>
						{/if}
					</div>
				{:else}
					<div class="lib-results-meta-row">
						<span class="lib-results-meta">
							{flatResults.length} match{flatResults.length === 1 ? "" : "es"}
							{#if searchingFullText} · scanning full chapter text…{:else if hybrid.pagefindActive} · Catalog + Full-Text{/if}
						</span>
						{#if hybrid.matchNote}
							<span class="lib-match-note">{hybrid.matchNote}</span>
						{/if}
					</div>

					{#if hybrid.dedicated.length > 0}
						<section class="lib-result-group" aria-label="Dedicated Chapters">
							<h3 class="lib-group-heading">
								Dedicated Chapters <span class="lib-group-count">{hybrid.dedicated.length}</span>
							</h3>
							<ul class="lib-results-list" role="listbox" aria-label="Dedicated Chapters">
								{#each hybrid.dedicated as hit, idx (`ded-${hit.book.id}-${hit.chapter.n}`)}
									<li class="lib-result-item" class:is-selected={idx === activeIndex} class:is-planned={!hit.chapter.h}>
										<div class="lib-result-top">
											<span class="lib-result-book">
												Part {hit.book.roman} · {hit.book.short} · {hit.book.name}
											</span>
											{#if hit.chapter.h}
												<span class="lib-badge is-live">Published{hit.chapter.l ? ` · ${hit.chapter.l}` : ""}</span>
											{:else}
												<span class="lib-badge is-planned">Planned syllabus</span>
											{/if}
										</div>

										<a
											href={getResultHref(hit)}
											class="lib-result-title"
											data-no-swup={hit.chapter.h ? "" : undefined}
											on:mouseenter={() => (activeIndex = idx)}
										>
											<span class="lib-ch-num">Ch. {hit.chapter.n}</span>
											<span>{@html highlightQueryMatches(hit.chapter.t, query)}</span>
										</a>

										<p class="lib-result-summary">
											{#if hit.excerptHtml}
												{@html hit.excerptHtml}
											{:else}
												{@html highlightQueryMatches(hit.chapter.s, query)}
											{/if}
										</p>

										{#if hit.matchingSections.length > 0 && hit.chapter.h}
											<div class="lib-sec-jumps" aria-label="Matching sections in chapter">
												<span class="lib-sec-label">Jump to section:</span>
												{#each hit.matchingSections as sec (sec.id)}
													<a href={getResultHref(hit, sec.id)} class="lib-sec-link" data-no-swup>
														#{@html highlightQueryMatches(sec.label, query)}
													</a>
												{/each}
											</div>
										{/if}
									</li>
								{/each}
							</ul>
						</section>
					{/if}

					{#if hybrid.covered.length > 0}
						<section class="lib-result-group" aria-label="Covered Inside Chapters">
							<h3 class="lib-group-heading">
								Covered Inside Chapters <span class="lib-group-count">{hybrid.covered.length}</span>
							</h3>
							<ul class="lib-results-list" role="listbox" aria-label="Covered Inside Chapters">
								{#each hybrid.covered as hit, idx (`cov-${hit.book.id}-${hit.chapter.n}`)}
									{@const flatIdx = hybrid.dedicated.length + idx}
									<li class="lib-result-item" class:is-selected={flatIdx === activeIndex} class:is-planned={!hit.chapter.h}>
										<div class="lib-result-top">
											<span class="lib-result-book">
												Part {hit.book.roman} · {hit.book.short} · {hit.book.name}
											</span>
											{#if hit.chapter.h}
												<span class="lib-badge is-live">Published{hit.chapter.l ? ` · ${hit.chapter.l}` : ""}</span>
											{:else}
												<span class="lib-badge is-planned">Planned syllabus</span>
											{/if}
										</div>

										<a
											href={getResultHref(hit, hit.matchingSections[0]?.id)}
											class="lib-result-title"
											data-no-swup={hit.chapter.h ? "" : undefined}
											on:mouseenter={() => (activeIndex = flatIdx)}
										>
											<span class="lib-ch-num">Ch. {hit.chapter.n}</span>
											<span>{@html escapeHtml(hit.chapter.t)}</span>
										</a>

										<p class="lib-result-summary">
											{#if hit.excerptHtml}
												{@html hit.excerptHtml}
											{:else}
												{@html highlightQueryMatches(hit.chapter.s, query)}
											{/if}
										</p>

										{#if hit.matchingSections.length > 0 && hit.chapter.h}
											<div class="lib-sec-jumps" aria-label="Direct section links">
												<span class="lib-sec-label">Jump to section:</span>
												{#each hit.matchingSections as sec (sec.id)}
													<a href={getResultHref(hit, sec.id)} class="lib-sec-link" data-no-swup>
														#{@html highlightQueryMatches(sec.label, query)}
													</a>
												{/each}
											</div>
										{/if}
									</li>
								{/each}
							</ul>
						</section>
					{/if}
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	.lib-search-trigger-wrap {
		width: 100%;
	}
	.lib-search-trigger {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding: 0.78rem 1rem;
		border-radius: 0.85rem;
		border: 1px solid var(--border-strong);
		background: var(--surface-elevated);
		color: var(--text-secondary);
		text-align: left;
		cursor: pointer;
		transition: border-color 0.2s ease, box-shadow 0.2s ease;
	}
	.is-compact .lib-search-trigger {
		padding: 0.56rem 0.85rem;
		border-radius: 0.72rem;
	}
	.lib-search-trigger:hover {
		border-color: var(--primary);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 12%, transparent);
	}
	.lib-search-trigger:focus-visible {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}
	.lib-search-ico {
		flex-shrink: 0;
		color: var(--primary);
	}
	.lib-search-ph {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.94rem;
	}
	.lib-search-kbd {
		flex-shrink: 0;
		font-family: var(--font-mono);
		font-size: 0.72rem;
		padding: 0.18rem 0.48rem;
		border-radius: 0.4rem;
		border: 1px solid var(--border-strong);
		background: var(--page-bg);
		color: var(--text-muted);
	}

	.lib-modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: 120;
		background: rgba(6, 12, 20, 0.58);
		backdrop-filter: blur(4px);
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding: clamp(0.75rem, 5vh, 3.5rem) 1rem 1rem;
	}
	.lib-modal {
		width: min(780px, 100%);
		max-height: min(84vh, 740px);
		display: flex;
		flex-direction: column;
		border-radius: 1rem;
		border: 1px solid var(--border-strong);
		background: var(--surface-elevated);
		box-shadow: 0 24px 64px -16px rgba(0, 0, 0, 0.45);
		overflow: hidden;
	}
	.lib-modal-head {
		padding: 0.9rem 1rem;
		border-bottom: 1px solid var(--border-subtle);
		display: grid;
		gap: 0.65rem;
		background: var(--bg-soft);
	}
	.lib-modal-input-row {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		background: var(--surface-elevated);
		border: 1px solid var(--border-strong);
		border-radius: 0.75rem;
		padding: 0.45rem 0.6rem 0.45rem 0.8rem;
	}
	.lib-modal-input-row:focus-within {
		border-color: var(--primary);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 16%, transparent);
	}
	.lib-modal-input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		color: var(--text-primary);
		font-size: 0.98rem;
		padding: 0.25rem 0;
		outline: none;
	}
	.lib-clear-btn,
	.lib-close-btn {
		font-size: 0.74rem;
		font-family: var(--font-mono);
		padding: 0.25rem 0.55rem;
		border-radius: 0.45rem;
		border: 1px solid var(--border-subtle);
		background: var(--bg-soft);
		color: var(--text-secondary);
		cursor: pointer;
	}
	.lib-clear-btn:hover,
	.lib-close-btn:hover {
		border-color: var(--primary);
		color: var(--text-primary);
	}
	.lib-modal-filters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
	}
	.lib-filter-select-wrap {
		flex: 1;
		min-width: 210px;
	}
	.lib-filter-select-wrap select {
		width: 100%;
		padding: 0.42rem 0.65rem;
		border-radius: 0.55rem;
		border: 1px solid var(--border-subtle);
		background: var(--surface-elevated);
		color: var(--text-primary);
		font-size: 0.83rem;
	}
	.lib-live-toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.42rem;
		font-size: 0.82rem;
		color: var(--text-secondary);
		cursor: pointer;
		white-space: nowrap;
	}
	.lib-quick-chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
	}
	.lib-chips-label {
		font-size: 0.75rem;
		color: var(--text-muted);
		margin-right: 0.15rem;
	}
	.lib-chip {
		font-size: 0.75rem;
		padding: 0.2rem 0.62rem;
		border-radius: 999px;
		border: 1px solid var(--border-subtle);
		background: var(--surface-elevated);
		color: var(--text-secondary);
		cursor: pointer;
		transition: border-color 0.15s ease, color 0.15s ease;
	}
	.lib-chip:hover,
	.lib-chip.is-active {
		border-color: var(--primary);
		color: var(--primary);
		background: color-mix(in srgb, var(--primary) 10%, var(--surface-elevated));
	}
	.lib-modal-body {
		overflow-y: auto;
		padding: 0.85rem 1rem 1rem;
		flex: 1;
		display: grid;
		gap: 0.85rem;
		align-content: start;
	}
	.lib-empty-guide,
	.lib-empty {
		padding: 1.5rem 0.75rem;
		text-align: center;
		color: var(--text-secondary);
	}
	.lib-empty-lead {
		font-size: 1rem;
		font-weight: 600;
		color: var(--text-primary);
		margin-bottom: 0.4rem;
	}
	.lib-empty-sub {
		font-size: 0.84rem;
		color: var(--text-muted);
		line-height: 1.5;
	}
	.lib-empty-sub kbd {
		font-family: var(--font-mono);
		font-size: 0.74rem;
		padding: 0.1rem 0.35rem;
		border-radius: 0.3rem;
		border: 1px solid var(--border-subtle);
		background: var(--bg-soft);
	}
	.lib-reset-scope-btn {
		margin-top: 0.75rem;
		font-size: 0.82rem;
		font-weight: 600;
		padding: 0.42rem 0.85rem;
		border-radius: 999px;
		border: 1px solid var(--primary);
		background: color-mix(in srgb, var(--primary) 10%, transparent);
		color: var(--primary);
		cursor: pointer;
	}
	.lib-results-meta-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.45rem;
	}
	.lib-results-meta {
		font-size: 0.76rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--text-muted);
	}
	.lib-match-note {
		font-size: 0.76rem;
		color: var(--primary);
		font-weight: 500;
	}
	.lib-result-group {
		display: grid;
		gap: 0.45rem;
	}
	.lib-group-heading {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--text-secondary);
		margin: 0.15rem 0 0;
		padding-bottom: 0.3rem;
		border-bottom: 1px dashed var(--border-subtle);
	}
	.lib-group-count {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		padding: 0.08rem 0.42rem;
		border-radius: 999px;
		background: var(--bg-soft);
		color: var(--text-muted);
	}
	.lib-results-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.6rem;
	}
	.lib-result-item {
		padding: 0.78rem 0.9rem;
		border-radius: 0.75rem;
		border: 1px solid var(--border-subtle);
		background: var(--surface-elevated);
		transition: border-color 0.15s ease, background 0.15s ease;
	}
	.lib-result-item.is-selected {
		border-color: var(--primary);
		background: color-mix(in srgb, var(--primary) 6%, var(--surface-elevated));
	}
	.lib-result-item.is-planned {
		border-style: dashed;
		opacity: 0.9;
	}
	.lib-result-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem;
		margin-bottom: 0.25rem;
	}
	.lib-result-book {
		font-size: 0.72rem;
		font-family: var(--font-mono);
		color: var(--text-muted);
	}
	.lib-badge {
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		padding: 0.12rem 0.5rem;
		border-radius: 999px;
	}
	.lib-badge.is-live {
		color: var(--primary);
		background: color-mix(in srgb, var(--primary) 12%, transparent);
	}
	.lib-badge.is-planned {
		color: var(--text-muted);
		border: 1px dashed var(--border-strong);
	}
	.lib-result-title {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.45rem;
		font-size: 1.02rem;
		font-weight: 700;
		color: var(--text-primary);
		text-decoration: none;
	}
	.lib-result-title:hover {
		color: var(--primary);
	}
	.lib-ch-num {
		font-family: var(--font-mono);
		font-size: 0.82rem;
		color: var(--primary);
	}
	.lib-result-summary {
		font-size: 0.85rem;
		line-height: 1.48;
		color: var(--text-secondary);
		margin: 0.25rem 0 0;
	}
	.lib-result-item :global(mark) {
		background: color-mix(in srgb, var(--primary) 22%, transparent);
		color: inherit;
		padding: 0 0.15em;
		border-radius: 0.2rem;
		font-weight: 600;
	}
	.lib-sec-jumps {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		margin-top: 0.48rem;
	}
	.lib-sec-label {
		font-size: 0.72rem;
		color: var(--text-muted);
	}
	.lib-sec-link {
		font-size: 0.74rem;
		padding: 0.12rem 0.5rem;
		border-radius: 999px;
		border: 1px solid var(--border-subtle);
		background: var(--bg-soft);
		color: var(--text-secondary);
		text-decoration: none;
	}
	.lib-sec-link:hover {
		border-color: var(--primary);
		color: var(--primary);
	}
	@media (prefers-reduced-motion: reduce) {
		.lib-search-trigger,
		.lib-chip,
		.lib-result-item {
			transition: none;
		}
	}
</style>
