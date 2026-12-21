# `@usebacklit/docs`

The public docs of Backlit, built with Blume (https://useblume.dev). We also settle each block here: its protocol, its SDK API, and how `ui` renders it. It is an app, not a package, so it can import both `sdk` and `ui`.

- A case is one file in `docs/_cases/<block>/<case>.case.ts`. Its default export is a function that uses the SDK and returns the protocol JSON. Blume skips folders that start with `_`, so a case is not a page.
- A page imports a case and calls it once: `export const json = sparse()`. The call runs on the server, in Node, at build time and in `blume dev`.
- The page renders the result with `<CaseView json={json} />`, then shows two tabs: `SDK` with `<include>` of the case file, and `Protocol JSON` with `<ProtocolJson json={json} />`.
- `ProtocolJson` (`components/ProtocolJson.astro`) writes the highlighted `<pre>` with no wrapper. A `Tab` shows a `<pre>` flush only when the `<pre>` is its only child, so do not use `CodeBlock` there.
- A change to `components.ts` needs a restart of `blume dev`.
- An island is a React component in `islands/`, named in PascalCase. Its props must be JSON.
- Blume restyles each `<pre>` on the server. An island that renders a `<pre>` gives a hydration mismatch. Use `<code style={{ display: 'block', whiteSpace: 'pre' }}>`.
- A field page shows each variation with `<FieldVariation case="fields/<case>" role="summary" variant="badge" record={{ ... }}>description</FieldVariation>` (`components/FieldVariation.astro`). The unit shows the title, the description, the preview, and the SDK expression below it (hiding Protocol JSON on consumer field pages unless `showProtocol` is passed or extension files are present). The record stays in the page.
- An extension example is a folder in `docs/_cases/extending/` (or `docs/_cases/normalizing/`) with `field.case.ts`, and with `protocol.ts`, `sdk.ts` and `components.tsx` when it needs them. Each file that exists gets a tab alongside `SDK` and `Protocol JSON`. `components.tsx` exports `components`, and the preview gives them to `BacklitProvider`.
- The preview (`islands/FieldPreview.tsx`) renders in a shadow root, so the styles of the design system and of the docs site do not reach each other.
- The docs import the build output of the packages. Run `pnpm dev` at the root: it watches each package and runs `blume dev`. It runs at `http://localhost:4321`.
- Each page follows the rules in `WRITING.md`. An existing page is not a rule: when a page that you copy breaks a rule, follow the rule.
- Before you hand back, read each page that you added or changed against `WRITING.md`, one sentence at a time, as a developer who uses Backlit. Fix each sentence that breaks a rule.
