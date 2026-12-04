# `@backlit/docs`

The public docs of Backlit, built with Blume (https://useblume.dev). We also settle each block here: its protocol, its SDK API, and how `ui` renders it. It is an app, not a package, so it can import both `sdk` and `ui`.

- A case is one file in `docs/_cases/<block>/<case>.case.ts`. Its default export is a function that uses the SDK and returns the protocol JSON. Blume skips folders that start with `_`, so a case is not a page.
- A page imports a case and calls it once: `export const json = sparse()`. The call runs on the server, in Node, at build time and in `blume dev`.
- The page renders the result with `<CaseView json={json} />`, then shows two tabs: `SDK` with `<include>` of the case file, and `Protocol JSON` with `<ProtocolJson json={json} />`. `docs/pipeline.mdx` is the model.
- `ProtocolJson` (`components/ProtocolJson.astro`) writes the highlighted `<pre>` with no wrapper. A `Tab` shows a `<pre>` flush only when the `<pre>` is its only child, so do not use `CodeBlock` there.
- A change to `components.ts` needs a restart of `blume dev`.
- An island is a React component in `islands/`, named in PascalCase. Its props must be JSON.
- Blume restyles each `<pre>` on the server. An island that renders a `<pre>` gives a hydration mismatch. Use `<code style={{ display: 'block', whiteSpace: 'pre' }}>`.
- Run it with `pnpm --filter @backlit/docs dev`. It runs at `http://localhost:4321`.
- Each page follows the rules in `WRITING.md`.
