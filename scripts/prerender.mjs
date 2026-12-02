// After `vite build` and `vite build --config vite.ssr.config.js`: writes one HTML file per public page
// into dist/, with the page's own title, description, canonical, social tags, structured data and
// visible content, plus sitemap.xml.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dist = path.resolve("dist");
const ssrDir = path.resolve("dist-ssr");
const { render } = await import(pathToFileURL(path.join(ssrDir, "entry-server.js")).href);
const { PAGES, SITE, OG_IMAGE, esc } = await import(pathToFileURL(path.join(ssrDir, "seo.js")).href);

let template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const strip = (re) => { template = template.replace(re, ""); };
strip(/<title>[\s\S]*?<\/title>\s*/i);
strip(/<meta[^>]+name=["'](description|robots)["'][^>]*>\s*/gi);
strip(/<meta[^>]+property=["']og:[a-z:_]+["'][^>]*>\s*/gi);
strip(/<meta[^>]+name=["']twitter:[a-z:_]+["'][^>]*>\s*/gi);
strip(/<link[^>]+rel=["']canonical["'][^>]*>\s*/gi);

const url = (p) => `${SITE}${p.path === "/" ? "/" : p.path}`;
const headFor = (p) => [
  `<title>${esc(p.title)}</title>`,
  `<meta name="description" content="${esc(p.description)}" />`,
  `<meta name="robots" content="index, follow, max-image-preview:large" />`,
  `<link rel="canonical" href="${url(p)}" />`,
  `<meta property="og:type" content="website" />`,
  `<meta property="og:site_name" content="Instracta" />`,
  `<meta property="og:title" content="${esc(p.title)}" />`,
  `<meta property="og:description" content="${esc(p.description)}" />`,
  `<meta property="og:url" content="${url(p)}" />`,
  `<meta property="og:image" content="${OG_IMAGE}" />`,
  `<meta name="twitter:card" content="summary_large_image" />`,
  `<meta name="twitter:title" content="${esc(p.title)}" />`,
  `<meta name="twitter:description" content="${esc(p.description)}" />`,
  `<meta name="twitter:image" content="${OG_IMAGE}" />`,
  ...p.jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
].join("\n    ");

let ok = 0, fallback = 0;
for (const p of PAGES) {
  let html = "";
  try { html = render(p.path); ok++; } catch (e) { fallback++; console.warn(`  SSR failed for ${p.path}: ${e.message}`); }
  let out = template.replace("</head>", () => `    ${headFor(p)}\n  </head>`);
  out = out.replace(/<div id="root"><\/div>/, () => `<div id="root">${html}</div>`);
  const file = p.path === "/" ? path.join(dist, "index.html") : path.join(dist, p.path, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out);
}

const today = new Date().toISOString().slice(0, 10);
const urls = PAGES.map((p) => `  <url><loc>${url(p)}</loc><lastmod>${today}</lastmod></url>`).join("\n");
fs.writeFileSync(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`prerendered ${PAGES.length} pages (${ok} with content, ${fallback} head-only) + sitemap.xml`);
