import { posts } from "virtual:posts";

export type PostMeta = {
  slug: string;
  title: string;
  date: string;
  updated?: string;
  excerpt: string;
  tags: string[];
  type: "blog" | "til";
  url: string;
  /** Share card, as a site path. */
  image?: string;
  /** Needs KaTeX's stylesheet. */
  math: boolean;
};

export function getBlogPosts(): PostMeta[] {
  return posts.filter((p) => p.type === "blog");
}

export function getTILPosts(): PostMeta[] {
  return posts.filter((p) => p.type === "til");
}

export function getRecentPosts(): PostMeta[] {
  return posts.slice(0, 6);
}

export function getPost(type: PostMeta["type"], slug: string): PostMeta | undefined {
  return posts.find((p) => p.type === type && p.slug === slug);
}
