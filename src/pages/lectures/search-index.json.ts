import { buildLibraryCatalogPayload } from "../../lib/lectures-library";

export function GET() {
	const payload = buildLibraryCatalogPayload();
	return new Response(JSON.stringify(payload), {
		headers: {
			"Content-Type": "application/json; charset=utf-8",
		},
	});
}
