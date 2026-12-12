import { createRouter as createTanStackRouter, type RouterHistory } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

// Shared factory so the client and the prerender server build identical routers.
// `history` is omitted on the client (defaults to browser history) and provided
// as a memory history during static prerendering.
export function createRouter(history?: RouterHistory) {
  // GitHub Pages serves /blog/x/index.html and 301s /blog/x to /blog/x/, so
  // every link the router writes ends in a slash and skips that hop.
  return createTanStackRouter({ routeTree, history, trailingSlash: "always" });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createRouter>;
  }
}
