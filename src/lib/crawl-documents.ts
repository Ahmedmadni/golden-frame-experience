// The current published custom domain is not confirmed. Use this request's
// origin, not a hard-coded guessed host. Routes below actually exist.
const pages = [
  ["/", "weekly", "1.0"],
  ["/portfolio", "weekly", "0.9"],
  ["/book", "monthly", "0.8"],
  ["/pricing", "monthly", "0.8"],
  ["/poses", "monthly", "0.7"],
] as const;

function xmlEscape(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]!);
}

export function crawlDocument(request: Request): Response | null {
  const url = new URL(request.url);
  if (url.pathname !== "/robots.txt" && url.pathname !== "/sitemap.xml") return null;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const sitemap = url.pathname === "/sitemap.xml";
  const content = sitemap
    ? '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      pages.map(([path, frequency, priority]) => `  <url><loc>${xmlEscape(new URL(path, url.origin).href)}</loc><changefreq>${frequency}</changefreq><priority>${priority}</priority></url>`).join("\n") + "\n</urlset>\n"
    : `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my-bookings\nDisallow: /auth\n\nSitemap: ${new URL("/sitemap.xml", url.origin).href}\n`;
  return new Response(request.method === "HEAD" ? null : content, {
    headers: { "Content-Type": sitemap ? "application/xml; charset=utf-8" : "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
