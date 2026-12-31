<script lang="ts">
import { onMount, tick } from "svelte";
import type { LibraryCatalogPayload, SearchBookRecord } from "@/lib/lectures-library";
import {
	highlightQueryMatches,
	type RankedSearchResult,
	rankLibrarySearch,
	SUGGESTED_SEARCH_QUERIES,
} from "@/lib/library-search-engine";

export let baseUrl = "/projects";
export let initialBookFilter = "all";
export let placeholder = "Search 400 chapters across 27 books, concepts, algorithms, sections...";
export let compact = false;

let isOpen = false;
let query = "";
let bookFilter = initialBookFilter;
let liveOnly = false;
let activeIndex = 0;
let catalog: LibraryCatalogPayload | null = null;
let loadError = "";
let loading = false;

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

export async function openSearch(prefill?: string): Promise<void> {
	isOpen = true;
	if (prefill !== undefined) query = prefill;
	activeIndex = 0;
	await ensureCatalog();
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

$: results = catalog
	? rankLibrarySearch(catalog, query, { bookFilter, liveOnly, limit: 28 })
	: [];

$: if (activeIndex >= results.length) {
	activeIndex = Math.max(0, results.length - 1);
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
		if (results.length > 0) {
			e.preventDefault();
			activeIndex = (activeIndex + 1) % results.length;
		}
	} else if (e.key === "ArrowUp") {
		if (results.length > 0) {
			e.preventDefault();
			activeIndex = (activeIndex - 1 + results.length) % results.length;
		}
	} else if (e.key === "Enter" && document.activeElement === inputEl && results[activeIndex]) {
		e.preventDefault();
		const hit = results[activeIndex];
		const anchor = hit.matchingSections[0]?.id;
		window.location.href = getResultHref(hit, anchor);
	}
}

onMount(() => {
	// Preload compact index silently when idle so Ctrl+K feels instant
	const timer = window.setTimeout(() => void ensureCatalog(), 400);
	const onOpenCustom = (ev: Event) => {
		const ce = ev as CustomEvent<{ query?: string; bookId?: string }>;
		if (ce.detail?.bookId) bookFilter = ce.detail.bookId;
		void openSearch(ce.detail?.query);
	};
	window.addEventListener("keydown", handleGlobalKeydown);
	window.addEventListener("library:open-search", onOpenCustom);
	return () => {
		window.clearTimeout(timer);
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
						aria-label="Search books, chapters, topics and sections"
						placeholder="Search concepts (e.g. Bayesian inference, Random Forest, TensorRT, 6.22)..."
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
					<p class="lib-empty">Loading 27-volume catalog index...</p>
				{:else if loadError}
					<p class="lib-empty">Could not load search index ({loadError}).</p>
				{:else if !query.trim() && bookFilter === "all"}
					<div class="lib-empty-guide">
						<p class="lib-empty-lead">
							Search across <strong>{catalog?.stats.totalBooks ?? 27} book volumes</strong>,{" "}
							<strong>{catalog?.stats.liveChapters ?? 217} published lectures</strong>, section anchors and{" "}
							<strong>{catalog?.stats.plannedChapters ?? 183} planned syllabus chapters</strong>.
						</p>
						<p class="lib-empty-sub">
							Shortcuts: <kbd>↑</kbd> <kbd>↓</kbd> navigate · <kbd>Enter</kbd> open chapter or matched section · <kbd>Esc</kbd> close.
						</p>
					</div>
				{:else if results.length === 0}
					<div class="lib-empty-guide">
						<p class="lib-empty-lead">No chapters matched &ldquo;{query}&rdquo;.</p>
						<p class="lib-empty-sub">
							Try broadening the book filter to <em>All 27 Volumes</em>, unchecking <em>Published chapters only</em>, or picking a topic chip above.
						</p>
					</div>
				{:else}
					<div class="lib-results-meta">
						Showing {results.length}{results.length === 28 ? "+" : ""} matching chapter{results.length === 1 ? "" : "s"}
					</div>
					<ul class="lib-results-list" role="listbox" aria-label="Search results">
						{#each results as hit, idx (`${hit.book.id}-${hit.chapter.n}`)}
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
									{@html highlightQueryMatches(hit.chapter.s, query)}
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
		width: min(760px, 100%);
		max-height: min(82vh, 720px);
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
		gap: 0.7rem;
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
	}
	.lib-empty-guide,
	.lib-empty {
		padding: 1.5rem 0.75rem;
		text-align: center;
		color: var(--text-secondary);
	}
	.lib-empty-lead {
		font-size: 0.96rem;
		color: var(--text-primary);
		margin-bottom: 0.4rem;
	}
	.lib-empty-sub {
		font-size: 0.84rem;
		color: var(--text-muted);
	}
	.lib-empty-sub kbd {
		font-family: var(--font-mono);
		font-size: 0.74rem;
		padding: 0.1rem 0.35rem;
		border-radius: 0.3rem;
		border: 1px solid var(--border-subtle);
		background: var(--bg-soft);
	}
	.lib-results-meta {
		font-size: 0.76rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--text-muted);
		margin-bottom: 0.55rem;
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
