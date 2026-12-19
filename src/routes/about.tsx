import { createFileRoute } from "@tanstack/react-router";
import { getImages } from "@/lib/images";
import { AboutFragment } from "@/components/about-fragment";
import { AUTHOR, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/about")({
  head: () =>
    seo({
      title: "About",
      description: "About 꼬깜 — software engineer and cat enthusiast.",
      path: "/about",
      schema: [
        {
          "@type": "ProfilePage",
          url: `${SITE_URL}/about/`,
          mainEntity: { ...AUTHOR, sameAs: ["https://github.com/ggoggam"] },
        },
      ],
    }),
  component: AboutPage,
});

type Project = {
  name: string;
  description: string;
  /* Where the thing lives, standing in for a date: a domain for the two I run,
     the repo path for the ones you read rather than visit. */
  where: string;
  href: string;
};

const PROJECTS: Project[] = [
  {
    name: "hitch",
    description: "A collaborative trip planner: build an itinerary with the people coming along.",
    where: "hitch.ggoggam.dev",
    href: "https://hitch.ggoggam.dev",
  },
  {
    name: "daytwo",
    description: "A shared calendar for couples, so two schedules read as one.",
    where: "daytwo.ggoggam.dev",
    href: "https://daytwo.ggoggam.dev",
  },
  {
    name: "shadcn-treeview",
    description:
      "A shadcn tree view that drags, drops, loads lazily, and moves nodes between trees.",
    where: "ggoggam/shadcn-treeview",
    href: "https://github.com/ggoggam/shadcn-treeview",
  },
  {
    name: "vitre",
    description:
      "WebView automation for Kotlin Multiplatform: run page workflows on Android, iOS, and desktop.",
    where: "ggoggam/vitre",
    href: "https://github.com/ggoggam/vitre",
  },
  {
    name: "inklet",
    description:
      "Hand-drawn components for Compose Multiplatform: sketchy, boiling UI on Android, iOS, desktop, and web.",
    where: "ggoggam/inklet",
    href: "https://github.com/ggoggam/inklet",
  },
  {
    name: "openxet",
    description:
      "An open-source Rust server for the Xet protocol: content-addressable storage, frontend included.",
    where: "ggoggam/openxet",
    href: "https://github.com/ggoggam/openxet",
  },
  {
    name: "simplecas",
    description:
      "Distributed content-addressable storage with an S3-compatible gateway and global BLAKE3 dedup.",
    where: "ggoggam/simplecas",
    href: "https://github.com/ggoggam/simplecas",
  },
  {
    name: "lore-fsspec",
    description:
      "A Python fsspec filesystem for Lore, Epic's version control, so the usual data tools can read it.",
    where: "ggoggam/lore-fsspec",
    href: "https://github.com/ggoggam/lore-fsspec",
  },
];

function AboutPage() {
  const photos = getImages();

  return (
    <div>
      <AboutFragment />

      {/* The things I built — two I run on my own domain, the rest public repos.
          A row here is the post-row construction with the location standing in
          for the date. */}
      <section aria-labelledby="projects" className="mt-14">
        <h2 id="projects" className="section-heading">
          side projects
        </h2>
        <ul>
          {PROJECTS.map((project) => (
            <li key={project.href} className="border-b border-rule">
              <div className="flex flex-col gap-1.5 py-5 sm:flex-row sm:gap-6">
                <div className="min-w-0 flex-1">
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="post-title block no-underline hover:underline hover:decoration-rule-strong"
                  >
                    {project.name}
                  </a>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {project.description}
                  </p>
                </div>
                <span className="label shrink-0 sm:pt-[0.4em]">{project.where}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cat" className="mt-14">
        <h2 id="cat" className="section-heading mb-5">
          꼬깜, the cat
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, index) => (
            <li key={photo.webp400}>
              <picture>
                <source
                  type="image/webp"
                  srcSet={`${photo.webp400} 400w, ${photo.webp800} 800w`}
                  sizes="(min-width: 640px) 208px, 45vw"
                />
                <img
                  src={photo.jpg400}
                  /* Decorative: the heading above already says what these are,
                     and nine identical alt strings only add noise in a reader. */
                  alt=""
                  width={400}
                  height={400}
                  loading={index < 3 ? "eager" : "lazy"}
                  decoding="async"
                  className="aspect-square w-full rounded-sm border border-rule object-cover"
                />
              </picture>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
