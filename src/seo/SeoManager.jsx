import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { metaFor, OG_IMAGE } from "@/seo/meta";
import { captureAttribution } from "@/lib/attribution";

function set(selector, attr, key, value) {
  let el = document.head.querySelector(selector);
  if (!el) { el = document.createElement(selector.startsWith("link") ? "link" : "meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute(selector.startsWith("link") ? "href" : "content", value);
}

// Keeps the title, description, canonical and social tags right when people move between pages.
// (Crawlers read the same values from the pre-built HTML.)
export default function SeoManager() {
  const { pathname } = useLocation();
  useEffect(() => { captureAttribution(); }, []);
  useEffect(() => {
    if (pathname.startsWith("/research/") && pathname.endsWith("/print")) return;
    const m = metaFor(pathname);
    if (pathname.startsWith("/research/") && m.index) return; // paper pages set their own scholar tags
    document.title = m.title;
    set('meta[name="description"]', "name", "description", m.description);
    set('meta[property="og:title"]', "property", "og:title", m.title);
    set('meta[property="og:description"]', "property", "og:description", m.description);
    set('meta[name="twitter:title"]', "name", "twitter:title", m.title);
    set('meta[name="twitter:description"]', "name", "twitter:description", m.description);
    set('meta[name="robots"]', "name", "robots", m.index ? "index, follow, max-image-preview:large" : "noindex, nofollow");
    if (m.canonical) { set('link[rel="canonical"]', "rel", "canonical", m.canonical); set('meta[property="og:url"]', "property", "og:url", m.canonical); }
    else document.head.querySelector('link[rel="canonical"]')?.remove();
    set('meta[property="og:image"]', "property", "og:image", OG_IMAGE);
  }, [pathname]);
  return null;
}
