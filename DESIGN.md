# Design: 꼬깜

Swiss / Japanese minimalism, with Tadao Ando's architecture as the user's
reference for the feeling: stillness, empty space, precision, and quiet materials.
This direction supersedes the earlier Skiper-inspired notebook treatment.

## Composition

An 880px browsing measure, generous outer margins, and a restrained grey surface.
The homepage contains an unframed drawing followed by six dated post titles.
The drawing is centred within the content column on both desktop and mobile.
The drawing is Seoul from 노들섬, facing the sun or the moon where it really is.

The header contains only the Korean wordmark and three lowercase section links.
The footer contains copyright, GitHub, source, and the theme control.

No introductory slogans, taglines, excerpts in post lists, counts, badges,
teaser sections, coloured panels, card shadows, or decorative navigation motion.
Existing About content and photographs remain on About.

Archives are named simply “blog” and “til.” Tag filters are collapsed by default
and use plain text. A selected filter remains in the URL. Posts are single
focusable links with ISO dates, regular-weight titles, and thin separating rules.
The recent list also has a small plain-text section label per entry.

## Type and space

- Pretendard Variable: headings, post titles, body, navigation, and supporting text;
  mixed Korean/Latin support.
- Geist Mono: dates, metadata, and code.
- Post titles: 17px desktop, 16px mobile, 1.6 line height.
- About body: 15px, 1.8 line height.
- Archive titles: 28px, regular weight.
- Article titles: fluid 28–42px, medium weight, 1.35 line height.
- Reading measure: the existing 64ch.
- Desktop side gutter: 40px minimum; mobile: 24px.
- Empty space is intentional. Do not fill it with additional copy or decoration.

## Material

| Token       | Light   | Dark    |
| ----------- | ------- | ------- |
| paper       | #f5f5f2 | #141615 |
| paper-sunk  | #eeefeb | #1d201e |
| ink         | #292b29 | #dedfd9 |
| ink-muted   | #666963 | #a0a59c |
| rule        | #dcded7 | #30352f |
| rule-strong | #bec2b9 | #535a50 |

The chrome is monochrome. Colour remains available for real post content,
syntax highlighting, errors, and the existing mathematical plot.

Light, dark, and system preferences are peers. The footer's icon button cycles
system → light → dark → system and persists through the existing theme store.
The page's browser theme colours match these surfaces. Giscus and syntax
highlighting continue to follow the selected preference.

## Drawing and interaction

The drawing is a hairline canvas of Seoul seen from 노들섬 in the middle of the 한강, in
four weights taken from paper and ink. It faces the sun by day and the moon by night, each
where it really is over Seoul when the page loads; when neither is up it faces where the
next will rise. The moon is drawn in its real phase, and whichever body is up lays a
column of light on the river. Mountains and landmarks (북한산, 관악산, 남산 and
N서울타워, 롯데월드타워, 63빌딩, 여의도, 국회의사당) stand at their real bearings, their
heights lifted so the skyline reads at this size; the low city between them is seeded
once, so Seoul is the same on every visit and only the sky changes.

The drawing is computed at load and stays still; it does not keep time while the page is
open. Moving the pointer across it scrubs through today in Seoul, and the line under it
gives the time, the 절기, and the sun's height or the moon's age. That line is empty at
rest. The drawing itself holds no words. src/lib/seoul-sky.ts holds the astronomy and the
geography; positions are good to about a degree.

Drawings move only in answer to the reader, under the pointer. Nothing plays on its own. Post views also
include a Skiper95-inspired vertical reading ruler in the outer gutter. On desktop,
the active tick grows in place with a “section title · percentage” label beside it;
the label steps between ticks as reading progresses. Before the
first section, and in posts without headings, the label uses the post title. It measures
through the end of the prose, excluding comments. Smaller screens show only the
progress rail so the label does not obscure it. Desktop titles stay within the
gutter, truncating when needed while the percentage remains visible.
Reduced-motion preferences disable interpolation.
Links use simple underlines on hover/focus. Nothing animates on arrival or continuously.

## Reading and accessibility

Preserve visible focus outlines, the skip link, semantic landmarks, heading
levels, native keyboard controls, readable metadata, and responsive wrapping.
The home h1 is visually hidden; the wordmark supplies its visible identity.

The existing prose system remains: heading permalinks, underlined links, code
line numbers, dual-theme highlighting, horizontally scrollable code/math/tables,
footnotes, reference previews, and Giscus comments.

## Files

- src/app/notebook.css: the browsing surface, updated theme tokens, responsive layout.
- src/app/globals.css: shared prose, code, math, and reference styling.
- src/components/seoul-skyline.tsx: the home page's drawing.
- src/lib/seoul-sky.ts: the sun, moon and 절기 over Seoul, and the city seen from 노들섬.
- src/components/post/post-preview.tsx: dated title rows.
- src/components/site/: plain navigation, footer, and theme control.

No new dependencies or changes to the posts themselves are needed.
