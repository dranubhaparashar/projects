export type BookIconKey =
	| "matrix"
	| "scatter"
	| "layers"
	| "orbit"
	| "tokens"
	| "nodes"
	| "dice"
	| "tree"
	| "wave"
	| "syntax"
	| "arm"
	| "server"
	| "balance"
	| "patch"
	| "prism"
	| "signal"
	| "graph"
	| "contour"
	| "causal"
	| "embodied"
	| "chip"
	| "pipeline"
	| "branch"
	| "shield"
	| "helix"
	| "quantum"
	| "flywheel";

// Crisp 32x32 monochrome architectural emblems (stroke="currentColor") for book covers
export const BOOK_ICON_SVG: Record<BookIconKey, string> = {
	matrix:
		'<path d="M8 5H5v22h3M24 5h3v22h-3"/><circle cx="11.5" cy="11.5" r="1.5" fill="currentColor" stroke="none"/><circle cx="20.5" cy="11.5" r="1.5" fill="currentColor" stroke="none"/><circle cx="11.5" cy="20.5" r="1.5" fill="currentColor" stroke="none"/><path d="M18.5 20.5h4"/>',
	scatter:
		'<path d="M5 6v20h21"/><path d="M7 22L25 8" stroke-dasharray="2.5 2.5"/><circle cx="11" cy="15" r="1.8"/><circle cx="17" cy="18" r="1.8"/><circle cx="21" cy="10" r="1.8"/>',
	layers:
		'<polygon points="16,5 27,10.5 16,16 5,10.5"/><path d="M5 16l11 5.5L27 16M5 21.5L16 27l11-5.5"/>',
	orbit:
		'<circle cx="16" cy="16" r="3"/><path d="M25 11a10.5 10.5 0 0 0-17.5-1.5M7 21a10.5 10.5 0 0 0 17.5 1.5"/><path d="M22.5 6.5L25 11l-4.5 1M9.5 25.5L7 21l4.5-1"/>',
	tokens:
		'<rect x="5" y="7" width="8" height="5" rx="1.5"/><rect x="19" y="7" width="8" height="5" rx="1.5"/><rect x="12" y="20" width="8" height="5" rx="1.5"/><path d="M9 12c0 5 7 4 7 8M23 12c0 5-7 4-7 8"/>',
	nodes:
		'<circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="22" r="2.5"/><circle cx="24" cy="22" r="2.5"/><path d="M14.3 10L9.5 19.8M17.7 10l4.8 9.8M10.5 22h11"/>',
	dice:
		'<path d="M6 23c2.5 0 4.5-13 10-13s7.5 13 10 13"/><path d="M4 25h24" stroke-dasharray="2 2"/><path d="M16 7v18"/>',
	tree:
		'<circle cx="16" cy="7" r="2.2"/><circle cx="9" cy="16" r="2.2"/><circle cx="23" cy="16" r="2.2"/><circle cx="5.5" cy="25" r="2"/><circle cx="12.5" cy="25" r="2"/><circle cx="23" cy="25" r="2"/><path d="M14.5 8.7L10.3 14.2M17.5 8.7l4.2 5.5M8 18l-1.7 5M10 18l1.7 5M23 18.2V23"/>',
	wave:
		'<path d="M4 16h3l2.2-6 2.8 12 3-16 3 20 2.8-14 2.2 6H28"/>',
	syntax:
		'<path d="M6 21c3-7 9-7 12 0M14 21c3-9 9-9 12 0"/><circle cx="6" cy="23" r="1.5"/><circle cx="14" cy="23" r="1.5"/><circle cx="18" cy="23" r="1.5"/><circle cx="26" cy="23" r="1.5"/>',
	arm:
		'<rect x="6" y="24" width="12" height="3" rx="1"/><circle cx="12" cy="21" r="2"/><path d="M12.5 19L19 11M19 11l6 3"/><circle cx="19" cy="11" r="2"/><path d="M25 14l2-2M25 14l1 3"/>',
	server:
		'<rect x="5" y="6" width="22" height="6" rx="1.5"/><rect x="5" y="13" width="22" height="6" rx="1.5"/><rect x="5" y="20" width="22" height="6" rx="1.5"/><circle cx="9" cy="9" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="16" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="23" r="1" fill="currentColor" stroke="none"/>',
	balance:
		'<path d="M16 6v19M9 25h14M7 10h18"/><path d="M7 10l-3 7a3.2 3.2 0 0 0 6 0l-3-7zM25 10l-3 7a3.2 3.2 0 0 0 6 0l-3-7z"/>',
	patch:
		'<rect x="5" y="5" width="22" height="22" rx="2"/><path d="M12.3 5v22M19.7 5v22M5 12.3h22M5 19.7h22"/>',
	prism:
		'<polygon points="16,5 26,24 6,24"/><path d="M4 15l8-1M21 15l7-3M21 17l7 1M21 19l7 4"/>',
	signal:
		'<path d="M4 16c2-5 4-5 6 0s4 5 6 0 4-5 6 0 4 5 6 0"/><path d="M4 25h24" stroke-dasharray="2 2"/>',
	graph:
		'<circle cx="8" cy="10" r="2.3"/><circle cx="24" cy="9" r="2.3"/><circle cx="16" cy="16" r="2.3"/><circle cx="9" cy="24" r="2.3"/><circle cx="23" cy="23" r="2.3"/><path d="M10 11.4l4.2 3.2M22 10.6l-4.2 3.8M14.3 17.7l-3.8 4.6M17.8 17.5l3.6 3.8"/>',
	contour:
		'<ellipse cx="16" cy="16" rx="11" ry="7" transform="rotate(-20 16 16)"/><ellipse cx="16" cy="16" rx="6.5" ry="4" transform="rotate(-20 16 16)"/><circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none"/>',
	causal:
		'<circle cx="7" cy="9" r="2.2"/><circle cx="25" cy="9" r="2.2"/><circle cx="16" cy="23" r="2.2"/><path d="M9.5 9h12.5M20 6.5L22.5 9 20 11.5M8.5 11l6 9.8M23.5 11l-6 9.8"/>',
	embodied:
		'<rect x="10" y="6" width="12" height="9" rx="2"/><circle cx="13.5" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="18.5" cy="10.5" r="1" fill="currentColor" stroke="none"/><path d="M16 15v5M10 20h12M11 20v6M21 20v6"/>',
	chip:
		'<rect x="9" y="9" width="14" height="14" rx="2"/><path d="M13 5v4M19 5v4M13 23v4M19 23v4M5 13h4M5 19h4M23 13h4M23 19h4"/>',
	pipeline:
		'<rect x="4" y="12" width="6" height="8" rx="1.2"/><rect x="13" y="12" width="6" height="8" rx="1.2"/><rect x="22" y="12" width="6" height="8" rx="1.2"/><path d="M10 16h3M19 16h3"/>',
	branch:
		'<circle cx="7" cy="16" r="2.2"/><circle cx="16" cy="9" r="2.2"/><circle cx="16" cy="23" r="2.2"/><circle cx="25" cy="16" r="2.2"/><path d="M9.2 14.5l4.6-4M9.2 17.5l4.6 4M18.2 10.5l4.6 4M18.2 21.5l4.6-4"/>',
	shield:
		'<path d="M16 5l9 3.5V16c0 5.5-3.8 9.2-9 11-5.2-1.8-9-5.5-9-11V8.5L16 5z"/><path d="M12.5 16l2.5 2.5 4.8-5"/>',
	helix:
		'<path d="M9 5c0 6 14 6 14 11S9 21 9 27M23 5c0 6-14 6-14 11s14 5 14 11M11.5 9h9M11.5 23h9"/>',
	quantum:
		'<circle cx="16" cy="16" r="2.2" fill="currentColor" stroke="none"/><ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(35 16 16)"/><ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(-35 16 16)"/>',
	flywheel:
		'<circle cx="16" cy="16" r="9.5" stroke-dasharray="14 5"/><path d="M23.5 9l1.8 4.2-4.4-.5M8.5 23l-1.8-4.2 4.4.5"/><circle cx="16" cy="16" r="3"/>',
};
