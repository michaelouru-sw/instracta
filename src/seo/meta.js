// One source of truth for search and AI-readable metadata. Used by the browser (to update the head
// when people navigate) and by the build (to write each page's head and structured data into HTML).
import { papers, bySlug, PUBLISHER, doiUrl } from "@/content/papers";
import { WORK } from "@/content/work";
import { THEME_FAQ } from "@/content/themeFaq";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/site";

export const SITE = "https://www.instracta.com";
export const BRAND = "Instracta";
export const OG_IMAGE = `${SITE}/og.png`;
const LINKEDIN = "https://www.linkedin.com/company/instracta";
const FOUNDER = { "@type": "Person", name: "Michael Ouru", jobTitle: "Founder and CEO", url: "https://www.linkedin.com/in/michaelouru" };

export const ORG = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "Instracta eLearning Solutions",
  alternateName: BRAND,
  url: `${SITE}/`,
  logo: `${SITE}/instracta-logo.png`,
  description: "Instracta designs, builds and evaluates learning that shows its results: eLearning courses, Moodle and LMS services, learning analytics, and its own tools, Instracta Author and the Instracta Moodle theme.",
  email: CONTACT_EMAIL,
  telephone: CONTACT_PHONE.replace(/\s/g, ""),
  foundingDate: "2024",
  founder: FOUNDER,
  address: { "@type": "PostalAddress", streetAddress: "Eagle House, Ndemi Road, Kilimani", addressLocality: "Nairobi", addressCountry: "KE" },
  areaServed: ["Kenya", "Africa", "Worldwide"],
  knowsAbout: ["eLearning", "Instructional design", "Moodle", "Learning management systems", "SCORM", "xAPI", "Learning analytics", "Universal Design for Learning", "Digital learning in Africa"],
  sameAs: [LINKEDIN],
};
const WEBSITE = { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: BRAND, publisher: { "@id": `${SITE}/#organization` }, inLanguage: "en" };
const crumbs = (items) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}` })) });
const page = (type, path, name, description) => ({ "@context": "https://schema.org", "@type": type, url: `${SITE}${path}`, name, description, isPartOf: { "@id": `${SITE}/#website` }, about: { "@id": `${SITE}/#organization` }, inLanguage: "en" });

const AUTHOR_APP = {
  "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Instracta Author",
  applicationCategory: "EducationalApplication", operatingSystem: "macOS, Windows", url: `${SITE}/author`,
  description: "Build interactive eLearning in a PowerPoint-style ribbon, then publish to SCORM, xAPI, cmi5 or HTML5. The free edition never expires.",
  publisher: { "@id": `${SITE}/#organization` },
  offers: [["Free edition", "0"], ["Pro", "99"], ["Team", "399"], ["Institution", "1999"]].map(([name, price]) => ({ "@type": "Offer", name, price, priceCurrency: "USD", url: `${SITE}/author#pricing` })),
};
const SERVICE_NAMES = ["Course design and development", "Moodle and LMS", "Training of trainers", "Learning analytics and retention", "Research and evaluation"];
const SERVICES_LD = { "@context": "https://schema.org", "@type": "ItemList", name: "Instracta services", itemListElement: SERVICE_NAMES.map((n, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Service", name: n, provider: { "@id": `${SITE}/#organization` }, areaServed: "Worldwide" } })) };
const THEME_APP = { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Instracta Theme for Moodle", applicationCategory: "EducationalApplication", operatingSystem: "Moodle 5.0 and later", url: `${SITE}/theme`, description: "A clean, accessible theme for Moodle 5. Free in return for your email, released under the GPL.", publisher: { "@id": `${SITE}/#organization` }, offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url: `${SITE}/theme` } };
const FAQ_LD = (faq) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });

// Static pages: [path, title, description, schema type, extra structured data]
const STATIC = [
  ["/", "Instracta | eLearning design, Moodle and course authoring, Nairobi", "Instracta designs, builds and evaluates learning that shows its results: eLearning courses, Moodle services, learning analytics and our own tools. Nairobi, Kenya.", "WebPage", [WEBSITE, ORG]],
  ["/about", "About Instracta | What we stand for", "Instracta stands for access, evidence and local capability in learning. Learn how we work and what we commit to, from our base in Nairobi, Kenya.", "AboutPage", []],
  ["/initiatives", "Instracta Initiatives | Free skills for young Kenyans", "Instracta Reach offers free AI and digital skills to young Kenyans, funded by sponsors and reported openly.", "WebPage", []],
  ["/products", "Instracta Products | Author, Moodle theme and plugins", "Instracta builds its own learning tools: Instracta Author for courses, a free Moodle theme, and Moodle plugins for course quality and learner retention.", "CollectionPage", []],
  ["/author", "Instracta Author | Interactive eLearning authoring for Mac and Windows", "Build interactive courses in a PowerPoint-style ribbon and publish to SCORM, xAPI, cmi5 or HTML5. The free edition never expires. Plans from $99.", "WebPage", [AUTHOR_APP]],
  ["/services", "eLearning and Moodle Services | Instracta", "Course design, Moodle and LMS set-up, training of trainers, learning analytics and evaluation for institutions and NGOs, with our own tools included.", "WebPage", [SERVICES_LD]],
  ["/work", "Sample Work | Instracta eLearning case studies", "Our team's work for Oxfam Novib, UNICEF Eswatini, CTBTO and others: eLearning modules, platforms and Moodle projects, each marked with whose work it was.", "CollectionPage", []],
  ["/funders", "For Funders | Sponsor learning that reports its results", "Fund free skills programmes with clear goals, an annual impact report and plain accounting of how money was spent.", "WebPage", []],
  ["/research", "Instracta Research Papers | Access, Evidence and Local", "Open working papers on digital learning in Kenya and Sub-Saharan Africa: conditions of access, evidence of learning and local capability.", "CollectionPage", []],
  ["/theme", "Free Instracta Theme for Moodle 5 | Download", "A clean, accessible Moodle 5 theme with readable layouts, six course layouts, a home page builder and analytics. Free, in return for your email.", "WebPage", [THEME_APP, FAQ_LD(THEME_FAQ)]],
  ["/commitments", "Our Commitments | Instracta", "What Instracta promises on social impact, accessibility and inclusion, learning and growth, and accountability, and how you can check.", "WebPage", []],
  ["/privacy", "Privacy Policy | Instracta", "How Instracta collects, uses and protects personal data, and the choices you have.", "WebPage", []],
  ["/terms", "Terms of Use | Instracta", "Terms for using instracta.com, Instracta Author licences and the free Instracta theme.", "WebPage", []],
  ["/refunds", "Refund Policy | Instracta", "14-day refunds on Instracta Author licences, how renewals and refunds work.", "WebPage", []],
  ["/help/connect-claude", "Connect Instracta Author to Claude | Help", "Step-by-step: connect Instracta Author to Claude Desktop or Claude Code on Windows and Mac, with fixes for common problems.", "WebPage", []],
  ["/experts", "Join the Instracta expert network | Donor programmes", "Senior experts in learning, research and evaluation, and sector specialists: write the parts you lead in our bids and deliver them when we win. Paid at your quoted rate.", "WebPage", []],
  ["/partners", "Partner with Instracta on a bid | Learning and LMS partner", "Bid with a learning partner: course design and delivery, Moodle and LMS, and vetted key experts, from a Nairobi team.", "WebPage", []],
  ["/contact", "Contact Instracta | Nairobi, Kenya", `Talk to Instracta about eLearning, Moodle, funding or partnerships. Email ${CONTACT_EMAIL} or use the form. Eagle House, Ndemi Road, Kilimani, Nairobi.`, "ContactPage", []],
];
const NAMES = { "/about": "About", "/initiatives": "Initiatives", "/products": "Products", "/author": "Instracta Author", "/services": "Services", "/work": "Sample work", "/funders": "For funders", "/research": "Research", "/theme": "Free Moodle theme", "/commitments": "Commitments", "/contact": "Contact", "/privacy": "Privacy", "/terms": "Terms", "/refunds": "Refunds", "/help/connect-claude": "Connect to Claude", "/experts": "Expert network", "/partners": "Partner with us" };

const paperMeta = (p) => {
  const path = `/research/${p.slug}`;
  return [path, `${p.title} | Instracta Research Paper No. ${p.number}`, `${p.abstract.slice(0, 200).replace(/\s+\S*$/, "")}…`, "ScholarlyArticle", [
    { "@context": "https://schema.org", "@type": "ScholarlyArticle", headline: p.title, alternativeHeadline: p.subtitle, abstract: p.abstract, author: { "@id": `${SITE}/#organization` }, publisher: { "@id": `${SITE}/#organization` }, datePublished: "2026-10", keywords: p.keywords.join(", "), isAccessibleForFree: true, url: `${SITE}${path}`, inLanguage: "en", ...(p.doi ? { identifier: { "@type": "PropertyValue", propertyID: "DOI", value: p.doi }, sameAs: doiUrl(p) } : {}), isPartOf: { "@type": "Periodical", name: "Instracta Research Papers" } },
    crumbs([["Home", "/"], ["Research", "/research"], [p.title, path]])]];
};
const workMeta = (w) => {
  const path = `/work/${w.slug}`;
  return [path, `${w.title} for ${w.client} | Instracta case study`, w.summary, "Article", [
    { "@context": "https://schema.org", "@type": "Article", headline: `${w.title} for ${w.client}`, description: w.summary, datePublished: String(w.year), author: { "@id": `${SITE}/#organization` }, publisher: { "@id": `${SITE}/#organization` }, mainEntityOfPage: `${SITE}${path}`, image: w.image?.src ? `${SITE}${w.image.src}` : OG_IMAGE },
    crumbs([["Home", "/"], ["Sample work", "/work"], [w.title, path]])]];
};

// Every indexable page.
export const PAGES = [...STATIC, ...papers.map(paperMeta), ...WORK.map(workMeta)].map(([path, title, description, type, extra]) => ({
  path, title, description, type,
  jsonld: [
    ...(path === "/" ? [] : [ORG && { "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE}/#organization`, name: ORG.name, url: `${SITE}/` }]),
    ...(extra.some((x) => x["@type"] === "BreadcrumbList") || path === "/" ? [] : [crumbs([["Home", "/"], [NAMES[path] || title, path]])]),
    path.startsWith("/research/") || path.startsWith("/work/") ? null : page(type, path, title, description),
    ...extra,
  ].filter(Boolean),
}));

export const DEFAULT = { title: "Instracta | Learning that shows its results", description: "Learning programmes and tools that track what changes. Based in Nairobi, Kenya." };
export const metaFor = (pathname) => {
  const p = pathname.replace(/\/+$/, "") || "/";
  const hit = PAGES.find((x) => x.path === p);
  if (hit) return { ...hit, canonical: `${SITE}${hit.path === "/" ? "/" : hit.path}`, index: true };
  return { ...DEFAULT, canonical: null, index: false, jsonld: [] };
};
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
