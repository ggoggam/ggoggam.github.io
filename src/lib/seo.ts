import type { PostMeta } from "@/lib/posts";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const HOME_TITLE = `${SITE_NAME} — notes on software engineering and machine learning`;
// 1200×630 card shown when a page is shared. Posts can set `image:` in their
// frontmatter (a site path like /asset/foo.png) to use their own.
const DEFAULT_IMAGE = "/og-default.png";

export const AUTHOR = { "@type": "Person", name: SITE_NAME, url: `${SITE_URL}/about/` };

/**
 * The address GitHub Pages actually serves a page at. It stores each page as
 * <path>/index.html and 301s the slashless form, so a canonical, sitemap entry
 * or link without the slash points at a redirect. Files (anything with an
 * extension) and fragments-only hrefs are left alone.
 */
export function withTrailingSlash(href: string): string {
  const match = href.match(/^([^?#]*)(.*)$/);
  const [pathname, rest] = match ? [match[1], match[2]] : [href, ""];
  if (!pathname || pathname.endsWith("/") || /\.[a-z0-9]+$/i.test(pathname)) return href;
  return `${pathname}/${rest}`;
}

type PageSeo = {
  /** Omitted on the home page, which has a title of its own. */
  title?: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: string;
  /** schema.org objects, written as JSON-LD. */
  schema?: object[];
  meta?: { property: string; content: string }[];
};

/** A route's head(): everything a crawler or a share card reads about a page. */
export function seo({
  title,
  description,
  path,
  type = "website",
  image,
  schema = [],
  meta = [],
}: PageSeo) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : HOME_TITLE;
  const url = `${SITE_URL}${withTrailingSlash(path)}`;
  const imageUrl = `${SITE_URL}${image ?? DEFAULT_IMAGE}`;

  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:type", content: type },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:image", content: imageUrl },
      ...(image
        ? []
        : [
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
          ]),
      { property: "og:image:alt", content: fullTitle },
      ...meta,
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: fullTitle },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: imageUrl },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: schema.map((data) => ({
      type: "application/ld+json",
      // "</" would end the block early; escape it.
      children: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(
        /</g,
        "\\u003c"
      ),
    })),
  };
}

export function postSeo(post: PostMeta) {
  const url = `${SITE_URL}${withTrailingSlash(post.url)}`;
  const updated = post.updated ?? post.date;
  const crumbs = [
    { name: SITE_NAME, item: `${SITE_URL}/` },
    { name: post.type === "til" ? "TIL" : "Blog", item: `${SITE_URL}/${post.type}/` },
    { name: post.title, item: url },
  ];

  return seo({
    title: post.title,
    description: post.excerpt,
    path: post.url,
    type: "article",
    image: post.image,
    meta: [
      { property: "article:published_time", content: post.date },
      ...(post.updated ? [{ property: "article:modified_time", content: updated }] : []),
    ],
    schema: [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        url,
        mainEntityOfPage: url,
        image: `${SITE_URL}${post.image ?? DEFAULT_IMAGE}`,
        datePublished: post.date,
        dateModified: updated,
        inLanguage: "en",
        keywords: post.tags.join(", ") || undefined,
        author: AUTHOR,
        publisher: AUTHOR,
        isPartOf: { "@type": "Blog", name: SITE_NAME, url: `${SITE_URL}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((crumb, i) => ({
          "@type": "ListItem",
          position: i + 1,
          ...crumb,
        })),
      },
    ],
  });
}
