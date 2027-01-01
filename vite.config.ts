import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import mdx from "@mdx-js/rollup";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import path from "path";
import { readdirSync } from "fs";
import { postsPlugin, readPosts } from "./vite/posts.ts";
import { SITE_URL } from "./src/lib/site.ts";

function ggoggamImagesPlugin() {
  const virtualId = "virtual:ggoggam-images";
  const resolvedId = "\0" + virtualId;
  return {
    name: "ggoggam-images",
    resolveId(id: string) {
      if (id === virtualId) return resolvedId;
    },
    load(id: string) {
      if (id === resolvedId) {
        const dir = path.join(process.cwd(), "public", "ggoggam");
        // Each photo ships as a 400/800 webp pair plus a 400 jpg fallback
        // (see scripts/optimize-photos.sh). Group them back into one entry.
        const stems = [
          ...new Set(
            readdirSync(dir)
              .map((f: string) => f.match(/^(.+)-(?:400|800)\.(?:webp|jpg)$/)?.[1])
              .filter((s): s is string => Boolean(s))
          ),
        ].sort();
        const images = stems.map((stem) => ({
          webp400: `/ggoggam/${stem}-400.webp`,
          webp800: `/ggoggam/${stem}-800.webp`,
          jpg400: `/ggoggam/${stem}-400.jpg`,
        }));
        return `export const images = ${JSON.stringify(images)}`;
      }
    },
  };
}

/**
 * Every page to write out, at the slashed address GitHub Pages serves it from.
 * These are also the sitemap's entries, so an index's lastmod moves when a post
 * on it does, not on every build.
 */
function pages() {
  const posts = readPosts();
  const latest = (type?: string) =>
    posts
      .filter((p) => !type || p.type === type)
      .map((p) => p.updated ?? p.date)
      .sort()
      .at(-1);
  const page = (path: string, lastmod: string | undefined) => ({ path, sitemap: { lastmod } });
  return [
    page("/", latest()),
    // Nothing dates this page, so bump it by hand when the page changes.
    page("/about/", "2026-09-23"),
    page("/blog/", latest("blog")),
    page("/til/", latest("til")),
    ...posts.map((p) => page(`${p.url}/`, p.updated ?? p.date)),
  ];
}

export default defineConfig({
  define: { __BUILD_YEAR__: new Date().getFullYear() },
  plugins: [
    tanstackStart({
      // GitHub Pages has no server, so every page is rendered at build time.
      prerender: {
        enabled: true,
        // pages() is the whole site; following links would add every ?tag= one.
        crawlLinks: false,
        autoStaticPathsDiscovery: false,
        failOnError: true,
      },
      pages: pages(),
      sitemap: { enabled: true, host: SITE_URL },
    }),
    {
      enforce: "pre",
      ...mdx({
        remarkPlugins: [
          remarkFrontmatter,
          [remarkMdxFrontmatter, { name: "frontmatter" }],
          remarkMath,
          remarkGfm,
        ],
        rehypePlugins: [
          rehypeSlug,
          [
            rehypePrettyCode,
            {
              // Unlabelled fences need the same line markup for numbers and
              // padding as language-labelled code blocks.
              defaultLang: { block: "plaintext" },
              // Dual theme: Shiki emits --shiki-light/--shiki-dark on every
              // token and globals.css picks one, so code follows the theme
              // without shipping two stylesheets.
              keepBackground: false,
              // High-contrast variants: the standard github themes are tuned
              // for a pure-white ground and several token colors land under
              // 4.5:1 on the code block's sunk background.
              theme: {
                light: "github-light-high-contrast",
                dark: "github-dark-high-contrast",
              },
            },
          ],
          rehypeKatex,
        ],
      }),
    },
    react({ include: /\.(tsx|ts|jsx|js|mdx|md)$/ }),
    ggoggamImagesPlugin(),
    postsPlugin(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
