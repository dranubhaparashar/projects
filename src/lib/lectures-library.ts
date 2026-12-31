import { type Lecture, type Track, tracks } from "../pages/lectures/_book";
import type { BookIconKey } from "./book-icons";

export type ShelfGroup =
	| "foundations"
	| "ml-dl"
	| "reasoning-agents"
	| "language-perception"
	| "systems-society";

export type ShelfGroupInfo = {
	id: ShelfGroup;
	label: string;
	shortLabel: string;
	description: string;
};

export const SHELF_GROUPS: ShelfGroupInfo[] = [
	{
		id: "foundations",
		label: "Foundations, Maths & Inference",
		shortLabel: "Foundations & Maths",
		description:
			"Linear algebra, calculus, probability, graphical inference, causal identification, optimisation and unconventional computation.",
	},
	{
		id: "ml-dl",
		label: "Core ML, Representation & Graphs",
		shortLabel: "Core ML & DL",
		description:
			"Classical supervision, ensembles, neural networks, time-series forecasting, graph ML and data-centric lifelong adaptation.",
	},
	{
		id: "reasoning-agents",
		label: "Reasoning, Search, RL & Agents",
		shortLabel: "Reasoning & Agents",
		description:
			"Heuristic search, logic, planning, reinforcement learning, embodied control, LLM agents and multi-agent coordination.",
	},
	{
		id: "language-perception",
		label: "Language, Speech & Vision",
		shortLabel: "Language, Speech & Vision",
		description:
			"Transformers, acoustic speech, syntax/semantics, computer vision, 3D geometry and multimodal generative models.",
	},
	{
		id: "systems-society",
		label: "Engineering, Robotics, Science & Ethics",
		shortLabel: "Systems, Science & Society",
		description:
			"AI engineering stacks, edge/TinyML, MLOps/LLMOps, robotics, security, scientific AI and socio-technical philosophy.",
	},
];

export type BookVisualMeta = {
	group: ShelfGroup;
	icon: BookIconKey;
	accent: string;
	accentDark: string;
	subtitle: string;
};

export const BOOK_VISUAL_META: Record<string, BookVisualMeta> = {
	foundations: {
		group: "foundations",
		icon: "matrix",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Algebra, calculus, probability & Bayes",
	},
	"machine-learning": {
		group: "ml-dl",
		icon: "scatter",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Linear models, trees, ensembles & SVMs",
	},
	"deep-learning": {
		group: "ml-dl",
		icon: "layers",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Backprop, CNNs, VAEs, diffusion & GNNs",
	},
	"reinforcement-learning": {
		group: "reasoning-agents",
		icon: "orbit",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "MDPs, Bellman optimality, PPO & RLHF",
	},
	"large-language-models": {
		group: "language-perception",
		icon: "tokens",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Attention, scaling, alignment & RAG",
	},
	"ai-agents": {
		group: "reasoning-agents",
		icon: "nodes",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Tool use, memory, evaluation & multi-agent",
	},
	"probabilistic-models": {
		group: "foundations",
		icon: "dice",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Bayes nets, MCMC, VI & energy models",
	},
	"classical-ai": {
		group: "reasoning-agents",
		icon: "tree",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Search, CSPs, FOL, resolution & planning",
	},
	speech: {
		group: "language-perception",
		icon: "wave",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Phonetics, MFCCs, CTC, audio tokens & TTS",
	},
	"linguistic-structure": {
		group: "language-perception",
		icon: "syntax",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "CRFs, parsing, semantics & dialogue",
	},
	robotics: {
		group: "systems-society",
		icon: "arm",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Sensors, SLAM, motion planning & HRI",
	},
	"ai-engineering": {
		group: "systems-society",
		icon: "server",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Architecture, routing, evals & flywheels",
	},
	"ai-society": {
		group: "systems-society",
		icon: "balance",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Bias, safety, governance & philosophy",
	},
	"advanced-computer-vision": {
		group: "language-perception",
		icon: "patch",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "ViT, DETR, SAM, NeRFs & 3D perception",
	},
	"multimodal-generative-ai": {
		group: "language-perception",
		icon: "prism",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "CLIP, VLMs, flow matching & world models",
	},
	"time-series-signal-ai": {
		group: "ml-dl",
		icon: "signal",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Wavelets, state-space models & telemetry",
	},
	"graph-ml-knowledge-graphs": {
		group: "ml-dl",
		icon: "graph",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Message passing, KG embeddings & GraphRAG",
	},
	"advanced-ai-mathematics": {
		group: "foundations",
		icon: "contour",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Convex duality, optimal transport & PAC bounds",
	},
	"causal-statistical-intelligence": {
		group: "foundations",
		icon: "causal",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Do-calculus, CATE, conformal & sequential tests",
	},
	"advanced-rl-embodied-ai": {
		group: "reasoning-agents",
		icon: "embodied",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Offline RL, MuZero, sim-to-real & VLA",
	},
	"edge-ai-tinyml-iot": {
		group: "systems-society",
		icon: "chip",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Quantisation, TensorRT, MCUs & federated edge",
	},
	"mlops-llmops-production": {
		group: "systems-society",
		icon: "pipeline",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Distributed kernels, vLLM, shadow deploy & drift",
	},
	"llm-reasoning-agentic-systems": {
		group: "reasoning-agents",
		icon: "branch",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Tree search, verifiers, MCP & memory",
	},
	"ai-security-privacy-trust": {
		group: "systems-society",
		icon: "shield",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Adversarial attacks, differential privacy & red-teaming",
	},
	"ai-for-science-engineering": {
		group: "systems-society",
		icon: "helix",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "PINNs, protein folding, DFT & materials",
	},
	"alternative-ai-paradigms": {
		group: "foundations",
		icon: "quantum",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Neuro-symbolic, spiking nets, Kanerva & quantum",
	},
	"data-centric-adaptive-ai": {
		group: "ml-dl",
		icon: "flywheel",
		accent: "#496779",
		accentDark: "#B2C8D8",
		subtitle: "Synthetic data, continual learning & AutoML",
	},
};

const ROMAN_LOOKUP = [
	"0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX",
	"X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX",
	"XX", "XXI", "XXII", "XXIII", "XXIV", "XXV", "XXVI", "XXVII", "XXVIII", "XXIX", "XXX",
];

export function toRomanPart(part: number): string {
	if (part >= 0 && part < ROMAN_LOOKUP.length) return ROMAN_LOOKUP[part];
	return String(part);
}

export function resolveChapterSlug(lecture: Lecture): string {
	if (lecture.slug && lecture.slug.trim()) return lecture.slug.trim();
	if (lecture.href) {
		const m = lecture.href.match(/\/lectures\/([^/]+)\/?/);
		if (m) return m[1];
	}
	return lecture.num.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function parseStudyMinutes(length?: string): { min: number; max: number; mid: number } {
	if (!length) return { min: 0, max: 0, mid: 0 };
	const hours = length.match(/(\d+(?:\.\d+)?)\s*h/i);
	const range = length.match(/(\d+)\s*[–-]\s*(\d+)\s*min/i);
	if (range) {
		const min = Number(range[1]);
		const max = Number(range[2]);
		return { min, max, mid: Math.round((min + max) / 2) };
	}
	const single = length.match(/(\d+)\s*min/i);
	if (hours && single) {
		const total = Math.round(Number(hours[1]) * 60 + Number(single[1]));
		return { min: total, max: total, mid: total };
	}
	if (hours) {
		const total = Math.round(Number(hours[1]) * 60);
		return { min: total, max: total, mid: total };
	}
	if (single) {
		const val = Number(single[1]);
		return { min: val, max: val, mid: val };
	}
	return { min: 0, max: 0, mid: 0 };
}

export function formatMinutesToHours(minutes: number): string {
	if (minutes <= 0) return "Forthcoming";
	const hrs = Math.round((minutes / 60) * 10) / 10;
	if (hrs < 1) return `${minutes} min`;
	return `${hrs % 1 === 0 ? hrs.toFixed(0) : hrs.toFixed(1)} hrs`;
}

export type ChapterRef = {
	num: string;
	title: string;
	slug: string;
	href: string;
	bookId: string;
	bookName: string;
	bookShort: string;
	bookRoman: string;
};

export type ChapterEntry = Lecture & {
	slug: string;
	isLive: boolean;
	minutesMid: number;
	bookId: string;
	bookPart: number;
	bookRoman: string;
	bookShort: string;
	bookName: string;
	bookHref: string;
	group: ShelfGroup;
	orderInBook: number;
	globalOrder: number;
	prevLive: ChapterRef | null;
	nextLive: ChapterRef | null;
};

export type BookStatus = "complete" | "partial" | "planned";

export type BookModel = {
	part: number;
	roman: string;
	volumeLabel: string;
	id: string;
	name: string;
	short: string;
	blurb: string;
	bookHref: string;
	visual: BookVisualMeta;
	status: BookStatus;
	totalCount: number;
	liveCount: number;
	plannedCount: number;
	completionPct: number;
	totalMinutes: number;
	studyEstimate: string;
	chapters: ChapterEntry[];
	firstLiveChapter: ChapterRef | null;
	prevBook: { id: string; roman: string; name: string; short: string } | null;
	nextBook: { id: string; roman: string; name: string; short: string } | null;
};

const FALLBACK_VISUAL: BookVisualMeta = {
	group: "systems-society",
	icon: "nodes",
	accent: "#496779",
	accentDark: "#B2C8D8",
	subtitle: "Core algorithms, derivations & labs",
};

function toChapterRef(ch: Lecture, track: Track, roman: string): ChapterRef {
	return {
		num: ch.num,
		title: ch.title,
		slug: resolveChapterSlug(ch),
		href: ch.href || "",
		bookId: track.id,
		bookName: track.name,
		bookShort: track.short,
		bookRoman: roman,
	};
}

let cachedBooks: BookModel[] | null = null;

export function getBookModels(): BookModel[] {
	if (cachedBooks) return cachedBooks;

	// Collect flat live reading sequence so prev/next flows cleanly across books
	const liveSequence: { slug: string; ref: ChapterRef }[] = [];
	for (const t of tracks) {
		const roman = toRomanPart(t.part);
		for (const l of t.lectures) {
			if (l.href) {
				liveSequence.push({
					slug: resolveChapterSlug(l),
					ref: toChapterRef(l, t, roman),
				});
			}
		}
	}
	const livePosBySlug = new Map<string, number>();
	liveSequence.forEach((item, idx) => livePosBySlug.set(item.slug, idx));

	let globalOrder = 0;
	const books: BookModel[] = tracks.map((t, ti) => {
		const roman = toRomanPart(t.part);
		const visual = BOOK_VISUAL_META[t.id] || FALLBACK_VISUAL;
		const bookHref = `/lectures/books/${t.id}/`;
		let totalMinutes = 0;
		let liveCount = 0;

		const chapters: ChapterEntry[] = t.lectures.map((l, ci) => {
			const slug = resolveChapterSlug(l);
			const isLive = Boolean(l.href);
			if (isLive) liveCount++;
			const mins = parseStudyMinutes(l.length);
			totalMinutes += mins.mid;
			const liveIdx = isLive ? livePosBySlug.get(slug) : undefined;
			const prevLive =
				liveIdx !== undefined && liveIdx > 0 ? liveSequence[liveIdx - 1].ref : null;
			const nextLive =
				liveIdx !== undefined && liveIdx + 1 < liveSequence.length
					? liveSequence[liveIdx + 1].ref
					: null;

			globalOrder++;
			return {
				...l,
				slug,
				isLive,
				minutesMid: mins.mid,
				bookId: t.id,
				bookPart: t.part,
				bookRoman: roman,
				bookShort: t.short,
				bookName: t.name,
				bookHref,
				group: visual.group,
				orderInBook: ci + 1,
				globalOrder,
				prevLive,
				nextLive,
			};
		});

		const totalCount = chapters.length;
		const plannedCount = totalCount - liveCount;
		const status: BookStatus =
			liveCount === totalCount && totalCount > 0
				? "complete"
				: liveCount > 0
					? "partial"
					: "planned";
		const completionPct =
			totalCount > 0 ? Math.round((liveCount / totalCount) * 100) : 0;

		const firstLive = chapters.find((c) => c.isLive);
		const firstLiveChapter = firstLive
			? toChapterRef(firstLive, t, roman)
			: null;

		const prevT = ti > 0 ? tracks[ti - 1] : null;
		const nextT = ti + 1 < tracks.length ? tracks[ti + 1] : null;

		return {
			part: t.part,
			roman,
			volumeLabel: `Vol. ${String(t.part).padStart(2, "0")}`,
			id: t.id,
			name: t.name,
			short: t.short,
			blurb: t.blurb,
			bookHref,
			visual,
			status,
			totalCount,
			liveCount,
			plannedCount,
			completionPct,
			totalMinutes,
			studyEstimate: formatMinutesToHours(totalMinutes),
			chapters,
			firstLiveChapter,
			prevBook: prevT
				? {
						id: prevT.id,
						roman: toRomanPart(prevT.part),
						name: prevT.name,
						short: prevT.short,
					}
				: null,
			nextBook: nextT
				? {
						id: nextT.id,
						roman: toRomanPart(nextT.part),
						name: nextT.name,
						short: nextT.short,
					}
				: null,
		};
	});

	cachedBooks = books;
	return books;
}

export function getBookById(id: string): BookModel | undefined {
	return getBookModels().find((b) => b.id === id);
}

export type LibraryStats = {
	totalBooks: number;
	liveBooks: number;
	plannedBooks: number;
	totalChapters: number;
	liveChapters: number;
	plannedChapters: number;
	completionPct: number;
	totalStudyHours: number;
};

export function getLibraryStats(): LibraryStats {
	const books = getBookModels();
	const totalBooks = books.length;
	const liveBooks = books.filter((b) => b.liveCount > 0).length;
	const plannedBooks = totalBooks - liveBooks;
	const totalChapters = books.reduce((s, b) => s + b.totalCount, 0);
	const liveChapters = books.reduce((s, b) => s + b.liveCount, 0);
	const plannedChapters = totalChapters - liveChapters;
	const totalMins = books.reduce((s, b) => s + b.totalMinutes, 0);
	return {
		totalBooks,
		liveBooks,
		plannedBooks,
		totalChapters,
		liveChapters,
		plannedChapters,
		completionPct:
			totalChapters > 0 ? Math.round((liveChapters / totalChapters) * 100) : 0,
		totalStudyHours: Math.round(totalMins / 60),
	};
}

export type SearchBookRecord = {
	id: string;
	part: number;
	roman: string;
	short: string;
	name: string;
	group: ShelfGroup;
	accent: string;
	accentDark: string;
	liveCount: number;
	totalCount: number;
};

export type SearchChapterRecord = {
	n: string; // chapter num
	t: string; // title
	s: string; // summary
	k: string[]; // topics
	h: string | null; // "/lectures/slug/" or null if planned
	g: string; // slug
	l: string | null; // length
	b: string; // book id
	idx: [string, string][]; // section headings & anchors
	prev: string | null; // previous live slug
	next: string | null; // next live slug
};

export type LibraryCatalogPayload = {
	version: number;
	stats: LibraryStats;
	groups: ShelfGroupInfo[];
	books: SearchBookRecord[];
	chapters: SearchChapterRecord[];
};

export function buildLibraryCatalogPayload(): LibraryCatalogPayload {
	const books = getBookModels();
	return {
		version: 1,
		stats: getLibraryStats(),
		groups: SHELF_GROUPS,
		books: books.map((b) => ({
			id: b.id,
			part: b.part,
			roman: b.roman,
			short: b.short,
			name: b.name,
			group: b.visual.group,
			accent: b.visual.accent,
			accentDark: b.visual.accentDark,
			liveCount: b.liveCount,
			totalCount: b.totalCount,
		})),
		chapters: books.flatMap((b) =>
			b.chapters.map((c) => ({
				n: c.num,
				t: c.title,
				s: c.summary,
				k: c.topics,
				h: c.isLive && c.href ? c.href : null,
				g: c.slug,
				l: c.length || null,
				b: b.id,
				idx: c.index || [],
				prev: c.prevLive ? c.prevLive.slug : null,
				next: c.nextLive ? c.nextLive.slug : null,
			})),
		),
	};
}
