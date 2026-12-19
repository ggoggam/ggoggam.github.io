import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import PostList from "@/components/post/post-list";
import { getBlogPosts } from "@/lib/posts";
import { seo } from "@/lib/seo";

type BlogSearch = {
  tag?: string;
};

export const Route = createFileRoute("/blog/")({
  validateSearch: (search: Record<string, unknown>): BlogSearch => ({
    tag: typeof search.tag === "string" ? search.tag : undefined,
  }),
  loader: () => getBlogPosts(),
  head: () =>
    seo({
      title: "Blog",
      description: "Blog posts about software engineering, machine learning, and more.",
      path: "/blog",
    }),
  component: BlogPage,
});

function BlogPage() {
  const posts = Route.useLoaderData();
  // The prerendered page is the unfiltered one, so the filter waits for hydration.
  const { tag } = Route.useSearch();
  const selectedTag = useHydrated() ? tag : undefined;
  const navigate = useNavigate();

  return (
    <PostList
      title="Blog"
      posts={posts}
      selectedTag={selectedTag}
      onTagChange={(newTag) => navigate({ to: "/blog/", search: newTag ? { tag: newTag } : {} })}
    />
  );
}
