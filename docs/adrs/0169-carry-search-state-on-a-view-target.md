# 0169. Carry search state on a view target

- Status: Accepted; extends the link value of [[0128]] and [[0157]]; the state
  shape of [[0110]] and [[0124]]; the adapter of [[0112]] takes the surface; renames
  the bar list's click of [[0164]]
- Date: 2026-09-11

## Context

A dashboard tile and a bar in a bar list lead to the list behind them: the bounced
subscribers, the deals at one stage. A view target carries `resource`, `view`, `mode`,
and `args`. It carries no search state, so a link cannot name a filter value
([[0164]]). The URL grammar for state exists ([[0124]]), and both sides hold one
`SearchParams` type with one parse and one stringify pair ([[0111]]). The host router
already reads and writes that object ([[0112]]). Only the target and the two router
seams are missing the member.

## Decision

**A view target value carries `search`.** `LinkTargetValue` gets
`search?: SearchParams`. A visit control value has it too, because it extends the link
value. It is a row field ([[0155]]): each bar leads to its own value, so the registry
member does not change.

```ts
{ kind: 'link', resource: 'deals', view: 'list' }          // the registry member
{ target: 0, search: { f: { stage: 'offer' } } }            // the row value
```

**The SDK builds it from filter values.** `linkTo` and `visitTo` accept `filters` in
their options, beside `mode`. The keys are the filter names the target view registers
at the view scope, and each value is that filter's parsed value: the value
`ctx.parse` gives the resolver. The type reads both off the view definition, so an
unknown name or a wrong value does not compile. `filters` is a value or a function of
the record, as `args` is ([[0132]]). `mode` stays static.

```ts
widgets.barList(pipeline).setFields(stageFields).onClick(
  linkTo(() => dealList, [], { filters: (row) => ({ stage: [row.stage] }) })
)

visitTo(subscriberList, [], { text: 'Bounced', filters: { status: 'bounced' } })
```

**Every filter kind spells its own value.** A filter builder gains `STRINGIFY`, the
mirror of `PARSE`: it turns the parsed value into the URL value, one string or an
array of strings. The select returns the option value or the array. The toggle returns
`true` or `false`. The period returns the unit. The date range returns `from..to` with
an open side empty. The client controls already write these spellings; the builder
holds the second copy, as the grammar pair does ([[0111]]), and the tests pin both.

At emit, the link reads the target view's filter atoms, finds each named filter, and
stringifies its value under the filters keyword at the view scope:
`{ f: { stage: 'offer' } }`. A name the target does not register is an authoring
error and throws. A value that stringifies to nothing is left out. An object with
nothing left emits no `search`.

**The client passes the object through.** `LinkComponent` and `NavigateFunction` get
`search?: SearchParams`. The field link, the bar list link, the table row click, and
the visit controls hand the member to the host. The host gives it to its router as the
search object. The host's parse and stringify functions are Backlit's, so no side
converts a string.

**A dialog has its own search state through the same seam.** A router host opens a
dialog as a masked navigation ([[0138]]): the page's location stays real underneath,
and the host keeps each open dialog as one entry in history state. One adapter that
reads one location cannot serve the page and the dialogs at the same time. So the
adapter of [[0112]] takes the dialog's position in that stack, or `undefined` for the
page: `useRead(dialog)` and `write(next, dialog)`. `BacklitViewDialogs` provides the
position to each dialog it draws, `useSearchParams` passes it, and the synchronizer
passes the writer's. The host reads and writes the page's location for the page, and
the `search` of the entry at that position for a dialog. A dialog write replaces the
entry and the mask together, so the address bar shows the dialog's current URL. A
dialog link puts its `search` on the entry it opens. The position, not the top of the
stack, is the identity: a dialog underneath keeps reading its own entry while another
is open over it. Nothing under a dialog changes: the view fetch, the zone fetch, the
filter bar, the segments, the sort, and the pagination all go through the one hook and
the one synchronizer.

**The bar list's click is `onClick`.** [[0164]] named it `onBarClick`. The builder
is the bar list, so the bar in the name says nothing. The table and the item list keep
`onRowClick`.

## Consequences

- A tile or a bar leads to a filtered list with one option on the link. The CRM
  pipeline bars and lead source bars get their links with no resolver change.
- The wire form is the state object, not a query string. A string would only be
  parsed back into the object on the client.
- A link without `search` lands on the view with an empty state, as it does now.
- The parsed value is the one input shape for a filter. The resolver reads it, and a
  link writes it. No author spells a URL value.
- A view definition exposes its registered atoms, because a link needs them at emit.
  `Linkable` accepts a view with any atoms: the old constraint defaulted the atoms
  to none, and a view with atoms compiled only through the built declaration file,
  which hides private fields.
- A dialog view reads and writes its own URL. A filter change inside a dialog is a
  history entry, and a reload opens the dialog view as a page with its current search.
  Before this, a control inside a dialog wrote to the page's URL underneath.
- CRM gap 43 and newsletter gap 17 close.

## Not in this record

- A filter registered on a zone. The link writes the view scope only.
- Sort and page state on a link.
- `search` on a redirect target.
- A link on the stat widget.
