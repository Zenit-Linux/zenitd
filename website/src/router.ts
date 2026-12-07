export type Route =
  | { page: "home" }
  | { page: "docs"; doc: string | null; anchor: string | null }
  | { page: "reference"; query: string | null }
  | { page: "cli"; command: string | null }
  | { page: "examples"; example: string | null }
  | { page: "status" };

/** `#/docs/units#sekcja`, `#/reference/Restart`, `#/cli/verify`, `#/examples/backup`, `#/status`; nieznane → home. */
export function parseRoute(hash: string): Route {
  const h = hash.replace(/^#\/?/, "");
  const [pathPart = "", anchor = null] = h.split("#", 2) as [string, string?];
  const seg = pathPart.split("/").filter((s) => s !== "").map((s) => decodeURIComponent(s));
  switch (seg[0]) {
    case "docs": return { page: "docs", doc: seg[1] ?? null, anchor: anchor ?? null };
    case "reference": return { page: "reference", query: seg[1] ?? null };
    case "cli": return { page: "cli", command: seg[1] ?? null };
    case "examples": return { page: "examples", example: seg[1] ?? null };
    case "status": return { page: "status" };
    default: return { page: "home" };
  }
}

export function href(r: Route): string {
  switch (r.page) {
    case "home": return "#/";
    case "docs": return `#/docs${r.doc ? "/" + encodeURIComponent(r.doc) : ""}${r.anchor ? "#" + r.anchor : ""}`;
    case "reference": return `#/reference${r.query ? "/" + encodeURIComponent(r.query) : ""}`;
    case "cli": return `#/cli${r.command ? "/" + encodeURIComponent(r.command) : ""}`;
    case "examples": return `#/examples${r.example ? "/" + encodeURIComponent(r.example) : ""}`;
    case "status": return "#/status";
  }
}
