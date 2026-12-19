import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

/** TanStack Start calls this for each prerendered page and once in the browser. */
export function getRouter() {
  // GitHub Pages serves /blog/x/index.html and 301s /blog/x to /blog/x/, so
  // every link the router writes ends in a slash and skips that hop.
  return createRouter({ routeTree, trailingSlash: "always" });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
