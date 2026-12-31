export type HistoryMutationMode = "push" | "replace";

export interface ManagedHistoryState extends Record<string, unknown> {
	source?: string;
	url?: string;
	index?: number;
	random?: number;
	inPageNav?: boolean;
	scrollKey?: string;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getMergedHistoryState(
	extraState?: Record<string, unknown>,
	options?: { inPageNav?: boolean },
): ManagedHistoryState {
	const current = isPlainRecord(window.history.state)
		? window.history.state
		: {};
	const next: ManagedHistoryState = {
		...current,
		...(extraState ?? {}),
	};
	if (options?.inPageNav) {
		next.inPageNav = true;
	}
	return next;
}

export function updateHistoryQueryState(
	mode: HistoryMutationMode,
	targetUrl: string | URL,
	extraState?: Record<string, unknown>,
): void {
	const resolved =
		targetUrl instanceof URL
			? `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`
			: String(targetUrl);
	const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
	if (mode === "push" && resolved === current) {
		return;
	}
	const nextState = getMergedHistoryState(extraState, {
		inPageNav: mode === "push",
	});
	if (mode === "push") {
		window.history.pushState(nextState, "", resolved);
	} else {
		window.history.replaceState(nextState, "", resolved);
	}
}
