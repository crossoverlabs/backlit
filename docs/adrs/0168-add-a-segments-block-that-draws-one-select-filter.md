# 0168. Add a segments block that draws one select filter

- Status: Accepted; applies [[0022]] and [[0028]]; uses the state rules of [[0123]] to
  [[0126]]
- Date: 2026-09-11

## Context

A list that people switch by status, Drafts, Scheduled, Sent, is one list with one
filter. Every product draws that filter as a row of buttons above the list, one
pressed, with "All" first and a count on each. The Backlit filter bar draws a select
filter as a dropdown in the panel header, and collapses it behind a button when other
filters exist.

The design guidance is settled on what this control is. Carbon, GitLab, and Atlassian
say a filtered view of one list is a filter control, not tabs. A tab switches between
different content; this switches one list between values of one field. Only the
drawing differs from the bar.

Two shapes were possible: a display variant on the select filter that the bar draws
differently and places in a row of its own, or a block that draws one filter and is
placed by the author. The variant needs the renderer to decide placement, has no place
for counts, and adds a special case to the bar. The block has none of these problems.
[[0022]] already separates declaring a filter from placing its control, and this block
is that rule applied.

## Decision

**A `segments` block draws one select filter as a row of buttons.** The author places
it like any block, above the list it filters.

```ts
const list = issues.view(
  'list',
  {
    filters: defineFilters([filters.text('search'), filters.select('audience', audiences)]),
    status: defineFilters([filters.select('status', issueStatus.options)]),
  },
  async (ctx, view) => {
    const { filters, status } = ctx.parse(view)
    const [rows, counts] = await Promise.all([repo.list(filters, status), repo.countByStatus()])

    return panel([
      segments(view.state.status, {
        counts: { all: 100, draft: 90, scheduled: 10 },
        labels: { all: 'All issues', draft: 'Drafts' },
      }),
      table(rows).setFields(issues.pick('subject', 'sentAt', 'openRate')),
    ]).setFilters(view.state.filters)
  }
)
```

**The filter is its own declaration on the scope.** A scope may register several
filter declarations under the one keyword when their field names differ ([[0124]]),
and each declaration says where its control goes: one to the bar, one to the segments
block. The block takes the binding of a declaration that holds exactly one filter. The
URL atom, the zone scope, `ctx.parse`, the reset rules, and the refresh are the ones
the bar uses. The block writes the same value the bar would, under the same keyword in
the same namespace. Nothing new enters the search state, and the bar is untouched.

**The declaration must hold one select of cardinality one.** "All" is the empty value,
and a multi-valued select has no "All". A declaration with another filter kind, with
more than one filter, or with a `many` select is invalid structure and throws at
produce ([[0029]]). A filter option whose value is `all` throws for the same reason:
the key is reserved for the empty segment in `counts` and `labels`.

**Options.** `counts` maps an option value to a number, plus `all`. A segment with a
count draws it beside its label. When `all` is absent and other counts are given, the
"All" segment draws their sum. `labels` overrides the label of an option or of "All".
Both are optional. Both are per-request data on the block, which is why the block, and
not the declaration, carries them.

**The node** is the filters node with one filter and its own kind:

```ts
export type SegmentsNode = {
  kind: 'segments'
  resource: string
  view: string
  args?: string[]
  zone?: string
  keyword: string
  definesResult: true
  dependsOnResult: false
  filter: SelectFilter
  counts?: Record<string, number>
  labels?: Record<string, string>
}
```

**Rendering.** The row starts with "All", then the options in declared order. One
segment is current: the one whose value the URL holds, or "All" when it holds none.
Pressing "All" removes the value. The renderer registers the node as a state control
the way it registers the bar, so [[0126]] applies. The row is a single-select group
drawn with one design-system component, with the arrow keys moving between segments,
and it wraps when narrow. The block draws no label of its own; each block is its own
row, so two on one page do not run together.

## Consequences

- A status switcher is one declaration and one block. The status views are lazy
  because the filter always was: each value is a request for that value only.
- A shape with `except` on the bar's binding was considered and dropped: it changed the
  filter bar, the binding type, and the state getters to remove a filter that a
  separate declaration never puts there.
- Counts arrive with the response that drew the list, from one grouped query the
  resolver runs beside the list query.
- The bar is unchanged. The popup and the inline form know nothing about segments.
- A list can carry two segments blocks, each for its own filter, each its own row. The
  docs advise one.
- The newsletter issues list and the CRM leads list can use it as they are.

## Amendment (2026-09-17)

The row is drawn with the design system's segmented control, not with a toggle
group. A segment reports that it is the current one of the set, with
`aria-current`, which is what a segment is. A toggle button reports on or off,
which a segment is not. The row can never be empty, because "All" is a segment
of its own, so no guard answers for no value. A count is a badge composed into
the segment. Everything else in this record is unchanged.

## Amendment (2026-09-17)

A count carries a tone. The block takes `tones`, keyed the way `counts` and
`labels` are — by option value, plus `all` — and the renderer maps it to a badge
through the table the enum display already uses ([[0053]]).

Without it a count drew the same whatever it counted, so an "Active" count and
the "Active" badge in the table below it did not agree, though both stand for
one value.

The tone sits on the block and not on the filter option, for the reason the
counts do: it is per-request data. Putting it on the option was considered. It
would tie the segment and the field to one declaration, but a tone would then
reach every control a select filter draws, including the dropdown in the bar,
which nothing draws a tone in.

A count with no tone reads neutral. The `all` segment stands for no one value,
so it takes a tone only when the author names one.

## Not in this record

- A tabs block for different content on one page.
- A segments block over a filter of another kind, such as a toggle or a period.
- A count on the bar's own controls.
