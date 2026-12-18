# Lecture chapter roadmap

## Audit and architecture

At the audit baseline, the lecture book contains 217 chapters: 167 have live
links backed by `public/lectures/<slug>/index.html`, and 50 have no `href` and
are rendered as Coming Soon. All 167 live links resolve to files.

The Astro catalog is `src/pages/lectures/index.astro`; chapter order, summaries,
topics, live links and lecture-index anchors come from
`src/pages/lectures/_book.ts`. The lectures themselves are standalone static
HTML pages under `public/lectures/`, with their own styles and browser-side
interactions. Astro copies these files into the static build; it does not
hydrate them as Astro components. The catalog's `url()` helper applies the
repository's `/projects` base path to links.

This branch implements the first gap, **6.22 Energy-Based Models & the
Partition Function**, in a new static page and changes only its catalog entry.
No existing published lecture is edited. Once the branch is merged, the catalog
will have 168 live chapters and 49 remaining Coming Soon chapters; until then,
the published site remains at the audit baseline.

## Delivery pattern for each remaining chapter

1. Work in reading order and create one standalone page at the slug already
   recorded in `_book.ts`.
2. Teach the listed concepts with original explanatory material and at least
   one interactive model, visualization or worked exercise that makes the
   chapter's central trade-off observable.
3. Keep controls keyboard-accessible, label plots and outputs, and provide
   stable section IDs for the lecture index.
4. Update only that chapter's catalog metadata (`href`, summary, topics,
   duration and index). Do not rewrite or reformat existing live lecture pages.
5. Check the chapter's calculations and interactions in a browser, validate
   section links, and run the available repository checks before review.

## Remaining chapters, in book order

### Part 6 - Probabilistic Models & Inference

- **6.23 Boltzmann Machines & Restricted Boltzmann Machines** - Contrast
  visible and hidden units; interactively inspect RBM conditional
  distributions, energy changes and one contrastive-divergence training step.
- **6.24 Deep Belief Networks & Deep Boltzmann Machines** - Compare directed
  and undirected deep models; visualize layer-wise pretraining, mean-field
  inference iterations and joint training.

### Part 7 - Classical AI: Search, Logic & Planning

- **7.1 Problem Solving by Search: BFS to Iterative Deepening** - Step through
  search frontiers and compare BFS, uniform-cost search and iterative
  deepening on small and real-world problem formulations.
- **7.2 Heuristic Search & Designing Heuristics** - Compare greedy best-first,
  weighted A*, IDA*, RBFS, SMA* and bidirectional search as heuristic quality
  and memory limits change.
- **7.3 Local Search & Optimisation** - Explore hill-climbing traps, simulated
  annealing temperature, beam search and evolutionary search on shared
  optimisation landscapes.
- **7.4 Search with Nondeterminism, Partial Observation & Unknown Worlds** -
  Build AND-OR plans and belief states; test retry loops and partial
  observability in a small uncertain world.
- **7.5 Adversarial Search: Minimax & Alpha-Beta** - Step minimax trees and
  watch alpha-beta pruning and move ordering reduce expansions without
  changing the selected move.
- **7.6 Games of Chance & Imperfect Information** - Compare expectiminimax
  with minimax, then track beliefs and decisions in a compact hidden-hand
  game.
- **7.7 Constraint Satisfaction: Formulation & Propagation** - Formulate map
  colouring and scheduling as CSPs; step node, arc, path and global-constraint
  propagation.
- **7.8 Constraint Satisfaction: Backtracking, Local Search & Structure** -
  Compare variable/value ordering, forward checking, MAC, backjumping,
  constraint learning and min-conflicts on the same CSP.
- **7.9 Logical Agents & Propositional Logic** - Encode a small Wumpus world
  as propositions; compare models, entailment and model-checking answers.
- **7.10 SAT Solving & Logical Agents** - Animate DPLL and WalkSAT on chosen
  formulas, and explore how satisfiability changes around a random-SAT phase
  transition.
- **7.11 First-Order Logic** - Construct interpretations, terms and quantified
  sentences; check their truth under finite-domain and database semantics.
- **7.12 Inference in FOL: Unification, Chaining & Logic Programming** - Trace
  substitutions and indexed retrieval, then step forward- and backward-
  chaining over definite clauses.
- **7.13 Resolution Theorem Proving** - Convert formulas to clause form,
  apply unification and resolution, and inspect proof traces and
  refutations.
- **7.14 Knowledge Representation & Ontologies** - Explore category,
  composition, event, time and modal representations through a small
  navigable ontology.
- **7.15 Classical Planning** - Model air cargo, spare-tyre and blocks-world
  actions; compare forward search, regression and SAT-based planning.
- **7.16 Hierarchical, Contingent & Scheduled Planning** - Expand hierarchical
  tasks into primitive plans; compare contingent branches, sensorless plans
  and online replanning.

### Part 8 - Speech

- **8.1 Phonetics & Prosody** - Inspect IPA/ARPAbet articulations and alter
  stress, prominence and prosodic contours in short speech examples.
- **8.2 From Waveform to Log-Mel & MFCC Features** - Transform a waveform
  through framing, spectra, mel filters and MFCCs; expose sampling and
  quantisation effects.
- **8.3 Speech Recognition: Encoder-Decoder ASR, CTC & WER** - Compare
  encoder-decoder, CTC and RNN-T alignment paths; calculate WER and inspect
  streaming versus offline output.
- **8.4 Audio Tokens: HuBERT, EnCodec & Vector Quantisation** - Visualize
  self-supervised targets, discrete codec tokens, codebook assignment and
  residual vector quantisation.
- **8.5 Text-to-Speech & Spoken Language Models** - Walk through a TTS
  pipeline and a two-stage spoken-language-model generation; compare
  intelligibility and MOS-style evaluation examples.

### Part 9 - Linguistic Structure

- **9.1 Parts of Speech, Named Entities & CRFs** - Label words with POS and BIO
  tags, then compare independent predictions with a CRF sequence decoder.
- **9.2 Word Senses, WordNet & Disambiguation** - Navigate WordNet relations
  and compare dictionary, context and embedding-based sense decisions.
- **9.3 Constituency & Context-Free Grammars** - Build a small CFG and inspect
  its lexicon, derivations and alternative constituency trees.
- **9.4 CKY & Neural Constituency Parsing** - Fill a CKY chart by spans,
  convert rules to Chomsky normal form and compare with span-based scoring.
- **9.5 Probabilistic Parsing: PCFGs & Lexicalisation** - Parse ambiguous
  sentences with a PCFG, learn rule probabilities and expose independence
  errors that lexicalisation addresses.
- **9.6 Combinatory Categorial Grammar** - Apply CCG categories and
  combinatory rules to generate parses and inspect ambiguity.
- **9.7 Dependency Parsing: Transition- & Graph-Based** - Step a transition
  parser against its oracle; compare projective constraints and
  graph-based/neural scoring.
- **9.8 Semantic Roles: PropBank, FrameNet & SRL** - Annotate predicates,
  arguments and frames; compare thematic-role limitations and SRL evaluation.
- **9.9 Meaning Representations & Semantic Parsing** - Compose lambda-style
  meanings and compare model-theoretic, event and state representations.
- **9.10 Information Extraction: Relations, Events & Entity Linking** - Build
  relation and event extractions from patterns, supervision and distant
  supervision; inspect entity-linking decisions.
- **9.11 Time, Aspect & Template Filling** - Resolve tense, aspect and
  temporal expressions into a timeline and fill a structured event template.
- **9.12 Sentiment, Affect & Connotation Lexicons** - Compare human-labelled
  and induced lexicons; inspect how semantic axes and label propagation
  change word scores.
- **9.13 Coreference Resolution** - Mark mentions and compare mention-pair,
  mention-rank and entity-based clustering on a short document.
- **9.14 Discourse Coherence** - Segment discourse units, assign RST/PDTB
  relations and compare entity-grid coherence rankings.
- **9.15 Conversation & Frame-Based Dialogue** - Annotate dialogue acts,
  initiative and grounding; update frame slots and dialogue state turn by
  turn.

### Part 10 - Robotics

- **10.1 Robots, Sensors & Localisation** - Combine sensor observations and
  motion on a small map; visualize localisation and SLAM uncertainty.
- **10.2 Motion Planning & Control** - Compare visibility graphs,
  decomposition and RRT planning, then tune P/PD/PID tracking and an LQR
  controller.
- **10.3 Robot Learning & Humans with Robots** - Compare model-based learning,
  demonstrations and human feedback on a shared robot task; inspect
  coordination and preference trade-offs.

### Part 11 - AI Engineering

- **11.1 From Foundation Models to Products: Use Cases & Planning** - Triage
  product scenarios by capability, workflow fit, data readiness and risk;
  turn a use case into a scoped plan.
- **11.2 The AI Engineering Stack, Model Selection & Build vs Buy** - Walk a
  model-selection decision tree across API/open models, constraints, cost and
  build-versus-buy choices.
- **11.3 Evaluating AI Systems: Criteria & an Evaluation Pipeline** - Design
  an evaluation set, choose criteria and benchmarks, and trace component and
  system-level measurements.
- **11.4 Production Architecture: Guardrails, Routers, Gateways & Observability** -
  Assemble a request path with input/output guardrails, model routing,
  gateway policies and observable failure modes.
- **11.5 User Feedback & the Data Flywheel** - Design feedback prompts,
  inspect response and selection biases, and trace an example from user
  signal to reviewed training data.

### Part 12 - AI & Society

- **12.1 Bias & Harms in Language Technology** - Audit examples across
  classification, embeddings and translation; compare harm pathways and
  mitigation limits.
- **12.2 Ethics & Safety of AI** - Use structured case analyses to weigh
  benefits, harms, privacy, surveillance, weapons and effects on work.
- **12.3 Philosophy & the Future of AI** - Compare arguments about
  intelligence, measurement, the Chinese Room and consciousness without
  treating any single test as a settled answer.
