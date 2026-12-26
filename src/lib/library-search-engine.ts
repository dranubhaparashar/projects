import type {
	LibraryCatalogPayload,
	SearchBookRecord,
	SearchChapterRecord,
} from "./lectures-library";

export type RankedSectionHit = {
	id: string;
	label: string;
};

export type RankedSearchResult = {
	chapter: SearchChapterRecord;
	book: SearchBookRecord;
	score: number;
	matchingSections: RankedSectionHit[];
};

export const SUGGESTED_SEARCH_QUERIES = [
	"Bayesian inference",
	"Random Forest",
	"Transformer",
	"Knowledge Graph",
	"TensorRT",
	"Probability",
];

export function escapeHtml(raw: string): string {
	return raw
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function highlightQueryMatches(text: string, query: string): string {
	const safe = escapeHtml(text);
	const tokens = Array.from(
		new Set(
			query
				.trim()
				.toLowerCase()
				.split(/\s+/)
				.filter((t) => t.length >= 2),
		),
	).sort((a, b) => b.length - a.length);
	if (!tokens.length) return safe;
	const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
	const re = new RegExp(`(${escaped.join("|")})`, "gi");
	return safe.replace(re, "<mark>$1</mark>");
}

export function rankLibrarySearch(
	catalog: LibraryCatalogPayload,
	query: string,
	options: {
		bookFilter?: string;
		liveOnly?: boolean;
		limit?: number;
	} = {},
): RankedSearchResult[] {
	const qRaw = query.trim();
	const qLower = qRaw.toLowerCase();
	const terms = qLower.split(/\s+/).filter(Boolean);
	const bookMap = new Map<string, SearchBookRecord>(
		catalog.books.map((b) => [b.id, b]),
	);

	const out: RankedSearchResult[] = [];

	for (const ch of catalog.chapters) {
		if (options.bookFilter && options.bookFilter !== "all" && ch.b !== options.bookFilter) {
			continue;
		}
		if (options.liveOnly && !ch.h) {
			continue;
		}
		const book = bookMap.get(ch.b);
		if (!book) continue;

		if (!qLower) {
			if (options.bookFilter && options.bookFilter !== "all") {
				out.push({
					chapter: ch,
					book,
					score: ch.h ? 10 : 1,
					matchingSections: [],
				});
			}
			continue;
		}

		const numL = ch.n.toLowerCase();
		const titleL = ch.t.toLowerCase();
		const sumL = ch.s.toLowerCase();
		const topicsL = ch.k.map((k) => k.toLowerCase());
		const bookL = `${book.name} ${book.short} part ${book.roman} vol ${book.part}`.toLowerCase();

		let score = 0;
		const matchingSections: RankedSectionHit[] = [];

		// Exact or prefix chapter number match
		if (numL === qLower) score += 1500;
		else if (numL.startsWith(qLower)) score += 650;

		// Full phrase match checks
		if (titleL.includes(qLower)) score += titleL === qLower ? 1200 : 850;
		if (topicsL.some((tp) => tp.includes(qLower))) score += 520;
		if (sumL.includes(qLower)) score += 260;
		if (bookL.includes(qLower)) score += 220;

		// Section index headings & anchors
		for (const [secId, secLabel] of ch.idx) {
			const lblL = secLabel.toLowerCase();
			if (lblL.includes(qLower)) {
				score += 420;
				matchingSections.push({ id: secId, label: secLabel });
			} else if (terms.length > 1 && terms.every((t) => lblL.includes(t))) {
				score += 240;
				matchingSections.push({ id: secId, label: secLabel });
			}
		}

		// Multi-term conjunction bonus across all indexed fields
		const bag = `${numL} ${titleL} ${topicsL.join(" ")} ${sumL} ${bookL} ${ch.idx.map((x) => x[1]).join(" ").toLowerCase()}`;
		let matchedTerms = 0;
		for (const t of terms) {
			if (bag.includes(t)) {
				matchedTerms++;
				if (titleL.includes(t)) score += 110;
				else if (topicsL.some((tp) => tp.includes(t))) score += 85;
				else if (bookL.includes(t)) score += 55;
				else score += 35;
			}
		}

		// Reject partial matches when user typed multi-word query unless most terms match
		if (terms.length > 1 && matchedTerms < terms.length && score < 400) {
			continue;
		}
		if (score <= 0) continue;

		// Slight preference for live interactive chapters when relevance ties
		if (ch.h) score += 40;

		out.push({
			chapter: ch,
			book,
			score,
			matchingSections: matchingSections.slice(0, 4),
		});
	}

	out.sort((a, b) => b.score - a.score || a.chapter.n.localeCompare(b.chapter.n, undefined, { numeric: true }));
	return out.slice(0, options.limit ?? 30);
}
