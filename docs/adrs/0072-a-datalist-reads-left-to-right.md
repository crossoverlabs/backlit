# 0072. A datalist reads left to right, and peers share a row

- Status: Accepted; renames and extends [[0069]]'s block
- Date: 2026-07-29

## Context

[[0069]] settled the block that shows one record through the fields chosen for it, and called it
`properties`. Two things about it need changing, and only one is cosmetic.

The name is the cosmetic one. `properties` reads as a bag of attributes; what the block actually is
is a *list of data* — a label and its value, one line each. `datalist` says that, and it names the
thing an author reaches for rather than the thing the payload contains.

The substantive change is the layout. [[0069]] said the block means *these fields of this record* and
left every question of how it draws to the renderer. That is right and it is not enough. The two
shapes a real record page uses are not interchangeable:

- **Label left, value right, one to a line.** How a record's details are scanned — an order's
  reference, its status, its channel. The eye runs down the right edge.
- **Label above value, several to a line.** How closely related fields read — a first and last name,
  an email and a phone. The pair is taken in together.

A renderer cannot choose between these, because the difference is not density or width. It is
whether the fields *belong together*, and only the producer knows that.

## Decision

**The block is `datalist`.** `properties` is gone, wire and API both, before anything consumed it.

**A field on its own is a row reading left to right.** That is the default and needs no authoring.

**Fields that read as peers are declared, one set per call:**

```ts
datalist()
  .setFields(customers.pick('name', 'email', 'orders', 'spent', 'joinedAt'))
  .withData(customer)
  .rows(['name', 'email'], ['orders', 'spent'])
```

```ts
meta: {
  fields: Field[]
  rows?: string[][]
}
```

**What is stated is peer-ness, not a column count.** The author says these fields belong together;
how many sit on a line, where the label goes, and what happens when the space runs out are all
decided by whatever draws them. A set of three peers is three across on a wide list and one under
another on a narrow one, and the payload is identical. This is what keeps [[0025]] intact: the arity
of a set is structure — which fields are peers — and never a `columns: 3`.

**A set is drawn where its first member falls in `fields`**, so one ordered list is what a reader
sees either way, and a field left out of every set simply stands on its own.

**The list answers to its own width, not the window's.** The same datalist is a wide band on one page
and a narrow column beside another ([[0071]]), so a left-to-right row stacks when its own container
is tight. Without that, an address in an aside is wrung out down the right-hand edge. This is a
rendering decision and is recorded only because it is the thing that makes one node serve both
placements.

## Consequences

- **[[0069]] stands otherwise.** A keyed projection over one record, no slot, terminal in a walk,
  empty values keeping their row — all unchanged. What changes is the name and the addition of
  `rows`.
- **`rows` is the second thing named `group` that is not `fields.group`**, and the name was chosen to
  avoid that. `fields.group` says *these fields are one property* and produces one value under one
  key ([[0068]]); `.rows()` says *these properties share a line* and changes no data at all. They are
  opposite directions and would have collided under one word.
- **Peer sets are advisory about content, binding about grouping.** A name in a set matching no field
  is ignored rather than throwing, because a stale name should leave a shorter row rather than take
  a page down; this is a rendering-time defect, not a structural one ([[0029]]).
- **The form block, when it arrives, wants the same statement.** A form with peers is the
  stacked-label layout and a form of single fields with descriptions is the settings layout — the
  same `rows` idea over the write side. That is an observation and not a commitment; forms are not
  designed here and nothing about them is recorded.

## What this does not say

It does not settle emphasis. [[0069]] left the bold total open and it stays open — a set of peers is
not a way to make one line heavier, and the likely home is a panel footer once panels have their own
affordances ([[0070]]).

Nor does it decide whether a peer set may be nested or overlap. One field belongs to at most one set
today because the walk takes the first that claims it; nothing needs more, and if something does it
is a decision with a screen behind it.
