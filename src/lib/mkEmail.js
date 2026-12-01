// Email rendering shared by the admin preview (browser) and the sender (server).
// Pure functions, no dependencies. Blocks are the friendly editor; "html" mode is raw HTML.

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// {{first_name}} or {{first_name|there}} (fallback). Values are HTML-escaped.
export function merge(str, vars, { raw = false } = {}) {
  return String(str ?? "").replace(/\{\{\s*([a-z_]+)\s*(?:\|\s*([^}]*?))?\s*\}\}/gi, (_, k, fb) => {
    const v = vars[k.toLowerCase()];
    const out = v != null && v !== "" ? v : fb ?? "";
    return raw ? String(out) : esc(out);
  });
}

export const BLOCK_TYPES = [
  { type: "heading", label: "Heading", def: { text: "Your headline", size: "l" } },
  { type: "text", label: "Text", def: { text: "Write your message here. Use {{first_name|there}} to personalise." } },
  { type: "button", label: "Button", def: { label: "Learn more", url: "https://instracta.vercel.app" } },
  { type: "image", label: "Image", def: { src: "", alt: "", url: "" } },
  { type: "coupon", label: "Coupon", def: { code: "WELCOME10", note: "Use this code at checkout" } },
  { type: "divider", label: "Divider", def: {} },
  { type: "spacer", label: "Spacer", def: {} },
];

const para = (t, vars) => esc(t).split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2b2b2e">${p.replace(/\n/g, "<br>")}</p>`).join("");

function blockHtml(b, brand, vars) {
  const m = (t) => merge(t, vars);
  switch (b.type) {
    case "heading": {
      const px = b.size === "m" ? 22 : b.size === "s" ? 18 : 28;
      return `<h1 style="margin:0 0 16px;font-size:${px}px;line-height:1.25;font-weight:700;color:${brand.color}">${m(b.text)}</h1>`;
    }
    case "text": return merge(para(b.text, {}), vars);
    case "button":
      return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px"><tr><td style="border-radius:999px;background:${brand.color}"><a href="${esc(merge(b.url, vars, { raw: true }))}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none">${m(b.label)}</a></td></tr></table>`;
    case "image": {
      if (!b.src) return "";
      const img = `<img src="${esc(b.src)}" alt="${esc(b.alt)}" width="520" style="display:block;width:100%;max-width:520px;height:auto;border-radius:12px;border:0">`;
      return `<div style="margin:0 0 20px">${b.url ? `<a href="${esc(b.url)}">${img}</a>` : img}</div>`;
    }
    case "coupon":
      return `<div style="margin:8px 0 20px;padding:20px;border:2px dashed ${brand.accent};border-radius:14px;text-align:center;background:#fffaf4"><div style="font-size:13px;color:#6e6e73;margin-bottom:6px">${m(b.note)}</div><div style="font-size:28px;font-weight:800;letter-spacing:3px;color:${brand.color}">${esc(b.code)}</div></div>`;
    case "divider": return `<hr style="border:0;border-top:1px solid #e5e5ea;margin:24px 0">`;
    case "spacer": return `<div style="height:24px;line-height:24px">&nbsp;</div>`;
    default: return "";
  }
}

export function blocksToText(blocks, vars) {
  return blocks.map((b) => {
    if (b.type === "heading" || b.type === "text") return merge(b.text, vars, { raw: true });
    if (b.type === "button") return `${merge(b.label, vars, { raw: true })}: ${merge(b.url, vars, { raw: true })}`;
    if (b.type === "coupon") return `${b.note}: ${b.code}`;
    return "";
  }).filter(Boolean).join("\n\n");
}

// vars: first_name,last_name,email,unsubscribe_url ... ; opts.footer: {address}; opts.rewrite(url)->url; opts.pixel
export function renderEmail(c, vars, opts = {}) {
  const brand = { color: "#1A2B4A", accent: "#D4A574", logo: "", ...(opts.brand || {}) };
  const v = { first_name: "", last_name: "", email: "", ...vars };
  const unsub = v.unsubscribe_url || "#";
  let inner;
  if (c.mode === "html") inner = merge(c.html || "", v);
  else inner = (c.blocks || []).map((b) => blockHtml(b, brand, v)).join("\n");

  const footer = `<div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e5ea;font-size:12px;line-height:1.6;color:#86868b;text-align:center">
    ${esc(opts.address || "")}<br><a href="${esc(unsub)}" style="color:#86868b;text-decoration:underline">Unsubscribe</a></div>`;
  const pre = c.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(merge(c.preheader, v, { raw: true }))}</div>` : "";
  const logo = brand.logo ? `<div style="padding:0 0 24px"><img src="${esc(brand.logo)}" alt="" height="32" style="height:32px;width:auto;border:0"></div>` : "";
  let html = c.mode === "html" && /<html[\s>]/i.test(inner)
    ? inner.replace(/<\/body>/i, `${footer}</body>`)
    : `<!doctype html><html><body style="margin:0;padding:0;background:#f5f5f7">${pre}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:20px"><tr><td style="padding:36px 40px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">${logo}${inner}${footer}</td></tr></table></td></tr></table>${opts.pixel || ""}</body></html>`;
  if (c.mode === "html" && /<html[\s>]/i.test(inner) && opts.pixel) html = html.replace(/<\/body>/i, `${opts.pixel}</body>`);
  if (opts.rewrite) {
    html = html.replace(/href="(https?:\/\/[^"]+)"/gi, (m, u) => {
      const url = u.replace(/&amp;/g, "&");
      if (url === unsub || /mk-track/.test(url)) return m;
      return `href="${esc(opts.rewrite(url))}"`;
    });
  }
  const text = (c.mode === "html" ? String(inner).replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim() : blocksToText(c.blocks || [], v))
    + `\n\n--\n${opts.address || ""}\nUnsubscribe: ${unsub}`;
  return { html, text };
}
