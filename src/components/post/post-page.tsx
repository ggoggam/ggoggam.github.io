import { notFound } from "@tanstack/react-router";
import PostArticle from "@/components/post/post-article";
import { getBody, loadBody, mathStylesheet } from "@/lib/post-body";
import { getPost, type PostMeta } from "@/lib/posts";
import { postSeo } from "@/lib/seo";

/* The blog and til routes differ only in which folder they read. */

export async function loadPost(type: PostMeta["type"], slug: string): Promise<PostMeta> {
  const post = getPost(type, slug);
  if (!post) throw notFound();
  await loadBody(post);
  return post;
}

export function postHead(post: PostMeta | undefined) {
  if (!post) return {};
  const head = postSeo(post);
  if (post.math) head.links.push({ rel: "stylesheet", href: mathStylesheet });
  return head;
}

export function PostPage({ post }: { post: PostMeta }) {
  return (
    <PostArticle
      slug={post.slug}
      title={post.title}
      date={post.date}
      tags={post.tags}
      type={post.type}
      Component={getBody(post.url)}
    />
  );
}
