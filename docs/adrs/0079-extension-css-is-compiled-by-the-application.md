# 0079. An extension's CSS is compiled by the application, not shipped

- Status: Accepted
- Date: 2026-07-29

## Context

The renderer compiles its CSS by scanning two directories it names explicitly — the design system's
components and its own source — and ships the result as `@backlit/ui/style.css` ([[0040]], [[0047]]).
An extension's components are in neither, and the stylesheet was compiled before the extension
existed, so nothing could have scanned them.

The first calendar therefore arrived as correct markup with no rules at all: a column of stacked text
where a grid should have been.

The obvious answer was for the extension to compile and ship a stylesheet of its own, the way the
renderer does, and for the application to import both. That was built, tuned down to 4.9 kB by
referencing the theme instead of emitting it, and it broke the application in a way that took a
disabled-stylesheet experiment to find: **the sidebar disappeared.**

The sidebar's container is `hidden md:flex`. The renderer's stylesheet emits `.hidden{display:none}`
and then, further down, `@media(width>=48rem){.md\:flex{display:flex}}`. That ordering *is* the
mechanism — both are one class deep, so the variant only wins because it comes later. The extension's
stylesheet then loaded into the same `@layer utilities` and re-declared `.hidden{display:none}` after
all of it, and beat the renderer's `md:flex`.

The calendar does not use `hidden`. The class came from `const hidden = overflowOf(week)` — Tailwind
extracts candidates from all source text, variable names included. So an extension broke a component
it never touched, through a class it never wrote.

## Decision

**An application compiles one stylesheet over everything that puts classes on its page.** It owns a
Tailwind entry, names each contributing package as a source, and imports no stylesheet that any of
them ships:

```css
@import 'tailwindcss';
@import '@backlit/design-system/theme.css';

@source '../node_modules/@backlit/ui/dist/**/*.js';
@source '../node_modules/@backlit/calendar/dist/**/*.js';
```

**An extension ships no CSS.** `@backlit/calendar` exports no stylesheet and runs no CSS build. There
is no sound way to consume a second prebuilt sheet today, so shipping one only invites the failure
above.

**The reason is that separately compiled Tailwind stylesheets cannot be combined.** Every utility
lands in one layer at one class of specificity, so which wins is decided purely by source order — and
Tailwind *depends* on that order, emitting each variant after the utility it must beat. Two sheets
are each sorted correctly alone and wrong together. This is not duplication that costs bytes; it is
two sort orders interleaved, and the result is undefined in the sense that matters: it depends on
which package happened to emit which utility, and on which line the host wrote the imports.

Layer ordering cannot rescue it. Putting the extension's utilities in a later layer makes them beat
every application utility, which breaks the sidebar exactly as before. Putting them in an earlier
layer makes every application utility beat them, which breaks the extension's own variants by the
same rule, mirrored. The conflict is *within* a layer, and layers cannot express an ordering inside
themselves.

**What the renderer ships stays as it is.** `@backlit/ui/style.css` remains, because an application
using no extension can still import it and render, and that is the whole of what it promises. The
earlier claim that an application "runs no build of its own" is withdrawn: anything rendering these
components already has a build, so that described a convenience rather than a property being
protected.

## Consequences

- **Adding an extension costs the application one `@source` line.** That is the trade — a line of CSS
  per extension, against a class of silent, order-dependent breakage that took a bisect to find.
- **Nothing an extension emits can collide.** One build means one utility layer sorted once, so the
  ordering the variants rely on holds by construction rather than by luck.
- **Scanning is against built output for an installed package**, and against source inside this
  workspace, because a class has to survive as a readable string either way.
- **Tailwind is now a requirement on the application** rather than something the packages hid. It was
  always a requirement in fact; it is now one in the open.
- **An extension's classes are its own business again.** With no shipped sheet there is nothing to
  reference, no theme to avoid emitting, and no layer order to declare — all of which existed only to
  make a second stylesheet survive alongside the first.
- **"A few hundred duplicated bytes, and the cascade handles it" was wrong**, and is recorded here
  because it is the kind of wrong that reads as obviously true. The bytes were never the problem.

## What this does not settle

**The standalone client, which is what the shipped stylesheet was reaching for.** A page that drops
in a `<script>` and a `<link>` and writes no frontend code needs prebuilt CSS — and it needs it
*combined*, one artefact covering the renderer and every extension it carries, since that is the only
form that is sound. It needs the same of the JavaScript: the build today is ESM and platform-neutral
with React external, which a `<script>` tag cannot satisfy; installing an extension means
`extensions={[calendar]}` in JSX, which needs a build; and mounting needs a non-JSX entry, something
like `Backlit.use(calendar)` and `Backlit.mount('#root', …)`. That is a slice of its own, and it is
the piece that would make `shaping.md`'s "you never write frontend code" true for someone who wants a
page on screen.

**Whether the renderer should ship a stylesheet at all.** It ships one because an application with no
extensions can use it, but that application is the one that needs it least. If the standalone client
arrives with a combined artefact, the single-package stylesheet may have no remaining consumer.
