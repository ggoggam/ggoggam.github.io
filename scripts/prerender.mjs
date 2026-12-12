/* global console */
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import yaml from "yaml";

const SITE_URL = "https://blog.ggoggam.dev";
const SITE_NAME = "꼬깜";
const HOME_TITLE = `${SITE_NAME} — notes on software engineering and machine learning`;
const AUTHOR = { "@type": "Person", name: SITE_NAME, url: `${SITE_URL}/about/` };
// 1200×630 card shown when a page is shared. Posts can set `image:` in their
// frontmatter (a site path like /asset/foo.png) to use their own.
const DEFAULT_IMAGE = "/og-default.png";
const DIST = "dist";
const SSR_ENTRY = path.resolve(".ssr-build/entry-server.js");

// SSR bundle built by `vite build --ssr src/entry-server.tsx --outDir .ssr-build`.
const { render } = await import(pathToFileURL(SSR_ENTRY).href);

function escapeAttr(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// GitHub Pages serves every page at <path>/index.html and 301s the slashless
// form, so canonicals, og:url and the sitemap all use the slashed address.
// Kept in step with withTrailingSlash() in src/lib/seo.ts.
function withSlash(routePath) {
  return routePath.endsWith("/") ? routePath : `${routePath}/`;
}

// Inside <script>, "</" would end the block early; escape it.
function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

const template = fs.readFileSync(path.join(DIST, "index.html"), "utf-8");

// KaTeX ships as its own async CSS chunk (src/lib/katex-css.ts) so only posts
// with `math: true` pay for it. Those pages need the <link> in their prerendered
// head as well, or the math paints unstyled until the chunk arrives.
const katexCss = fs
  .readdirSync(path.join(DIST, "assets"))
  .filter((f) => /^katex-css-.*\.css$/.test(f))
  .map((f) => `/assets/${f}`)[0];

async function createPage(
  routePath,
  { title, description, type = "website", math = false, date, updated, tags = [], image, schema }
) {
  const fullTitle = routePath === "/" ? HOME_TITLE : `${title} | ${SITE_NAME}`;
  const url = `${SITE_URL}${withSlash(routePath)}`;
  const imageUrl = `${SITE_URL}${image ?? DEFAULT_IMAGE}`;
  const isArticle = type === "article";

  const structured =
    schema ??
    (isArticle
      ? {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: title,
          description,
          url,
          mainEntityOfPage: url,
          image: imageUrl,
          datePublished: date,
          dateModified: updated ?? date,
          inLanguage: "en",
          keywords: tags.length ? tags.join(", ") : undefined,
          author: AUTHOR,
          publisher: AUTHOR,
          isPartOf: { "@type": "Blog", name: SITE_NAME, url: `${SITE_URL}/` },
        }
      : null);

  const breadcrumb = isArticle
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: routePath.startsWith("/til/") ? "TIL" : "Blog",
            item: `${SITE_URL}${routePath.startsWith("/til/") ? "/til/" : "/blog/"}`,
          },
          { "@type": "ListItem", position: 3, name: title, item: url },
        ],
      }
    : null;

  const metaTags = [
    `<meta name="description" content="${escapeAttr(description)}" />`,
    `<meta property="og:title" content="${escapeAttr(fullTitle)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}" />`,
    `<meta property="og:image" content="${imageUrl}" />`,
    ...(image
      ? []
      : [
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
        ]),
    `<meta property="og:image:alt" content="${escapeAttr(fullTitle)}" />`,
    ...(isArticle && date ? [`<meta property="article:published_time" content="${date}" />`] : []),
    ...(isArticle && updated
      ? [`<meta property="article:modified_time" content="${updated}" />`]
      : []),
    ...(isArticle
      ? tags.map((t) => `<meta property="article:tag" content="${escapeAttr(t)}" />`)
      : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(fullTitle)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
    `<meta name="twitter:image" content="${imageUrl}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...(structured ? [jsonLd(structured)] : []),
    ...(breadcrumb ? [jsonLd(breadcrumb)] : []),
    ...(math && katexCss ? [`<link rel="stylesheet" href="${katexCss}" />`] : []),
  ].join("\n    ");

  // Server-render the route's body so crawlers and no-JS clients get real content.
  // Rendered at the slashed path, the address the page is served from.
  const appHtml = await render(withSlash(routePath));

  const html = template
    .replace(/<title>.*?<\/title>/, `<title>${escapeAttr(fullTitle)}</title>`)
    .replace("</head>", `    ${metaTags}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);

  const outputDir = routePath === "/" ? DIST : path.join(DIST, routePath);
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, "index.html"), html);
  console.log(`  ${routePath}`);
}

function getPosts(type) {
  const dir = path.join("content", type);
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const raw = fs.readFileSync(path.join(dir, f), "utf-8");
      const match = raw.match(/^---\n([\s\S]*?)\n---/);
      if (!match) return null;
      const data = yaml.parse(match[1]);
      if (!data.published) return null;
      return {
        slug: f.replace(".mdx", ""),
        title: data.title ?? "",
        excerpt: data.excerpt ?? "",
        date: data.date,
        updated: data.updated,
        tags: data.tags ?? [],
        image: data.image,
        math: data.math === true,
      };
    })
    .filter(Boolean);
}

// Same rule as postDate() in src/lib/post-date.ts: a post date is a YYYY-MM-DD
// calendar day, read as text so no timezone can move it.
function formatDate(date) {
  if (date instanceof Date) return date.toISOString().slice(0, 10);
  const text = String(date ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error(`Post date must be YYYY-MM-DD, got "${text}"`);
  }
  return text;
}

// --- Generate static pages ---

console.log("Prerendering static pages...");

const blogPosts = getPosts("blog");
const tilPosts = getPosts("til");

await createPage("/", {
  title: SITE_NAME,
  description: "A blog about software engineering, machine learning, and more.",
  schema: {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    description: "A blog about software engineering, machine learning, and more.",
    inLanguage: "en",
    author: AUTHOR,
  },
});

await createPage("/about", {
  title: "About",
  description: "About 꼬깜 — software engineer and cat enthusiast.",
  schema: {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE_URL}/about/`,
    mainEntity: {
      ...AUTHOR,
      sameAs: ["https://github.com/ggoggam"],
    },
  },
});

await createPage("/blog", {
  title: "Blog",
  description: "Blog posts about software engineering, machine learning, and more.",
});

await createPage("/til", {
  title: "TIL",
  description: "Today I Learned — short notes and discoveries.",
});

for (const post of blogPosts) {
  await createPage(`/blog/${post.slug}`, {
    title: post.title,
    description: post.excerpt,
    type: "article",
    math: post.math,
    date: formatDate(post.date),
    updated: post.updated ? formatDate(post.updated) : undefined,
    tags: post.tags,
    image: post.image,
  });
}

for (const post of tilPosts) {
  await createPage(`/til/${post.slug}`, {
    title: post.title,
    description: post.excerpt,
    type: "article",
    math: post.math,
    date: formatDate(post.date),
    updated: post.updated ? formatDate(post.updated) : undefined,
    tags: post.tags,
    image: post.image,
  });
}

// --- Generate sitemap.xml ---

console.log("Generating sitemap.xml...");

// An index changes when a post on it does, not on every build.
function latest(posts) {
  const dates = posts.map((p) => formatDate(p.updated ?? p.date)).sort();
  return dates.at(-1);
}

const urls = [
  { loc: "/", lastmod: latest([...blogPosts, ...tilPosts]), priority: "1.0", changefreq: "weekly" },
  { loc: "/about", priority: "0.5", changefreq: "monthly" },
  { loc: "/blog", lastmod: latest(blogPosts), priority: "0.8", changefreq: "weekly" },
  { loc: "/til", lastmod: latest(tilPosts), priority: "0.8", changefreq: "weekly" },
  ...blogPosts.map((p) => ({
    loc: `/blog/${p.slug}`,
    lastmod: formatDate(p.updated ?? p.date),
    priority: "0.6",
    changefreq: "monthly",
  })),
  ...tilPosts.map((p) => ({
    loc: `/til/${p.slug}`,
    lastmod: formatDate(p.updated ?? p.date),
    priority: "0.6",
    changefreq: "monthly",
  })),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${SITE_URL}${withSlash(u.loc)}</loc>
${u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : ""}    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

fs.writeFileSync(path.join(DIST, "sitemap.xml"), sitemap);
console.log("  sitemap.xml");

console.log(`Done. ${urls.length} pages prerendered + sitemap generated.`);
