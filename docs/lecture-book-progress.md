# Lecture book: completion tracker

Source of truth for the syllabus: `src/pages/lectures/_book.ts`. Chapters live in
`public/lectures/<slug>/index.html` (self-contained HTML, MathJax 3 from cdnjs, no build step).
A chapter becomes live when it gets an `href`, `length` and `index` in `_book.ts`.

Browser QA: `node scripts/qa-lectures.mjs <slug> [...] --mathjax <unpacked mathjax@3.2.2>/es5`
(console errors, MathJax errors, anchors, links, overflow, blank canvases, every control driven;
screenshots in `tmp/qa-lectures/`).

Status: 13 parts · 217 chapters · 217 live (Parts I–XII complete; 50 new chapters `6.22–12.3` built, additively enhanced 11 foundational chapters, validated via full Playwright regression, `tsc --noEmit`, `astro check`, and `astro build`).

## Phase 1 (approved baseline: 6.22, 6.23, 6.24, 7.1, 7.2)

| Ch. | Title | Slug | Implemented | Maths / numerics validated | Interactive demos tested | Browser QA (desktop + mobile) | Index integrated | Pending issues |
|---|---|---|---|---|---|---|---|---|
| 6.22 | Energy-Based Models & the Partition Function | energy-based-models | done (`217 KB, 10461w, 22 cv, 26 eq, 11 how, 12 refs`) | verified vs Python (`1.66e-7` nats) | 8 labs, 22 canvases, 24 ranges, 47 buttons driven | pass (`qa-phase1-final` & regression) | live in `_book.ts` | none |
| 6.23 | Boltzmann Machines & Restricted Boltzmann Machines | boltzmann-machines-rbms | done (`216 KB, 9476w, 21 cv, 25 eq, 10 how, 12 refs`) | verified vs Python (`W[0,0]=-0.21792`, rec MSE `3.5673`, AIS logZ `84.1901` vs `84.2095`) | 9 labs, 21 canvases, 18 ranges, 34 buttons driven | pass (`qa-phase1-final` & regression) | live in `_book.ts` | none |
| 6.24 | Deep Belief Networks & Deep Boltzmann Machines | deep-belief-boltzmann | done (`217 KB, 8793w, 20 cv, 25 eq, 9 how, 12 refs`) | verified vs Python within `2.1e-3` (DBN `65.59%`, DBM `66.00%`/`65.79%`, Random `11.47%`, Xavier `35.01%`) | 10 labs, 20 canvases, 14 ranges, 29 buttons driven | pass (`qa-phase1-final` & regression) | live in `_book.ts` | none |
| 7.1 | Problem Solving by Search: BFS to Iterative Deepening | uninformed-search | done (`411 KB, 7999w, 20 cv, 25 eq, 10 how, 10 refs`) | verified vs SciPy (`BFS 3.93/11624.6`, `UCS 5.04/9480.9`, BiBFS `107.1`) | 9 labs, 20 canvases, 11 ranges, 35 buttons driven | pass (`qa-phase1-final` & regression) | live in `_book.ts` | none |
| 7.2 | Heuristic Search & Designing Heuristics | heuristic-search | done (`422 KB, 8029w, 21 cv, 25 eq, 9 how, 12 refs`) | verified vs Python (OpenFlights `72.07`/`21.1x` browser vs `76.82`/`19.8x` Python, `0/100` subopt; 8-puzzle PDB `b*=1.1229`/`1.1336`) | 10 labs, 21 canvases, 10 ranges, 23 buttons driven | pass (`qa-phase1-final` & regression) | live in `_book.ts` | none |

## Remaining 45 Chapters Completed (7.3–12.3)

All chapters verified with zero `Coming soon` entries in `_book.ts` or `dist/lectures/index.html`, clean TeX/DOM linting, numerical verification against Python/SciPy where applicable, and full Playwright desktop + mobile QA (`scripts/qa-lectures.mjs`).

| Ch. | Title | Slug | Metrics (`summary_217.py`) | Browser QA & Index |
|---|---|---|---|---|
| 7.3 | Local Search & Optimisation | local-search | `164 KB, 8117w, 20 cv, 29 eq, 12 how, 62 tips, 11 refs` | pass · live in `_book.ts` |
| 7.4 | Search with Nondeterminism, Partial Observation & Unknown Worlds | search-under-uncertainty | `156 KB, 8037w, 20 cv, 26 eq, 11 how, 62 tips, 9 refs` | pass · live in `_book.ts` |
| 7.5 | Adversarial Search: Minimax & Alpha-Beta | adversarial-search | `157 KB, 8232w, 20 cv, 27 eq, 12 how, 62 tips, 11 refs` | pass · live in `_book.ts` |
| 7.6 | Games of Chance & Imperfect Information | stochastic-imperfect-games | `152 KB, 8146w, 20 cv, 29 eq, 12 how, 71 tips, 10 refs` | pass · live in `_book.ts` |
| 7.7 | Constraint Satisfaction: Formulation & Propagation | csp-propagation | `152 KB, 8209w, 20 cv, 26 eq, 12 how, 63 tips, 10 refs` | pass · live in `_book.ts` |
| 7.8 | Constraint Satisfaction: Backtracking, Local Search & Structure | csp-search | `151 KB, 8145w, 20 cv, 26 eq, 12 how, 64 tips, 10 refs` | pass · live in `_book.ts` |
| 7.9 | Logical Agents & Propositional Logic | propositional-logic | `156 KB, 8218w, 20 cv, 27 eq, 11 how, 65 tips, 10 refs` | pass · live in `_book.ts` |
| 7.10 | SAT Solving & Logical Agents | sat-logical-agents | `155 KB, 8316w, 20 cv, 26 eq, 11 how, 72 tips, 10 refs` | pass · live in `_book.ts` |
| 7.11 | First-Order Logic | first-order-logic | `157 KB, 8725w, 20 cv, 26 eq, 10 how, 75 tips, 10 refs` | pass · live in `_book.ts` |
| 7.12 | Inference in FOL: Unification, Chaining & Logic Programming | fol-chaining-prolog | `153 KB, 8008w, 20 cv, 28 eq, 11 how, 67 tips, 10 refs` | pass · live in `_book.ts` |
| 7.13 | Resolution Theorem Proving | resolution-theorem-proving | `154 KB, 8234w, 20 cv, 26 eq, 11 how, 70 tips, 10 refs` | pass · live in `_book.ts` |
| 7.14 | Knowledge Representation & Ontologies | knowledge-representation | `157 KB, 8434w, 20 cv, 28 eq, 11 how, 68 tips, 10 refs` | pass · live in `_book.ts` |
| 7.15 | Classical Planning | classical-planning | `153 KB, 8443w, 20 cv, 26 eq, 11 how, 66 tips, 10 refs` | pass · live in `_book.ts` |
| 7.16 | Hierarchical, Contingent & Scheduled Planning | hierarchical-contingent-planning | `163 KB, 8370w, 20 cv, 26 eq, 12 how, 61 tips, 10 refs` | pass · live in `_book.ts` |
| 8.1 | Phonetics & Prosody | phonetics-prosody | `156 KB, 8721w, 20 cv, 28 eq, 11 how, 64 tips, 10 refs` | pass · live in `_book.ts` |
| 8.2 | From Waveform to Log-Mel & MFCC Features | speech-features | `150 KB, 8244w, 20 cv, 28 eq, 11 how, 63 tips, 10 refs` | pass · live in `_book.ts` |
| 8.3 | Speech Recognition: Encoder-Decoder ASR, CTC & WER | speech-recognition | `155 KB, 8358w, 20 cv, 30 eq, 12 how, 63 tips, 10 refs` | pass · live in `_book.ts` |
| 8.4 | Audio Tokens: HuBERT, EnCodec & Vector Quantisation | audio-tokens | `153 KB, 8354w, 20 cv, 28 eq, 12 how, 64 tips, 10 refs` | pass · live in `_book.ts` |
| 8.5 | Text-to-Speech & Spoken Language Models | text-to-speech | `155 KB, 8211w, 20 cv, 28 eq, 12 how, 65 tips, 10 refs` | pass · live in `_book.ts` |
| 9.1 | Parts of Speech, Named Entities & CRFs | pos-ner-crf | `159 KB, 7922w, 20 cv, 28 eq, 12 how, 69 tips, 10 refs` | pass · live in `_book.ts` |
| 9.2 | Word Senses, WordNet & Disambiguation | word-senses | `152 KB, 7471w, 20 cv, 28 eq, 12 how, 67 tips, 10 refs` | pass · live in `_book.ts` |
| 9.3 | Constituency & Context-Free Grammars | constituency-grammars | `150 KB, 7650w, 20 cv, 28 eq, 12 how, 64 tips, 10 refs` | pass · live in `_book.ts` |
| 9.4 | CKY & Neural Constituency Parsing | constituency-parsing | `142 KB, 7209w, 20 cv, 28 eq, 12 how, 63 tips, 10 refs` | pass · live in `_book.ts` |
| 9.5 | Probabilistic Parsing: PCFGs & Lexicalisation | pcfg-parsing | `147 KB, 7241w, 20 cv, 28 eq, 12 how, 65 tips, 10 refs` | pass · live in `_book.ts` |
| 9.6 | Combinatory Categorial Grammar | ccg | `153 KB, 7398w, 20 cv, 28 eq, 12 how, 68 tips, 10 refs` | pass · live in `_book.ts` |
| 9.7 | Dependency Parsing: Transition- & Graph-Based | dependency-parsing | `151 KB, 7516w, 20 cv, 28 eq, 12 how, 67 tips, 10 refs` | pass · live in `_book.ts` |
| 9.8 | Semantic Roles: PropBank, FrameNet & SRL | semantic-roles | `151 KB, 7262w, 20 cv, 28 eq, 12 how, 70 tips, 10 refs` | pass · live in `_book.ts` |
| 9.9 | Meaning Representations & Semantic Parsing | semantic-parsing | `148 KB, 6908w, 20 cv, 28 eq, 12 how, 72 tips, 10 refs` | pass · live in `_book.ts` |
| 9.10 | Information Extraction: Relations, Events & Entity Linking | information-extraction | `147 KB, 6995w, 20 cv, 28 eq, 12 how, 69 tips, 10 refs` | pass · live in `_book.ts` |
| 9.11 | Time, Aspect & Template Filling | time-and-templates | `137 KB, 6345w, 20 cv, 26 eq, 10 how, 65 tips, 10 refs` | pass · live in `_book.ts` |
| 9.12 | Sentiment, Affect & Connotation Lexicons | sentiment-lexicons | `136 KB, 6156w, 20 cv, 26 eq, 10 how, 65 tips, 10 refs` | pass · live in `_book.ts` |
| 9.13 | Coreference Resolution | coreference | `136 KB, 6283w, 20 cv, 26 eq, 10 how, 63 tips, 10 refs` | pass · live in `_book.ts` |
| 9.14 | Discourse Coherence | discourse-coherence | `135 KB, 6130w, 20 cv, 26 eq, 10 how, 65 tips, 10 refs` | pass · live in `_book.ts` |
| 9.15 | Conversation & Frame-Based Dialogue | dialogue | `132 KB, 5976w, 20 cv, 26 eq, 10 how, 65 tips, 10 refs` | pass · live in `_book.ts` |
| 10.1 | Robots, Sensors & Localisation | robots-sensors-localisation | `131 KB, 5805w, 20 cv, 26 eq, 10 how, 63 tips, 10 refs` | pass · live in `_book.ts` |
| 10.2 | Motion Planning & Control | motion-planning-control | `132 KB, 5891w, 20 cv, 26 eq, 10 how, 64 tips, 10 refs` | pass · live in `_book.ts` |
| 10.3 | Robot Learning & Humans with Robots | robot-learning-hri | `133 KB, 6004w, 20 cv, 26 eq, 10 how, 66 tips, 10 refs` | pass · live in `_book.ts` |
| 11.1 | From Foundation Models to Products: Use Cases & Planning | ai-use-cases-planning | `129 KB, 5833w, 20 cv, 26 eq, 10 how, 68 tips, 10 refs` | pass · live in `_book.ts` |
| 11.2 | The AI Engineering Stack, Model Selection & Build vs Buy | ai-stack-model-selection | `130 KB, 5876w, 20 cv, 26 eq, 10 how, 68 tips, 10 refs` | pass · live in `_book.ts` |
| 11.3 | Evaluating AI Systems: Criteria & an Evaluation Pipeline | evaluation-pipeline | `128 KB, 5678w, 20 cv, 26 eq, 10 how, 66 tips, 10 refs` | pass · live in `_book.ts` |
| 11.4 | Production Architecture: Guardrails, Routers, Gateways & Observability | production-architecture | `128 KB, 5695w, 20 cv, 26 eq, 10 how, 68 tips, 10 refs` | pass · live in `_book.ts` |
| 11.5 | User Feedback & the Data Flywheel | user-feedback-flywheel | `123 KB, 5263w, 20 cv, 26 eq, 10 how, 68 tips, 10 refs` | pass · live in `_book.ts` |
| 12.1 | Bias & Harms in Language Technology | bias-and-harms | `125 KB, 5442w, 20 cv, 26 eq, 10 how, 66 tips, 10 refs` | pass · live in `_book.ts` |
| 12.2 | Ethics & Safety of AI | ai-ethics-safety | `124 KB, 5420w, 20 cv, 26 eq, 10 how, 67 tips, 10 refs` | pass · live in `_book.ts` |
| 12.3 | Philosophy & the Future of AI | philosophy-future-ai | `127 KB, 5622w, 20 cv, 26 eq, 10 how, 65 tips, 10 refs` | pass · live in `_book.ts` |

## Strictly Additive Enhancements on 11 Earlier Chapters

All existing sections, equations, interactive controls, and URLs preserved verbatim (`ENHANCED_ADDITIVE_V1`). All 11 chapters verified numerically (`verify_additive_11.py`) and passed Playwright desktop + mobile QA.

| Ch. | Slug | Word & Component Gains |
|---|---|---|
| 1.1 | supervised-learning | Words `1829 -> 2806`, canvases `4 -> 12`, equations `2 -> 8`, how-blocks `0 -> 2`, sections `9`, refs `8` |
| 1.2 | linear-regression | Words `3443 -> 3752`, canvases `18 -> 22`, equations `10 -> 14`, how-blocks `2 -> 3`, sections `11`, refs `4` |
| 1.3 | logistic-regression | Words `2854 -> 3218`, canvases `16 -> 20`, equations `7 -> 11`, how-blocks `2 -> 3`, sections `10`, refs `5` |
| 1.5 | naive-bayes | Words `2270 -> 2991`, canvases `3 -> 11`, equations `5 -> 13`, how-blocks `0 -> 2`, sections `11`, refs `8` |
| 1.6 | k-nearest-neighbours | Words `2060 -> 2564`, canvases `13 -> 17`, equations `5 -> 9`, how-blocks `0 -> 2`, sections `10`, refs `6` |
| 1.7 | decision-trees | Words `2034 -> 2396`, canvases `10 -> 14`, equations `5 -> 9`, how-blocks `0 -> 2`, sections `10`, refs `5` |
| 1.8 | ensembles | Words `2320 -> 2741`, canvases `11 -> 15`, equations `6 -> 10`, how-blocks `0 -> 2`, sections `10`, refs `7` |
| 1.9 | support-vector-machines | Words `2955 -> 3275`, canvases `9 -> 13`, equations `8 -> 12`, how-blocks `0 -> 1`, sections `10`, refs `6` |
| 1.10 | evaluating-models | Words `3112 -> 3261`, canvases `14 -> 18`, equations `10 -> 14`, how-blocks `0 -> 1`, sections `11`, refs `6` |
| 2.9 | transfer-learning | Canvases `10 -> 14`, equations `8 -> 12`, how-blocks `0 -> 1`, sections `10`, refs `8` (plus empty-state paint on `#pj-mis`) |
| 6.1 | bayesian-networks | Canvases `7 -> 13`, equations `5 -> 11`, how-blocks `0 -> 2`, sections `11`, refs `7` |

## Validation & Build Summary

- **Full Playwright Desktop + Mobile QA (`scripts/qa-lectures.mjs`)**: 66/66 chapters passed clean (Batch 1: 35/35 covering 11 enhanced chapters + `6.22–8.5`; Batch 2: 31/31 covering `9.1–12.3` + 5 core baseline chapters).
- **TypeScript (`pnpm exec tsc --noEmit`)**: Exit `0`.
- **Astro Check (`pnpm run check`)**: Exit `0` (`Result (112 files): 0 errors, 0 warnings, 5 hints`).
- **Production Build (`pnpm run build`)**: Exit `0` (`25 page(s) built in 41.42s`, `Found 243 files matching **/*.{html}`, `dist/lectures/index.html` confirms `13 parts · 217 chapters · every chapter live` with zero `Coming soon` entries).
