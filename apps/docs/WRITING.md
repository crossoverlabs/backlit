# Writing and Validating the Public Docs

This rubric governs both the **entire documentation site** and **every individual page** in `docs/`. Validate new pages and whole-site audits against both sections.

## Site-level rubric

1. **Explicit, consumer-first reading order.**
   Sidebar navigation is explicitly ordered (never alphabetical fallback) and follows a developer's journey:
   `Getting Started` (Overview / Core Concepts -> Installation -> Quick Start) -> `Core Guides` (Server and Client day-to-day usage) -> `Reference` (Fields, options) -> `Extending & Integrations` (at the bottom).
   Every major section opens with an **Overview** page that frames the mental model before listing options.

2. **End-to-end runnable reality.**
   A first-time reader can go from `Getting Started` to a real working admin panel (server + client shell + router) with zero fictional helpers and zero pseudocode. Never document APIs or features that do not exist yet.

3. **Hard wall between using and extending.**
   Everyday consumer guides cover only what you declare and what your users see. Custom field kinds, custom roles, custom blocks, custom routers, and building framework adapters on `@usebacklit/foundation` live strictly in an `Extending` / `Integrations` section at the bottom — never mixed into core guides.

4. **Zero internal plumbing in consumer docs.**
   Consumer pages never expose:
   - Internal packages (`@usebacklit/protocol`, `@usebacklit/foundation`, `@usebacklit/ui-core`)
   - Internal symbols (`NODE_FOR`, `VALUE_FOR`, `FIELD_NAME`, `FIELD_VALUE`)
   - Raw wire JSON envelopes or hand-rolled `fetch()` calls
   - Internal registries, classes, or helper types (`ResolverContract`, `HttpKernel`, `FieldRemappers`, `DefectsProvider`, `RecordValue`)
   - Third-party-server defensive edge cases ("if another server sends...")
   - `@usebacklit/design-system` component props on their own

5. **Every code example is real and verified.**
   Every example matches the current package exports and TypeScript types. No broken props, no wrong import paths, and no stale version numbers.

## Page-level rubric

1. **One audience, one job.**
   Decide whether a page is for an app developer using Backlit or an author extending/integrating Backlit, and keep it that way. Never pivot mid-page from consumer usage to framework-author or custom-renderer internals.

2. **Happy path first, edge cases out of the way.**
   Lead with _why_ the feature exists, the simplest working example, and the user-facing outcome. Layer options progressively. Keep rare edge cases and troubleshooting out of the main learning flow.

3. **Natural, confident developer prose — not spec boilerplate or internal notes.**
   Write clear, direct English for a developer building an app:
   - Speak with confidence about the product. Never lead defensively ("Most developers hesitate...") or echo internal strategy notes back into public copy.
   - Frame the React client as a lightweight standalone Vite app built for Backlit — never make it sound like a heavy setup or require a pre-existing frontend or Tailwind project.
   - Explain _why_, not just _what_.
   - Make the subject of each sentence the thing that does the action (your code, the SDK, the UI, a remapper — not "the app" or "a table").
   - Avoid the sandwich pattern: explain code before the block and use inline comments for details; do not repeat the explanation after the block.
   - Put file paths (`title="path/to/file.ts"`) on code blocks, and highlight key lines with `// [!code highlight]` when helpful. After running `oxfmt`, verify highlight comments stay on their intended lines.
   - Every `:::warning` includes a concrete fix.
   - Use "normalize" (not "read") when Backlit converts a stored value into a consistent value. Keep "read" for taking a key as-is.
   - Use natural phrasing instead of mechanical templates: no forced "In the following example, ..." before every snippet, no forced "Summary role variants" repetition when context is already clear, and no mandatory bullet checklist at the top of every page if a short intro paragraph reads better.
   - **Never narrate API arguments or internal function mechanics.** Do not write prose listing every option a function accepts or explaining internal implementation details (such as lazy dynamic-import caching) when the reader can see the API in code. Explain _why_ a concept exists and _when_ to reach for it, and let clean examples carry the options.
   - **Keep core guides framework-agnostic.** Framework-specific folder layouts (such as AdonisJS's `app/admin/` and `resources/admin/`), bundler wiring, and framework adapters belong strictly in `Installation` and dedicated adapter pages — never in general `Server`, `Client`, or `Fields` guides.
   - **Never document internal test utilities on consumer setup pages, and never mix secondary features into basic setup examples.** Keep test helpers (such as `createMemoryRouter`) out of consumer setup guides, and give real workflows (such as custom React pages) their own dedicated guide rather than slipping them into a default routing snippet.
   - **Avoid over-narrow framing and false constraints.** Do not describe a general pattern as if it only serves one use case (for example, saying assigning a view to a variable is only for redirects, or narrowing `ctx.fail()` to upstream errors), and never invent ordering or scoping constraints the API does not actually enforce (such as requiring `.public()` before `.use()`).
   - **Give every concept page a self-contained mental model.** Do not write thin syntax cards that assume the reader just finished `Core Concepts`. On every core page (`App`, `Resources`, `Actions`, `Middleware`, `Fields`, etc.), explain _what_ the concept actually is, explicitly dispel likely misconceptions (for example, a Backlit resource is not an ORM model or CRUD table; an action is not limited to CRUD), and explain _how_ it participates in the real user/request round-trip before jumping into syntax.

4. **Show what the user builds and sees, not wire JSON.**
   On consumer field and UI pages, show SDK code and the visual preview. Reserve protocol JSON strictly for extending or integration docs where the wire shape actually matters.

5. **No leaked internal jargon, repeated package names, or ugly default diagrams.**
   - Never introduce internal architecture words (`manifest`, `shell`, `defect`, `remapper`, `resolver`, `kernel`, `node`, `slot`, `registry`, `wire envelope`, `router adapter`, `React tree`) in consumer prose unless the developer literally has to type that identifier in code (for example, `DefaultShell`). Talk about what the developer configures or gets (app setup, layout, sidebar navigation, router, state management, caching, error reporting).
   - Do not tell consumers they "describe screens as protocol JSON". Say they describe screens using the **type-safe SDK**, which serializes their definitions into **the Backlit protocol** under the hood.
   - Do not repeat npm package names (`@usebacklit/sdk`, `@usebacklit/ui`) throughout prose. Say "the SDK", "the React client", or "Backlit", and name the package only when installing or importing it.
   - Use visuals and short code snippets instead of walls of prose when explaining architectures or flows. Never use default Mermaid flowcharts — build crisp, theme-aware Astro/HTML/SVG components and inspect them in both light and dark mode.

## Drafting workflow & review gate

1. **Outline from reader questions before reading `packages/*/src/`.** Start every page by listing the concrete tasks and questions a first-time developer brings to that page. Consult `packages/*/src/` only afterward to verify exact imports, types, and edge cases — never let internal file listings, JSDoc comments, or helper types dictate the sections or wording of a consumer page.
2. **Two-pass review before sharing any draft:**
   - **Code-truth check (`docs-reviewer`):** Verifies every import, type, option, runtime behavior, and internal link against `packages/*/src/` and `blume.config.ts`.
   - **Blind first-time reader check (`blind-reader`):** Reads only the doc pages (never `packages/*/src/`) as an outside developer to catch author-speak, weak cause-and-effect, generic headings, shallow mental models, over-narrow framing, and out-of-place internals.
3. Fix every blocking issue from **both** passes before presenting a draft.

## Conventions

- **Field roles:**
  - `summary`: compact display in lists such as tables or timelines.
  - `detail`: full display on a record's show page.
  - `input`: editable control in a form.
- **Keep examples focused:** show only the code relevant to the section, while keeping imports and types valid and runnable.
- **Name conditions as yes/no statements** (when documenting conditions): prefer names like `isPhoneOrder`, `isShipping`, `needsReview`.
- **Chain `.use()` on resource definitions:** always chain `.use()` directly onto `.view()`, `.zone()`, and `.action()` (instead of declaring definitions in one block and calling `.use()` separately).
