import { createFileRoute } from "@tanstack/react-router";
import { getRecentPosts } from "@/lib/posts";
import { SeoulSkyline } from "@/components/seoul-skyline";
import PostPreview from "@/components/post/post-preview";
import { AUTHOR, seo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const DESCRIPTION = "A blog about software engineering, machine learning, and more.";

export const Route = createFileRoute("/")({
  loader: () => getRecentPosts(),
  head: () =>
    seo({
      description: DESCRIPTION,
      path: "/",
      schema: [
        {
          "@type": "WebSite",
          name: SITE_NAME,
          url: `${SITE_URL}/`,
          description: DESCRIPTION,
          inLanguage: "en",
          author: AUTHOR,
        },
      ],
    }),
  component: HomePage,
});

function HomePage() {
  const posts = Route.useLoaderData();

  return (
    <div>
      <h1 lang="ko" className="sr-only">
        꼬깜
      </h1>
      <SeoulSkyline />
      <section aria-labelledby="recent">
        <h2 id="recent" className="section-heading">
          recent
        </h2>
        <ul className="post-feed" aria-label="Recent writing">
          {posts.map((post) => (
            <PostPreview key={post.url} {...post} showType />
          ))}
        </ul>
      </section>
    </div>
  );
}
