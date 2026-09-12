# 0174. Add a tabs block with local state

- Status: Accepted; a container under [[0055]] and [[0070]]; the density word of
  [[0159]]; closes CRM gap 7 and newsletter gap 10
- Date: 2026-09-12

## Context

A record page holds more than one band of content that a reader takes one at a time:
an issue's overview, its links, and its recipients; a property's details, its viewings,
and its documents. Stacked panels put every band on one long page, and the reader
scrolls past what they did not come for.

[[0168]] settled what tabs are not. A filtered view of one list is a filter control,
drawn by the segments block. Tabs switch between different content. Only that case is
this record.

Every tab header in the products this work reads, Stripe, Linear, Shopify, and GitHub,
carries the same members: an icon, a title, and a count that reads as text or as a
badge. The header stretches across its container or hugs its tabs, and draws at a
normal or a compact size.

## Decision

**A `tabs` block.** A container of named tabs, each holding any block.

```ts
export type TabsNode = {
  kind: 'tabs'
  /** The tab that opens first. Absent means the first one. */
  initial?: string
  /** `full` stretches the tabs across the list; `condensed` hugs their content. */
  width?: 'full' | 'condensed'
  /** Smaller tabs, for a header that must not dominate. */
  density?: 'compact'
  slots: { tabs: TabNode[] }
}

export type TabNode = {
  /** The stable name the block opens the tab by. Unique within the block. */
  name: string
  title: string
  /** An icon name resolved by the client's registry ([[0052]]), never a glyph. */
  icon?: string
  /** A count beside the title, formatted in the client's locale. */
  count?: number
  /** The meaning of the count; the theme picks the colour ([[0053]]). */
  countTone?: Tone
  /** `badge` draws the count as a pill. Absent, it draws as muted text. */
  countVariant?: 'badge'
  slots: { content: (Block | ZoneNode)[] }
}
```

- A tab's content slot is a section's: any block, and a zone. The block is a container,
  so it resolves like a panel and bubbles a zone on a partial request ([[0056]]).
- The count is a number. The renderer formats it, the rule of the stat ([[0172]]) and
  the segments block ([[0168]]).
- `width` and `density` are presentation, not a screen named in the protocol
  ([[0025]]). The look of the header, a pill list or an underline, is not on the wire.
  The renderer picks it, and picks the underline for `compact`.

**The active tab is local state.** The renderer holds it, starting from `initial` or
the first tab. It does not enter the URL, the back button does not undo a tab change,
and a link cannot open a page on a tab. A tab change fetches nothing: every tab's
content arrives with the view, and a zone inside a tab refreshes on its own state as
anywhere else.

This is the simple choice, taken on purpose. The URL choice needs an address on the
node and a state atom of its own, and no journey needs a deep link to a tab yet. When
one does, the block gains an address the way the segments block carries one, and the
local state becomes the fallback for a block without one.

**Authoring.**

```ts
tabs([
  tab('overview', 'Overview').setIcon('insights').setContent([...]),
  tab('links', 'Links').setCount(12).setContent([...]),
  tab('recipients', 'Recipients')
    .setCount(3, { tone: 'danger', variant: 'badge' })
    .setContent([...]),
])
  .setInitial('overview')
  .setWidth('full')
  .setDensity('compact')
```

`tab(name, title)` takes the two required members. A tabs block with no tab, two tabs
with one name, or an `initial` that names no tab refuses at build with a branded error.

**Rendering.** The design system's tabs component draws the header and the panels.
The tab draws its icon, its title, and its count, as text in the muted colour or as a
badge in the count's tone. Only the active panel's content is in the tree, so a zone
in a closed tab neither fetches nor renders until the tab opens.

## Consequences

- `tabs` enters `Blocks`. `tabs()` and `tab()` enter the SDK.
- A tab is not a block. It has no `kind`, sits only in a tabs block, and nothing
  renders it through `BacklitNode`.
- A reader with no screen takes the tabs in order, each under its title, as it takes
  a section's regions.
- CRM gap 7 and newsletter gap 10 close.
- A deep link to a tab is a later record, and it adds to this node rather than
  changing it.
