import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import SiteHeader from "@/components/site/site-header";
import SiteFooter from "@/components/site/site-footer";
import ProgressiveBlur from "@/components/site/progressive-blur";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@/app/globals.css";
import "@/app/notebook.css";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { name: "google-adsense-account", content: "ca-pub-7271700485488471" },
      {
        name: "google-site-verification",
        content: "UTWiNkqBKoQ9bKTbvn4ZoCauup-ir0AfRY64Gfc2RoM",
      },
    ],
    links: [
      { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "manifest", href: "/site.webmanifest" },
      // Pretendard is bundled locally. Only Geist Mono loads from Google.
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400..600&display=swap",
      },
    ],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
});

// Applied before first paint, so a stored theme never flashes the system one
// first. Kept in step with applyThemePref() in src/lib/theme.ts.
const THEME_BOOT = `(function () {
  try {
    var pref = localStorage.getItem("theme");
    if (pref !== "light" && pref !== "dark") return;
    document.documentElement.setAttribute("data-theme", pref);
    var metas = document.querySelectorAll("meta[name='theme-color']");
    for (var i = 0; i < metas.length; i++) {
      metas[i].media = metas[i].dataset.scheme === pref ? "all" : "not all";
    }
  } catch (e) {
    /* a blocked localStorage just leaves the system theme in place */
  }
})();`;

/** The whole document. DESIGN.md has the visual direction and interaction rules. */
function RootDocument({ children }: { children: ReactNode }) {
  return (
    // THEME_BOOT edits <html> and the theme-color metas before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="color-scheme" content="light dark" />
        {/* Not in head() above, which keeps only one meta per name. */}
        <meta
          name="theme-color"
          content="#f5f5f2"
          media="(prefers-color-scheme: light)"
          data-scheme="light"
          suppressHydrationWarning
        />
        <meta
          name="theme-color"
          content="#141615"
          media="(prefers-color-scheme: dark)"
          data-scheme="dark"
          suppressHydrationWarning
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const blogPost = /^\/blog\/[^/]+\/?$/.test(pathname);
  const reading = /^\/(blog|til)\/[^/]+/.test(pathname) || pathname === "/about";

  return (
    <>
      <a
        href="#content"
        className="label sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-3 focus:py-2 focus:no-underline"
      >
        skip to content
      </a>
      <div className="flex min-h-screen flex-col">
        <header className={`site-header${blogPost ? " relative z-20" : ""}`}>
          <SiteHeader />
        </header>
        <main id="content" className={`site-main${reading ? " site-main-reading" : ""}`}>
          <Outlet />
        </main>
        <footer className={`site-footer${blogPost ? " relative z-20" : ""}`}>
          <SiteFooter
            github="https://github.com/ggoggam"
            source="https://github.com/ggoggam/ggoggam.github.io"
          />
        </footer>
      </div>
      {blogPost && <ProgressiveBlur />}
    </>
  );
}
