// Auto-generated from src/lib/library-search-engine.ts by scripts/sync-library-catalog.mjs
export const SUGGESTED_SEARCH_QUERIES = [
    "bias variance",
    "KL divergence",
    "overfitting",
    "cross-validation",
    "Gait",
    "Transformer",
    "Conformal Prediction",
    "Bayesian inference",
];
// Bidirectional AI/ML terminology and abbreviation aliases
const SYNONYM_GROUPS = [
    ["kl divergence", "kullback leibler", "relative entropy"],
    ["mutual information", "information gain", "entropy mutual information"],
    ["bias variance", "bias variance tradeoff", "bias variance decomposition"],
    ["overfitting", "overfit", "regularisation", "regularization", "weight decay", "dropout"],
    ["cross validation", "k fold", "kfold", "loocv", "leave one out"],
    ["roc auc", "auc", "area under curve", "precision recall"],
    ["pca", "principal component analysis", "svd", "singular value decomposition"],
    ["gmm", "gaussian mixture", "expectation maximisation", "expectation maximization", "em algorithm"],
    ["mcmc", "markov chain monte carlo", "metropolis hastings", "gibbs sampling", "hmc"],
    ["variational inference", "elbo", "evidence lower bound"],
    ["cnn", "convolutional neural network", "convnet", "resnet"],
    ["rnn", "recurrent neural network", "lstm", "gru"],
    ["transformer", "self attention", "multi head attention", "attention"],
    ["llm", "large language model", "rlhf", "dpo", "direct preference optimization"],
    ["rag", "retrieval augmented generation", "graphrag"],
    ["mdp", "markov decision process", "bellman", "q learning", "ppo", "sac"],
    ["gan", "generative adversarial network", "vae", "variational autoencoder", "diffusion", "flow matching"],
    ["svm", "support vector machine", "kernel trick", "rkhs"],
    ["logistic regression", "sigmoid", "cross entropy", "log loss"],
    ["naive bayes", "conjugate prior", "map estimation", "maximum likelihood", "laplace approximation"],
    ["causal inference", "structural causal model", "counterfactual", "propensity score", "instrumental variable"],
    ["gnn", "graph neural network", "gcn", "graph convolutional", "gat", "knowledge graph"],
    ["automl", "hyperparameter optimisation", "hyperparameter optimization", "hyperband", "nas", "neural architecture search", "darts"],
    ["calibration", "expected calibration error", "temperature scaling", "conformal prediction"],
    ["quantisation", "quantization", "pruning", "tinyml", "onnx", "tensorrt"],
    ["continual learning", "lifelong learning", "catastrophic forgetting", "ewc"],
    ["meta learning", "few shot", "maml", "in context learning"],
    ["domain generalisation", "domain generalization", "distribution shift", "test time adaptation", "out of distribution"],
    ["gait", "gait recognition", "biometric recognition"],
    ["active learning", "weak supervision", "snorkel", "confident learning"],
    ["long tail", "class imbalance", "imbalanced learning", "smote", "focal loss"],
    ["semi supervised", "positive unlabelled", "positive unlabeled", "pu learning"],
];
const UK_US_PAIRS = [
    [/isation\b/g, "ization"],
    [/ising\b/g, "izing"],
    [/ised\b/g, "ized"],
    [/ises\b/g, "izes"],
    [/modelling\b/g, "modeling"],
    [/unlabelled\b/g, "unlabeled"],
    [/labelled\b/g, "labeled"],
    [/neighbour/g, "neighbor"],
    [/behaviour/g, "behavior"],
    [/colour/g, "color"],
];
export function escapeHtml(raw) {
    return raw
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
export function normalizeText(raw) {
    let s = raw
        .toLowerCase()
        .replace(/[\u2010-\u2015\-/_]+/g, " ")
        .replace(/[^\p{L}\p{N}\s.]+/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
    for (const [re, rep] of UK_US_PAIRS) {
        s = s.replace(re, rep);
    }
    return s;
}
export function getSpellingVariants(raw) {
    const base = raw.trim().toLowerCase();
    if (!base)
        return [];
    const out = new Set([base]);
    const norm = normalizeText(raw);
    if (norm)
        out.add(norm);
    const ukToUs = base
        .replace(/isation\b/g, "ization")
        .replace(/ising\b/g, "izing")
        .replace(/modelling\b/g, "modeling")
        .replace(/unlabelled\b/g, "unlabeled")
        .replace(/labelled\b/g, "labeled");
    const usToUk = base
        .replace(/ization\b/g, "isation")
        .replace(/izing\b/g, "ising")
        .replace(/modeling\b/g, "modelling")
        .replace(/unlabeled\b/g, "unlabelled")
        .replace(/labeled\b/g, "labelled");
    out.add(ukToUs);
    out.add(usToUk);
    return Array.from(out);
}
export function highlightQueryMatches(text, query) {
    const safe = escapeHtml(text);
    const rawTokens = query
        .trim()
        .toLowerCase()
        .split(/[\s\u2010-\u2015\-/_]+/)
        .filter((t) => t.length >= 2);
    const expanded = new Set(rawTokens);
    for (const t of rawTokens) {
        for (const v of getSpellingVariants(t)) {
            if (v.length >= 2)
                expanded.add(v);
        }
    }
    const tokens = Array.from(expanded).sort((a, b) => b.length - a.length);
    if (!tokens.length)
        return safe;
    const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const re = new RegExp(`(${escaped.join("|")})`, "gi");
    return safe.replace(re, "<mark>$1</mark>");
}
/** Sanitizes a Pagefind HTML snippet so only <mark> highlights remain around escaped plain text. */
export function sanitizePagefindExcerpt(excerpt) {
    if (!excerpt)
        return "";
    const parts = [];
    const re = /<mark>([\s\S]*?)<\/mark>/gi;
    let last = 0;
    let m;
    // Strip leftover raw LaTeX delimiters if any slipped inside text
    const cleanChunk = (s) => escapeHtml(s
        .replace(/<[^>]+>/g, " ")
        .replace(/\\\[|\\\]|\\\(|\\\)/g, " ")
        .replace(/\s+/g, " "));
    while ((m = re.exec(excerpt)) !== null) {
        if (m.index > last) {
            parts.push(cleanChunk(excerpt.slice(last, m.index)));
        }
        parts.push(`<mark>${cleanChunk(m[1])}</mark>`);
        last = m.index + m[0].length;
    }
    if (last < excerpt.length) {
        parts.push(cleanChunk(excerpt.slice(last)));
    }
    return parts.join("").trim();
}
function damerauLevenshtein(a, b, maxDist) {
    const la = a.length;
    const lb = b.length;
    if (Math.abs(la - lb) > maxDist)
        return maxDist + 1;
    const dp = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
    for (let i = 0; i <= la; i++)
        dp[i][0] = i;
    for (let j = 0; j <= lb; j++)
        dp[0][j] = j;
    for (let i = 1; i <= la; i++) {
        let rowMin = maxDist + 1;
        for (let j = 1; j <= lb; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                val = Math.min(val, dp[i - 2][j - 2] + 1);
            }
            dp[i][j] = val;
            if (val < rowMin)
                rowMin = val;
        }
        if (rowMin > maxDist)
            return maxDist + 1;
    }
    return dp[la][lb];
}
const vocabCache = new WeakMap();
function getCatalogVocabulary(catalog) {
    const existing = vocabCache.get(catalog);
    if (existing)
        return existing;
    const vocab = new Map();
    const addWords = (str, weight) => {
        for (const w of normalizeText(str).split(" ")) {
            if (w.length >= 3 && !/^\d+(\.\d+)?$/.test(w)) {
                vocab.set(w, (vocab.get(w) || 0) + weight);
            }
        }
    };
    for (const b of catalog.books) {
        addWords(b.name, 4);
    }
    for (const ch of catalog.chapters) {
        addWords(ch.t, 6);
        addWords(ch.s, 2);
        for (const k of ch.k)
            addWords(k, 4);
        for (const [, lbl] of ch.idx)
            addWords(lbl, 3);
    }
    for (const grp of SYNONYM_GROUPS) {
        for (const phrase of grp)
            addWords(phrase, 3);
    }
    vocabCache.set(catalog, vocab);
    return vocab;
}
function getMatchingSynonyms(qNorm) {
    if (!qNorm)
        return [];
    const out = new Set();
    for (const group of SYNONYM_GROUPS) {
        const normGroup = group.map((g) => normalizeText(g));
        const hit = normGroup.some((phrase) => phrase === qNorm ||
            (phrase.length >= 4 && qNorm.includes(phrase)) ||
            (qNorm.length >= 4 && phrase.includes(qNorm) && qNorm.split(" ").length >= 1));
        if (hit) {
            for (const p of normGroup) {
                if (p !== qNorm)
                    out.add(p);
            }
        }
    }
    return Array.from(out);
}
function resolveTypoQuery(catalog, qNorm) {
    const tokens = qNorm.split(" ").filter(Boolean);
    if (!tokens.length)
        return { correctedNorm: null, note: null };
    const vocab = getCatalogVocabulary(catalog);
    const fixedTokens = [];
    const changes = [];
    for (const tok of tokens) {
        if (tok.length < 4 || /^\d+(\.\d+)?[a-z]?$/.test(tok) || vocab.has(tok)) {
            fixedTokens.push(tok);
            continue;
        }
        // Check prefix match against genuine catalog stems first
        let prefixHit = false;
        if (tok.length >= 5) {
            for (const v of vocab.keys()) {
                if (v.startsWith(tok) || tok.startsWith(v)) {
                    prefixHit = true;
                    break;
                }
            }
        }
        if (prefixHit) {
            fixedTokens.push(tok);
            continue;
        }
        const maxDist = tok.length >= 7 ? 2 : 1;
        const tokSig = tok.split("").sort().join("");
        let bestWord = null;
        let bestTuple = [maxDist + 1, 2, 0];
        for (const [candidate, freq] of vocab.entries()) {
            if (Math.abs(candidate.length - tok.length) > maxDist)
                continue;
            if (tok.length <= 5 && candidate[0] !== tok[0])
                continue;
            const d = damerauLevenshtein(tok, candidate, maxDist);
            if (d > maxDist)
                continue;
            const sameAnag = candidate.split("").sort().join("") === tokSig ? 0 : 1;
            const candTuple = [d, sameAnag, -freq];
            if (candTuple[0] < bestTuple[0] ||
                (candTuple[0] === bestTuple[0] && candTuple[1] < bestTuple[1]) ||
                (candTuple[0] === bestTuple[0] && candTuple[1] === bestTuple[1] && candTuple[2] < bestTuple[2])) {
                bestTuple = candTuple;
                bestWord = candidate;
            }
        }
        if (bestWord) {
            fixedTokens.push(bestWord);
            changes.push([tok, bestWord]);
        }
        else {
            fixedTokens.push(tok);
        }
    }
    if (!changes.length)
        return { correctedNorm: null, note: null };
    return {
        correctedNorm: fixedTokens.join(" "),
        note: `Matched spelling "${changes.map((c) => `${c[0]} → ${c[1]}`).join(", ")}"`,
    };
}
function tokenMatchesBag(token, bag) {
    if (!token)
        return false;
    if (token.length <= 2) {
        // Short tokens must appear as whole words so "k" or "q" doesn't substring-match everywhere
        const re = new RegExp(`(?:^|\\s)${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|\\s)`);
        return re.test(bag);
    }
    return bag.includes(token);
}
export function rankLibrarySearch(catalog, query, options = {}) {
    const qRaw = query.trim();
    const qNorm = normalizeText(qRaw);
    const bookMap = new Map(catalog.books.map((b) => [b.id, b]));
    if (!qNorm) {
        const browse = [];
        for (const ch of catalog.chapters) {
            if (options.bookFilter && options.bookFilter !== "all" && ch.b !== options.bookFilter)
                continue;
            if (options.liveOnly && !ch.h)
                continue;
            const book = bookMap.get(ch.b);
            if (!book)
                continue;
            if (options.bookFilter && options.bookFilter !== "all") {
                browse.push({
                    chapter: ch,
                    book,
                    score: ch.h ? 10 : 1,
                    kind: "dedicated",
                    matchingSections: [],
                });
            }
        }
        return browse.slice(0, options.limit ?? 30);
    }
    const { correctedNorm, note: typoNote } = resolveTypoQuery(catalog, qNorm);
    const activeNorm = correctedNorm || qNorm;
    const synonymPhrases = getMatchingSynonyms(activeNorm);
    const terms = activeNorm.split(" ").filter(Boolean);
    const out = [];
    for (const ch of catalog.chapters) {
        if (options.bookFilter && options.bookFilter !== "all" && ch.b !== options.bookFilter) {
            continue;
        }
        if (options.liveOnly && !ch.h) {
            continue;
        }
        const book = bookMap.get(ch.b);
        if (!book)
            continue;
        const numN = ch.n.toLowerCase();
        const titleN = normalizeText(ch.t);
        const sumN = normalizeText(ch.s);
        const topicsN = ch.k.map((k) => normalizeText(k));
        const topicsJoined = topicsN.join(" ");
        const bookN = normalizeText(`${book.name} ${book.short} part ${book.roman} vol ${book.part}`);
        const idxItems = ch.idx.map(([id, lbl]) => ({ id, lbl, norm: normalizeText(lbl) }));
        const secJoined = idxItems.map((s) => s.norm).join(" ");
        let score = 0;
        let isDedicated = false;
        let matchedViaSynonym = false;
        const matchingSections = [];
        // Chapter number match
        if (numN === qRaw.toLowerCase()) {
            score += 1800;
            isDedicated = true;
        }
        else if (numN.startsWith(qRaw.toLowerCase()) && /^\d/.test(qRaw)) {
            score += 750;
            isDedicated = true;
        }
        // Primary phrase checks (title, topics, sections, summary)
        if (titleN === activeNorm) {
            score += 1400;
            isDedicated = true;
        }
        else if (titleN.includes(activeNorm)) {
            score += 980;
            isDedicated = true;
        }
        if (topicsN.some((tp) => tp.includes(activeNorm))) {
            score += 620;
            isDedicated = true;
        }
        for (const s of idxItems) {
            if (s.norm.includes(activeNorm)) {
                score += 480;
                isDedicated = true;
                matchingSections.push({ id: s.id, label: s.lbl });
            }
            else if (terms.length > 1 && terms.every((t) => tokenMatchesBag(t, s.norm))) {
                score += 320;
                isDedicated = true;
                matchingSections.push({ id: s.id, label: s.lbl });
            }
        }
        if (sumN.includes(activeNorm))
            score += 280;
        if (bookN.includes(activeNorm))
            score += 200;
        // Multi-word conjunction across title/topics/sections -> strong dedicated candidate
        const dedicatedBag = `${titleN} ${topicsJoined} ${secJoined}`;
        if (terms.length > 1 && terms.every((t) => tokenMatchesBag(t, dedicatedBag))) {
            score += 460;
            isDedicated = true;
        }
        // Per-term accumulation across entire metadata bag
        const fullBag = `${numN} ${dedicatedBag} ${sumN} ${bookN}`;
        let matchedTerms = 0;
        for (const t of terms) {
            if (tokenMatchesBag(t, fullBag)) {
                matchedTerms++;
                if (tokenMatchesBag(t, titleN))
                    score += 130;
                else if (tokenMatchesBag(t, topicsJoined))
                    score += 95;
                else if (tokenMatchesBag(t, secJoined))
                    score += 85;
                else if (tokenMatchesBag(t, sumN))
                    score += 45;
                else
                    score += 30;
            }
        }
        // Synonym expansion match
        if (matchedTerms < terms.length && synonymPhrases.length > 0) {
            for (const syn of synonymPhrases) {
                const synTerms = syn.split(" ").filter(Boolean);
                if (titleN.includes(syn) || topicsN.some((tp) => tp.includes(syn)) || idxItems.some((s) => s.norm.includes(syn))) {
                    score += 440;
                    isDedicated = true;
                    matchedViaSynonym = true;
                    for (const s of idxItems) {
                        if (s.norm.includes(syn) && !matchingSections.some((m) => m.id === s.id)) {
                            matchingSections.push({ id: s.id, label: s.lbl });
                        }
                    }
                    break;
                }
                if (sumN.includes(syn) || (synTerms.length > 1 && synTerms.every((st) => tokenMatchesBag(st, fullBag)))) {
                    score += 210;
                    matchedViaSynonym = true;
                    break;
                }
            }
        }
        if (terms.length > 1 && matchedTerms < terms.length && !matchedViaSynonym && score < 380) {
            continue;
        }
        if (terms.length === 1 && matchedTerms === 0 && !matchedViaSynonym && score === 0) {
            continue;
        }
        if (score <= 0)
            continue;
        if (ch.h)
            score += 35;
        out.push({
            chapter: ch,
            book,
            score,
            kind: isDedicated ? "dedicated" : "covered",
            matchingSections: matchingSections.slice(0, 4),
            matchNote: matchedViaSynonym
                ? `Related alias matched for "${qRaw}"`
                : typoNote || undefined,
        });
    }
    out.sort((a, b) => b.score - a.score ||
        a.chapter.n.localeCompare(b.chapter.n, undefined, { numeric: true }));
    return out.slice(0, options.limit ?? 30);
}
/** Rejects Pagefind prefix/stem false positives like "xyznonexistent123" -> "x". */
function isGenuinePagefindHit(item, queryVariants) {
    const rawExcerpt = item.excerpt || "";
    const marks = [...rawExcerpt.matchAll(/<mark>([\s\S]*?)<\/mark>/gi)].map((m) => normalizeText(m[1]));
    const bodyNorm = normalizeText(`${item.content || ""} ${rawExcerpt.replace(/<[^>]+>/g, " ")}`);
    return queryVariants.some((variant) => {
        const vTokens = variant.split(" ").filter(Boolean);
        if (!vTokens.length)
            return false;
        return vTokens.every((t) => {
            if (t.length <= 2) {
                return tokenMatchesBag(t, bodyNorm);
            }
            // Digits or alphanumeric strings like "123" must match literally or with tight stem
            if (/\d/.test(t)) {
                return bodyNorm.includes(t) || marks.some((mk) => mk.includes(t));
            }
            const minPrefix = Math.min(t.length, Math.max(4, Math.ceil(t.length * 0.6)));
            const stem = t.slice(0, minPrefix);
            if (bodyNorm.includes(stem))
                return true;
            return marks.some((mk) => mk.split(" ").some((mw) => mw.length >= minPrefix && (mw.startsWith(stem) || damerauLevenshtein(mw, t, 1) <= 1)));
        });
    });
}
function resolvePagefindSectionLinks(item, chapter, queryNorms) {
    const out = [];
    const seen = new Set();
    const idxMap = new Map(chapter.idx.map(([id, lbl]) => [id, lbl]));
    const pushSec = (id, label) => {
        if (!id || seen.has(id))
            return;
        const resolvedLabel = label || idxMap.get(id) || id.replace(/-/g, " ");
        seen.add(id);
        out.push({ id, label: resolvedLabel });
    };
    // First add any catalog headings matching any query variant
    for (const [secId, secLbl] of chapter.idx) {
        const sNorm = normalizeText(secLbl);
        if (queryNorms.some((qn) => qn.split(" ").every((t) => t.length >= 2 && tokenMatchesBag(t, sNorm)))) {
            pushSec(secId, secLbl);
        }
    }
    // Next map Pagefind weighted match locations to enclosing <section class="chap" id="..."> anchors
    const secAnchors = (item.anchors || [])
        .filter((a) => a.id && (a.element === "section" || idxMap.has(a.id)))
        .sort((a, b) => a.location - b.location);
    if (secAnchors.length > 0 && item.weighted_locations?.length) {
        const topLocs = [...item.weighted_locations].sort((a, b) => b.balanced_score - a.balanced_score);
        for (const wl of topLocs) {
            let enclosing = null;
            for (const anc of secAnchors) {
                if (anc.location <= wl.location)
                    enclosing = anc;
                else
                    break;
            }
            if (enclosing) {
                pushSec(enclosing.id, idxMap.get(enclosing.id) || enclosing.text);
            }
            if (out.length >= 4)
                break;
        }
    }
    return out.slice(0, 4);
}
function extractSlugFromUrl(rawUrl, item) {
    if (item?.meta?.slug)
        return item.meta.slug;
    const clean = rawUrl.split(/[?#]/)[0];
    const m = clean.match(/\/lectures\/([^/]+)\/?$/);
    if (!m || m[1] === "books" || m[1] === "index.html")
        return null;
    return decodeURIComponent(m[1]);
}
export async function executeHybridSearch(catalog, query, options = {}) {
    const qRaw = query.trim();
    const qNorm = normalizeText(qRaw);
    const pagefindActive = Boolean(options.pagefind && typeof options.pagefind.search === "function");
    if (!qNorm) {
        const browse = rankLibrarySearch(catalog, "", {
            bookFilter: options.bookFilter,
            liveOnly: options.liveOnly,
            limit: 50,
        });
        return {
            query: qRaw,
            correctedQuery: null,
            matchNote: null,
            dedicated: browse,
            covered: [],
            pagefindActive,
            totalCount: browse.length,
        };
    }
    const { correctedNorm, note: typoNote } = resolveTypoQuery(catalog, qNorm);
    const activeNorm = correctedNorm || qNorm;
    const synonymPhrases = getMatchingSynonyms(activeNorm);
    const allNormVariants = Array.from(new Set([activeNorm, qNorm, ...synonymPhrases]));
    // 1. Instant catalog / title / heading matches
    const catalogHits = rankLibrarySearch(catalog, qRaw, {
        bookFilter: options.bookFilter,
        liveOnly: options.liveOnly,
        limit: 60,
    });
    const dedicated = [];
    const covered = [];
    const seenSlugs = new Set();
    const hitBySlug = new Map();
    for (const hit of catalogHits) {
        seenSlugs.add(hit.chapter.g);
        hitBySlug.set(hit.chapter.g, hit);
        if (hit.kind === "dedicated")
            dedicated.push(hit);
        else
            covered.push(hit);
    }
    // 2. Full-text Pagefind search across all 400 built chapters
    const chapterBySlug = new Map(catalog.chapters.map((c) => [c.g, c]));
    const bookById = new Map(catalog.books.map((b) => [b.id, b]));
    if (options.pagefind && typeof options.pagefind.search === "function") {
        const pfQueries = Array.from(new Set([
            qRaw,
            ...getSpellingVariants(qRaw),
            ...(correctedNorm ? [correctedNorm] : []),
            ...synonymPhrases.slice(0, 2),
        ])).filter((s) => s.trim().length > 0);
        const mergedPfData = new Map();
        try {
            const pfSearches = await Promise.all(pfQueries.slice(0, 4).map((pq) => options.pagefind.search(pq).catch(() => ({ results: [] }))));
            const topRefs = pfSearches.flatMap((res) => res.results.slice(0, 32));
            const loaded = await Promise.all(topRefs.map((r) => r.data().catch(() => null)));
            for (const item of loaded) {
                if (!item || !item.url)
                    continue;
                const slug = extractSlugFromUrl(item.url, item);
                if (!slug || !chapterBySlug.has(slug))
                    continue;
                if (!isGenuinePagefindHit(item, allNormVariants))
                    continue;
                if (!mergedPfData.has(slug))
                    mergedPfData.set(slug, item);
            }
        }
        catch {
            // Fall back smoothly to catalog matches if Pagefind wasm errors
        }
        for (const [slug, item] of mergedPfData) {
            const ch = chapterBySlug.get(slug);
            if (!ch)
                continue;
            if (options.bookFilter && options.bookFilter !== "all" && ch.b !== options.bookFilter)
                continue;
            if (options.liveOnly && !ch.h)
                continue;
            const book = bookById.get(ch.b);
            if (!book)
                continue;
            const excerptHtml = sanitizePagefindExcerpt(item.excerpt || "");
            const pfSections = resolvePagefindSectionLinks(item, ch, allNormVariants);
            const existing = hitBySlug.get(slug);
            if (existing) {
                if (excerptHtml && !existing.excerptHtml)
                    existing.excerptHtml = excerptHtml;
                if (pfSections.length > 0) {
                    const merged = [...existing.matchingSections];
                    for (const s of pfSections) {
                        if (!merged.some((m) => m.id === s.id))
                            merged.push(s);
                    }
                    existing.matchingSections = merged.slice(0, 4);
                }
                continue;
            }
            const topBalanced = item.weighted_locations?.[0]?.balanced_score ?? 100;
            const contentNorm = normalizeText(`${item.content || ""} ${(item.excerpt || "").replace(/<[^>]+>/g, " ")}`);
            const phraseBoost = activeNorm.includes(" ") && contentNorm.includes(activeNorm) ? 320 : 0;
            covered.push({
                chapter: ch,
                book,
                score: 50 + Math.min(400, topBalanced / 40) + phraseBoost,
                kind: "covered",
                excerptHtml: excerptHtml || undefined,
                matchingSections: pfSections,
            });
            seenSlugs.add(slug);
        }
    }
    covered.sort((a, b) => b.score - a.score ||
        a.chapter.n.localeCompare(b.chapter.n, undefined, { numeric: true }));
    const dedCap = options.dedicatedLimit ?? 16;
    const covCap = options.coveredLimit ?? 24;
    const slicedDed = dedicated.slice(0, dedCap);
    const slicedCov = covered.slice(0, covCap);
    return {
        query: qRaw,
        correctedQuery: correctedNorm,
        matchNote: typoNote || (synonymPhrases.length > 0 ? `Includes aliases for "${qRaw}"` : null),
        dedicated: slicedDed,
        covered: slicedCov,
        pagefindActive,
        totalCount: slicedDed.length + slicedCov.length,
    };
}
