export const ORIGIN = "https://blog.sautilink.com";
export const NEWSROOM_NAME = "SautiLink Newsroom";
export const NEWSROOM_DESCRIPTION = "Official SautiLink news, app and web product updates, and step-by-step guides in English and Kiswahili.";
export const DEFAULT_SHARE_IMAGE = ["/art/covers/newsroom.jpg", "A journalist working at a desk with a laptop and notebook"];
const logo = "https://sautilink.com/logo.png";

export function languageAlternates({ en, sw }) {
  return [["en", en], ["sw", sw], ["x-default", en]].filter(([, path]) => path);
}

export function articleDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return undefined;
  return Number.isFinite(Date.parse(value)) ? value : undefined;
}

export function structuredData({ path, title, description, language, socials, post, image, parents, pageType }) {
  const url = ORIGIN + path;
  const organization = {
    "@type": "Organization",
    "@id": "https://sautilink.com/#organization",
    name: "SautiLink Corporation",
    alternateName: "SautiLink",
    url: "https://sautilink.com/",
    logo: { "@type": "ImageObject", url: logo },
    sameAs: socials,
  };
  const publisher = { "@id": organization["@id"] };
  const site = {
    "@type": "WebSite",
    "@id": ORIGIN + "/#website",
    url: ORIGIN + "/",
    name: NEWSROOM_NAME,
    description: NEWSROOM_DESCRIPTION,
    publisher,
    inLanguage: ["en", "sw"],
  };
  const page = {
    "@type": pageType,
    "@id": url + "#page",
    url,
    name: title,
    description,
    inLanguage: language,
    isPartOf: { "@id": site["@id"] },
  };
  const graph = [organization, site, page];
  if (parents.length) {
    const breadcrumb = {
      "@type": "BreadcrumbList",
      "@id": url + "#breadcrumbs",
      itemListElement: [...parents, [title, path]].map(([name, link], index) => ({
        "@type": "ListItem",
        position: index + 1,
        name,
        item: ORIGIN + link,
      })),
    };
    page.breadcrumb = { "@id": breadcrumb["@id"] };
    graph.push(breadcrumb);
  }
  if (post) {
    const datePublished = articleDate(post.iso);
    const dateModified = articleDate(post.modified_at);
    const article = {
      "@type": post.type === "UPDATE" ? "NewsArticle" : "BlogPosting",
      "@id": url + "#article",
      url,
      headline: post.title,
      description: post.desc,
      mainEntityOfPage: { "@id": page["@id"] },
      image: [ORIGIN + image[0]],
      author: publisher,
      publisher,
      articleSection: post.category,
      inLanguage: language,
      keywords: post.tags?.length ? post.tags.join(", ") : undefined,
      datePublished,
      dateModified,
    };
    page.mainEntity = { "@id": article["@id"] };
    graph.push(article);
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

export const xml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
})[character]);

const sitemapNamespace = "http://www.sitemaps.org/schemas/sitemap/0.9";

export function sitemapIndex(paths) {
  return '<sitemapindex xmlns="' + sitemapNamespace + '">' + paths.map(path =>
    '<sitemap><loc>' + xml(ORIGIN + path) + '</loc></sitemap>'
  ).join("") + '</sitemapindex>';
}

export function sitemapUrlSet(entries) {
  const namespaces = 'xmlns="' + sitemapNamespace + '" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"';
  return '<urlset ' + namespaces + '>' + entries.map(({ path, modified, alternates, image }) =>
    '<url><loc>' + xml(ORIGIN + path) + '</loc>'
    + (modified ? '<lastmod>' + xml(modified) + '</lastmod>' : "")
    + (alternates ? languageAlternates(alternates).map(([code, link]) =>
      '<xhtml:link rel="alternate" hreflang="' + code + '" href="' + xml(ORIGIN + link) + '"/>'
    ).join("") : "")
    + (image ? '<image:image><image:loc>' + xml(ORIGIN + image) + '</image:loc></image:image>' : "")
    + '</url>'
  ).join("") + '</urlset>';
}

export function sitemapResponse(body) {
  return new Response('<?xml version="1.0" encoding="UTF-8"?>' + body, { headers: {
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": "public, max-age=60, s-maxage=300",
    "X-Content-Type-Options": "nosniff",
  } });
}

export const robots = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /studio",
  "Disallow: /api/",
  "",
  "Sitemap: " + ORIGIN + "/sitemap.xml",
  "",
].join("\n");
