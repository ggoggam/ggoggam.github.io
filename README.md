## ggoggam.github.io

Personal blog built with TanStack Start, rendered to static HTML at build time. Content is authored in MDX with support for math rendering (KaTeX), syntax highlighting (Shiki), and GitHub Flavored Markdown.

### Tech Stack

- **React 19** + **TypeScript**
- **TanStack Start** (file-based routing, prerendering, sitemap)
- **Vite 8** (build tooling)
- **Tailwind CSS** (styling)
- **MDX** with remark/rehype plugins (content)
- **Giscus** (comments via GitHub Discussions)
- **Sveltia CMS** (editor at `/admin/`)

### Development

This project uses [`bun`](https://bun.sh) as the JavaScript runtime and package manager.

```bash
# Install dependencies
bun install

# Start dev server (Vite, http://localhost:5173)
bun run dev

# Build for production, into dist/client
bun run build

# Lint and format
bun run lint:fix
bun run format
```

### Project Structure

```
src/
  routes/       File-based routes (blog, til, about, index)
  components/   React components and MDX renderers
  lib/          Utilities (content loading, image helpers)
  app/          Global styles
content/        MDX blog and TIL posts
vite/           Build-time plugin that reads post frontmatter
public/         Static assets, and the editor in admin/
auth/           Cloudflare Worker for the editor's GitHub sign-in
```

### Writing

Posts are MDX files in `content/`, edited by hand or at [blog.ggoggam.dev/admin](https://blog.ggoggam.dev/admin/). The editor commits straight to `main`, which deploys. It has no accounts of its own: you sign in with GitHub, through the small Cloudflare Worker in `auth/`, and only an account with write access to this repository can open or save anything. `public/admin/config.yml` lists the fields, `admin.css` gives the editor the site's colours and type, and `preview.js` draws the preview pane like a post, using the stylesheet of the deployed site.

A post appears once `published: true` is set. Set `updated:` after a real revision so the sitemap tells search engines to come back.

### Deployment

Static site deployment to GitHub Pages is handled automatically via GitHub Actions (`.github/workflows/`). The sign-in Worker is deployed by hand, from `auth/`:

```bash
bunx wrangler@4.171.1 deploy
```
