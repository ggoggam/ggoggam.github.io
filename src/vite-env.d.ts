/// <reference types="vite/client" />

/** The year the site was built, set in vite.config.ts. */
declare const __BUILD_YEAR__: number;

declare module "virtual:ggoggam-images" {
  export const images: { webp400: string; webp800: string; jpg400: string }[];
}

declare module "virtual:posts" {
  export const posts: import("./lib/posts").PostMeta[];
}
