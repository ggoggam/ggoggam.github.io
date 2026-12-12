import { useEffect } from "react";

const SITE_NAME = "꼬깜";
const SITE_URL = "https://blog.ggoggam.dev";
const HOME_TITLE = `${SITE_NAME} — notes on software engineering and machine learning`;

type SeoProps = {
  title?: string;
  description?: string;
  path?: string;
  type?: "website" | "article";
};

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(href: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

/**
 * The address GitHub Pages actually serves a page at. It stores each page as
 * <path>/index.html and 301s the slashless form, so a canonical, sitemap entry
 * or link without the slash points at a redirect. Files (anything with an
 * extension) and fragments-only hrefs are left alone. Kept in step with
 * withSlash() in scripts/prerender.mjs.
 */
export function withTrailingSlash(href: string): string {
  const match = href.match(/^([^?#]*)(.*)$/);
  const [pathname, rest] = match ? [match[1], match[2]] : [href, ""];
  if (!pathname || pathname.endsWith("/") || /\.[a-z0-9]+$/i.test(pathname)) return href;
  return `${pathname}/${rest}`;
}

export function useSeo({ title, description, path = "/", type = "website" }: SeoProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : HOME_TITLE;
  const url = `${SITE_URL}${withTrailingSlash(path)}`;

  useEffect(() => {
    document.title = fullTitle;
    setMeta("property", "og:title", fullTitle);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("property", "og:url", url);
    setMeta("property", "og:type", type);
    setCanonical(url);

    if (description) {
      setMeta("name", "description", description);
      setMeta("property", "og:description", description);
      setMeta("name", "twitter:description", description);
    }
  }, [fullTitle, description, url, type]);
}
