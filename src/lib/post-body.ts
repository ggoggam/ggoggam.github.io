import katexCss from "katex/dist/katex.min.css?url";
import { lazy, type ComponentType } from "react";
import type { MDXComponents } from "mdx/types";
import type { PostMeta } from "@/lib/posts";

type Body = ComponentType<{ components?: MDXComponents }>;

const modules = import.meta.glob<{ default: Body }>("/content/{blog,til}/*.mdx");

const loaded = new Map<string, Body>();

/** Only posts with `math: true` link this, which keeps it off the others. */
export const mathStylesheet = katexCss;

/** Run by the route loaders, so a post's body is ready before it is rendered. */
export async function loadBody({ url, math }: PostMeta) {
  const [mod] = await Promise.all([
    modules[`/content${url}.mdx`](),
    // Warm the cache, so moving to a math post never paints the math raw.
    math && typeof document !== "undefined" ? fetch(katexCss).catch(() => {}) : undefined,
  ]);
  loaded.set(url, mod.default);
}

/**
 * The post's MDX component. Hydrating the first page doesn't run its loader, so
 * there it is a lazy component: React keeps the prerendered HTML until it loads.
 */
export function getBody(url: string): Body {
  let body = loaded.get(url);
  if (!body) {
    body = lazy(modules[`/content${url}.mdx`]);
    loaded.set(url, body);
  }
  return body;
}
