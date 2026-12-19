import { readdirSync, readFileSync } from "fs";
import path from "path";
import type { Plugin } from "vite";
import yaml from "yaml";
import { postDate } from "../src/lib/post-date.ts";
import type { PostMeta } from "../src/lib/posts";

const CONTENT = path.resolve("content");

/**
 * Every published post's frontmatter, newest first. The site needs this list on
 * each page (indexes, link previews), so it is read at build time instead of
 * importing the posts themselves, which would put all of them in one bundle.
 */
export function readPosts(): PostMeta[] {
  return (["blog", "til"] as const)
    .flatMap((type) =>
      readdirSync(path.join(CONTENT, type))
        .filter((file) => file.endsWith(".mdx"))
        .flatMap((file) => {
          const raw = readFileSync(path.join(CONTENT, type, file), "utf-8");
          const fm = yaml.parse(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "") ?? {};
          if (fm.published !== true) return [];
          const slug = file.replace(/\.mdx$/, "");
          return {
            slug,
            type,
            url: `/${type}/${slug}`,
            title: fm.title ?? "",
            excerpt: fm.excerpt ?? "",
            date: postDate(fm.date),
            updated: fm.updated ? postDate(fm.updated) : undefined,
            tags: fm.tags ?? [],
            image: fm.image || undefined,
            math: fm.math === true,
          };
        })
    )
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Serves readPosts() as `virtual:posts`, and reloads when a post changes. */
export function postsPlugin(): Plugin {
  const resolvedId = "\0virtual:posts";
  return {
    name: "posts",
    resolveId: (id) => (id === "virtual:posts" ? resolvedId : undefined),
    load: (id) =>
      id === resolvedId ? `export const posts = ${JSON.stringify(readPosts())}` : undefined,
    configureServer(server) {
      server.watcher.on("all", (_event, file) => {
        if (!file.startsWith(CONTENT + path.sep)) return;
        for (const env of Object.values(server.environments)) {
          const mod = env.moduleGraph.getModuleById(resolvedId);
          if (mod) env.moduleGraph.invalidateModule(mod);
        }
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}
