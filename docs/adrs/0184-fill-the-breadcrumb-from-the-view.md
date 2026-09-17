# 0184. Fill the breadcrumb from the view

- Status: Accepted; widens [[0051]]
- Date: 2026-09-17

## Context

The page header names the page from the view's own title ([[0051]]). It says
what the page is and never says where the page sits. A person who opens a record
from a link has no way to get back to the list it belongs to, and no way to see
what the record belongs to.

Two different things are called a breadcrumb.

- A location trail says where the page sits in a structure. It is the same for
  every visit to the same address.
- A history trail says how this person arrived. It differs per visit.

A history trail is empty on a deep link and empty after a refresh, and it makes
one address draw two different headers. This decision is about the location
trail alone.

### Who can know the trail

[[0004]] keeps routing out of the protocol, so the renderer never sees the shape
of a URL. A URL is also not a hierarchy. The manifest knows the area a resource
belongs to and the navigation entry that points at it, and it holds nothing
about a record. The view's resolver knows everything, because it has the record
loaded already.

[[0002]] keeps out data a renderer can infer, so the question is what the
renderer can build on its own. From the manifest it can find the navigation
entry for the current resource, and from the view it has the title. That is
enough for a trail of exactly two levels, and a back office is full of three:
a list, a record, and a form over that record. The renderer has no way to know
that the record sits between the other two, so it builds a trail that silently
leaves the record out.

A trail is also authored navigation information, which this codebase does not
infer anywhere else. A navigation entry names its label ([[0037]]) and a view
names its title ([[0051]]), and the two stay independent on purpose.

### A crumb is not always a label

A crumb for a record has to show what the record is. An invoice's crumb shows
its number and its current status, and the status is a badge. A label cannot
carry that, and a second way to draw a value would be a second set of field
primitives, roles and formats.

A field already carries navigation. `FieldBase.link` holds the address, and a
linked field's value carries its own args and search beside the value. A field
in a crumb therefore links with no new type and no new renderer path.

## Decision

The view carries the breadcrumb, resolved.

```ts
// ViewNode
breadcrumb?: {
  /** The trail above this page: addresses with labels, never fields. */
  ancestors: VisitTarget[]
  /** The page's own record, drawn through its own fields. */
  record?: {
    fields: Field[]
    data: Record<string, unknown>
  }
}
```

The two halves have two types, because they are two different things. An
ancestor is an address with a label. The record is a run of fields over one
record, which is the same pair of members a datalist holds, so every field
primitive, variant and link behaves the same way here. A status draws as a badge
through the enum's own `badge` display variant, the way it does in a table.

There is no role selection. A role is `display` or `input`, and a crumb only
ever displays.

The trail is resolved in the response. A parent address alone would make the
client request each ancestor to learn its label, and a record's label is not in
the manifest at all. The resolver that renders the invoice already holds the
customer's name. This is the rule rows and targets already follow ([[0127]],
[[0129]]).

`ancestors` is required and may be empty. An empty list with a record is
meaningful: the header shows the invoice number and its badge and no trail. A
breadcrumb with neither is left off entirely.

### The last crumb

`title` stays on the view. The header draws it, or the record's fields, and
never both.

| `breadcrumb`  | The header draws                        |
| ------------- | --------------------------------------- |
| absent        | `title`, then `description`             |
| with `record` | the ancestors, then the record's fields |
| no `record`   | the ancestors, then `title`             |

The third row is the ordinary case for a list view inside an area — "Settings /
Members", where "Members" is the view's title. The page is never left unnamed
and the title is never drawn twice.

`description` is drawn only in the first row. A trail and a sentence cannot
share one line: the sentence would take the room the crumbs need, and the trail
is the more useful of the two. A view that sends a breadcrumb keeps its
description for whatever else reads a view node, and the header leaves it off.

### What an ancestor cannot do

An ancestor that is itself a record gets a label and an address, not fields.
"Customers / Acme Corp / INV-1042" names the customer with
`visitTo(customerShow, [id], { text: customer.name })`. It cannot carry a badge.
Only the page a person is on gets fields.

### Inert members

`VisitTarget` carries `mode` and `primary` ([[0157]], [[0183]]). Neither means
anything on an ancestor: a crumb always opens a page, and a crumb has no weight.
The renderer does not read them. They are accepted as inert rather than removed,
because a narrower type would be a second visit type to keep in step with the
first.

### The header

The header stays one line ([[0051]]). The ancestors give way first when the line
is too short, and the last crumb stays, because the last crumb is what names the
page. No other rule is needed, and the two halves are what make that true: the
ancestors are the part that can be left out without the header losing its
meaning.

A modal and a drawer need no rule. A view opened over the page renders through
the view dialog and not through the shell, and only the shell draws the page
header. A request from inside a dialog already carries the mode, so a resolver
can leave the breadcrumb out for a surface that will not draw it.

## Consequences

- A person can get from a record back to the list it belongs to, and can see
  what the record belongs to.
- A view that wants a trail declares one. No app gets a trail without an edit.
- A crumb label can cost a query. An invoice under a customer needs the
  customer's name, which the invoice resolver may not otherwise load. That cost
  lands on the author.
- The record half needs no new drawing code. It is fields and values, so a
  status badge in the header is the same badge the table draws.
- An ancestor is a complete address, so it carries search state ([[0169]]) and
  can lead back to the filtered list the person came from.
- The design system already has a breadcrumb component. Nothing is added there.
