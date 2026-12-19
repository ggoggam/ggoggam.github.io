import { createFileRoute } from "@tanstack/react-router";
import { PostPage, loadPost, postHead } from "@/components/post/post-page";

export const Route = createFileRoute("/til/$slug")({
  loader: ({ params }) => loadPost("til", params.slug),
  head: ({ loaderData }) => postHead(loaderData),
  component: Page,
  notFoundComponent: () => (
    <div className="py-16">
      <h1 className="title-display text-h2">Not found</h1>
      <p className="mt-3 text-ink-muted">
        No note lives at this address. Try the <a href="/til/">TIL index</a>.
      </p>
    </div>
  ),
});

function Page() {
  return <PostPage post={Route.useLoaderData()} />;
}
