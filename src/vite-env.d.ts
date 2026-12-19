/// <reference types="vite/client" />

declare module "virtual:ggoggam-images" {
  export const images: { webp400: string; webp800: string; jpg400: string }[];
}

declare module "virtual:posts" {
  export const posts: import("./lib/posts").PostMeta[];
}
