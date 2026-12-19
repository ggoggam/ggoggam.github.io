import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import PostList from "@/components/post/post-list";
import { getTILPosts } from "@/lib/posts";
import { seo } from "@/lib/seo";

type TILSearch = {
  tag?: string;
};

export const Route = createFileRoute("/til/")({
  validateSearch: (search: Record<string, unknown>): TILSearch => ({
    tag: typeof search.tag === "string" ? search.tag : undefined,
  }),
  loader: () => getTILPosts(),
  head: () =>
    seo({
      title: "TIL",
      description: "Today I Learned — short notes and discoveries.",
      path: "/til",
    }),
  component: TILPage,
});

function TILPage() {
  const posts = Route.useLoaderData();
  // The prerendered page is the unfiltered one, so the filter waits for hydration.
  const { tag } = Route.useSearch();
  const selectedTag = useHydrated() ? tag : undefined;
  const navigate = useNavigate();

  return (
    <PostList
      title="TIL"
      posts={posts}
      selectedTag={selectedTag}
      onTagChange={(newTag) => navigate({ to: "/til/", search: newTag ? { tag: newTag } : {} })}
    />
  );
}
