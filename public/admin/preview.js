/* global CMS, html, katex, marked */
/* global document, location, fetch, DOMParser, MutationObserver, URL */

// Shows an entry the way src/components/post/post-article.tsx does. Keep the two
// in step: the class names come from there, and the styles from the live site.
function postPreview(type) {
  return function PostPreview({ entry, widgetFor, document: preview }) {
    // The site reads its theme from data-theme, and so does Sveltia.
    CMS.React.useEffect(() => {
      const editor = document.documentElement;
      const sync = () => {
        preview.documentElement.dataset.theme = editor.dataset.theme;
      };
      sync();
      const observer = new MutationObserver(sync);
      observer.observe(editor, { attributeFilter: ["data-theme"] });
      return () => observer.disconnect();
    }, [preview]);

    const tags = entry.getIn(["data", "tags"])?.toJS() ?? [];
    const tagList = html`
      <ul class="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-0.5" data-key-path="tags">
        ${tags.map((tag, i) => html`<li key=${i} class="label block py-1.5">${tag}</li>`)}
      </ul>
    `;
    return html`
      <main class="site-main site-main-reading">
        <article class="reading-article">
          <header class="mb-10 border-b border-rule pb-8">
            <h1 class="title-display text-title" data-key-path="title">
              ${entry.getIn(["data", "title"])}
            </h1>
            <div class="mt-4 flex items-baseline gap-x-2">
              <span class="label label-strong">${type}</span>
              <span class="label">·</span>
              <time class="label" data-key-path="date">${entry.getIn(["data", "date"])}</time>
            </div>
            ${tags.length > 0 && tagList}
          </header>
          <div class="prose">${widgetFor("body")}</div>
        </article>
      </main>
    `;
  };
}

CMS.registerPreviewTemplate("blog", postPreview("blog"));
CMS.registerPreviewTemplate("til", postPreview("til"));

// Math. Without these, Sveltia reads the braces in a formula as JSX.
function drawMath(tex, displayMode) {
  const element = document.createElement(displayMode ? "div" : "span");
  katex.render(tex, element, { displayMode, throwOnError: false });
  return element;
}

CMS.registerEditorComponent({
  id: "math",
  label: "Math",
  icon: "function",
  type: "inline",
  // Not \$5, and not the $$ of a display formula.
  pattern: /(?<![\\$])\$(?<tex>[^$\n]+)\$(?!\$)/,
  toInline: ({ tex = "" }) => `$${tex}$`,
  toPreview: ({ tex = "" }) => drawMath(tex, false),
});

CMS.registerEditorComponent({
  id: "math-block",
  label: "Math block",
  icon: "functions",
  fields: [{ name: "tex", label: "TeX", widget: "text" }],
  pattern: /^\$\$\n(?<tex>[\s\S]*?)\n\$\$$/m,
  toBlock: ({ tex = "" }) => `$$\n${tex}\n$$`,
  toPreview: ({ tex = "" }) => drawMath(tex, true),
});

// Sveltia shows every line break as <br>. The site only does so for a hard one.
marked.use({ renderer: { br: ({ raw }) => (/^( {2}|\\)/.test(raw) ? "<br>" : "\n") } });

// Footnote markers. The notes stay where they are written, not at the end.
marked.use({
  extensions: [
    {
      name: "footnote",
      level: "inline",
      start: (src) => src.match(/\[\^/)?.index,
      tokenizer(src) {
        const match = /^\[\^([^\]\s]+)\](:?)/.exec(src);
        return match && { type: "footnote", raw: match[0], label: match[1], isNote: !!match[2] };
      },
      renderer: ({ label, isNote }) =>
        isNote ? `${label}.` : `<sup><a data-footnote-ref>${label}</a></sup>`,
    },
  ],
});

// The site's stylesheet has a new name in every build, so ask the home page.
const home = new DOMParser().parseFromString(await (await fetch("/")).text(), "text/html");
for (const link of home.querySelectorAll('link[rel="stylesheet"]')) {
  CMS.registerPreviewStyle(new URL(link.getAttribute("href"), location.origin).href);
}
CMS.registerPreviewStyle(document.querySelector("#katex-css").href);
CMS.registerPreviewStyle("/admin/preview.css");
