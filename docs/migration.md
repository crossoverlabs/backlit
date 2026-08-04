# Migration checklist — the vocabulary sweep

Everything the glossary (`docs/glossary.md`) and ADR 0094 settled that the code does not
yet say. Ordered by layer so each one compiles against the one below it: contract →
SDK → web renderer → calendar → playground → prose. Specs update alongside each item,
asserting whole emitted trees.

Items marked **(decide)** need a call before or during the edit; everything else is
settled and mechanical.

## 1. Contract (`packages/contract`)

- [x] `ViewNode.id` → `name`; `ZoneNode.id` → `name`.
- [x] `ZoneNode.rowId` → `params?`; `FormNode.rowId` → `params?`.
- [x] Redirect shape: `{ resource, view, rowId? }` → `{ resource, view, params? }`.
- [x] Action wire per glossary: `ActionIssue` → `ActionError`; the failure branch's
      `issues` → `errors`; `ActionResult`/`ActionOutcome` replaced by the flat
      `ActionResponse` union — bare / redirect / refresh / failure at one level,
      `kind` discriminating the successes (decided 2026-08-04).
- [x] Panel metadata flattens: `header { title, description, icon, badge }` and
      `footer` → flat `title`, `titleIcon`, `description`, `descriptionIcon`, `badge`,
      `badgeTone`, `badgeIcon`, `footnote`, `footnoteIcon`.
- [x] `StatWidget.description { text, icon }` → `description` + `descriptionIcon`.
- [x] `meta` dissolved on every node ([[0095]]): `TableNode` carries flat `fields`,
      `DatalistNode` flat `fields` + `peers`, `FormFieldsNode` flat `fields` + `peers`
      (its `rows` renamed). Author keys live only under value properties.
- [x] `NavigationItem` → `NavigationEntry` (one name with the SDK).
- [x] `Protocol` type deleted (decided 2026-08-04).
- [x] Docblock sweep for retired terms (record view / row / heading / column / issue /
      outcome / boot payload / icon token …) — `fields.ts:64` uses both "record view"
      and "a row view" in one sentence.

## 2. SDK (`packages/sdk`)

Params (ADR 0094):

- [x] `view(name, { params: [...] }, resolver)` / `action(name, { params }, schema,
      handler)`; typed `ctx.params` (opaque strings) from the tuple.
- [x] Delete `rowView()`, `rowAction()`, `RowViewDefinition`, `RowActionDefinition`,
      `RowViewContext`, `RowActionContext`, `RowViewResolver`, `RowActionHandler`,
      `RowViewReference`, `needsRow`.
- [x] `resolve(params?)`, `resolveZone(zone, params?)`, `execute(input, params?)`,
      `attempt(input, params?)`; context built before validation, arity judged first.
- [x] `ctx.redirect(resource, view, params?)`.
- [x] `address(params?)` method on view/action definitions → `{ resource, view|action,
      params }` plus derived `key` (`resource/view/…params`); the composite `name`
      getter (`customers.create`) retires.
- [x] Relations: `linkIdentifier` → `linkParams` (record keys → target params,
      compile-checked against the target's tuple); navigation entries accept only
      param-less views.
- [x] `E_ROW_ID_REQUIRED` → `E_MISSING_PARAMS`; wording per glossary.

Names and vocabulary:

- [x] Definition `id` properties → `name`; error wording: `E_DUPLICATE_VIEW`,
      `E_DUPLICATE_ACTION`, `E_DUPLICATE_ZONE` say "name", `E_UNKNOWN_FOOTER_COLUMN` →
      `E_UNKNOWN_FOOTER_FIELD`.
- [x] `Resolveable` → `Resolvable`.
- [x] `coerceField` → remap-family name; docblock verbs convert/coerce/normalise →
      remap.
- [x] `fieldsRemappers` → `defaultRemapper`.
- [x] Internal `OnDefect` callback type renamed (the reporter keeps the `onDefect`
      seam name); `Defect.rowIndex` made honest outside tables; `warnOnDefect` message
      stops saying "table column" for every block.
- [x] Builders: `setColumns` → `setFields`; `.rows()` → `.peers()`; panel `useHeader`
      → per-value setters (`useTitle`, `useBadge`, `useFootnote`, …).
- [x] Handler naming: `validate(input)` → payload in, validated payload out; handler
      parameter is the validated payload.
- [x] Docblock sweep: draft → initial values; submission/input → payload; notice →
      notification; refusal → failure; issue → error; outcome → success response;
      "the producer" (machinery) → "the SDK" / "at emit".

## 3. Web renderer (`packages/ui`)

- [x] Pages collapse: `BacklitRowPage` + `BacklitCollectionPage` → one page taking
      `params`; playground routes follow (splat tail, forwarded blind).
- [x] `zoneKey` / `useView` / `useZone` / `useZoneRefresh` / `runAction` /
      `LinkComponent` / `NavigateFunction`: `rowId` → `params` (ordered tail in URLs,
      segments encoded).
- [x] Registry constants: `displayPrimitives` → `builtinDisplayPrimitives`,
      `inputPrimitives` → `builtinInputPrimitives`, `defaultIcons` → `builtinIcons`
      (`builtinBlocks` already fits).
- [x] `toRuns` renamed with peers vocabulary; "run" leaves the docblocks.
- [x] `BacklitNavigation` `menu` prop → `area`.
- [x] `hooks.ts` local `address` (a cache key, not an Address) renamed.
- [x] `useActionResult` renamed `useActionResponse`; stays internal to the package
      (decided 2026-08-04 — it exports from hooks for blocks, not from `main.ts`).
- [x] Prose sweep: transport → client; application/consumer → host; frame → shell;
      cold skeleton / held content → skeleton, loading state; menu → navigation.

## 4. Calendar extension (`packages/calendar`)

- [x] `TONES` hardcoded colours (`sky-500`, `emerald-500`, …) → theme CSS variables.
- [x] Follows contract/SDK renames (fields, params, remap); `CalendarNode.meta`
      flattens with the rest ([[0095]]).
- [x] Prose sweep; "role" vocabulary untouched (calendar's own, still live).

## 5. Playground host (`apps/playground`)

- [x] Server: two-route split → one catch-all per side with arity check
      (`needsRow` reads disappear); zone header untouched.
- [x] Client router: splat route; `rowViewRoute` naming dies with it.
- [x] Resources rewritten in settled vocabulary (`rowView('detail')` →
      `view('detail', { params: ['id'] })`, …); `orders/detail` stops faking with
      `.first()` and is addressed for real.
- [ ] `preferences.colors` authored but read by nothing — implement or drop.
      **(decide)**

## 6. Cross-cutting prose

- [x] Docblocks and comments across all packages swept against the retired-terms
      table — it is the inverse index for this whole checklist.
- [x] ADR 0008's reserved `rowActions` / `bulkActions` table-meta names are stale
      against the settled vocabulary; future table affordances get glossary-compliant
      names when they are built.

## Held (not in this sweep)

- needs / produces / projection / reveal — waiting on the zone rework.
- ADR titles are history and never edited.
