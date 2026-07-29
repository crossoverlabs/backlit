# 0075. Kinds are open, blocks are closed

- Status: Accepted
- Date: 2026-07-29

## Context

[[0018]] made the field union augmentable, and `Blocks` and `Widgets` followed it ([[0058]]). Each
of those records answers one question — can a host add a *new* kind — and none of them answers the
other one it looks like it answered: can a host add to an *existing* kind.

They are different questions with different answers, and the code has been giving the right answer
to both by accident. `TableNode` is a `type` and so cannot be reopened; `Fields` is an `interface`
and so can. `FieldsFactory` extends `Macroable` and `TableBuilder` does not. Nobody decided that,
and a single keyword changed in a refactor would silently open every block in the protocol to
whatever anyone wanted to hang off it.

[[0074]] makes this urgent rather than tidy. An extension is now a thing someone installs, and the
first question its author asks is what they are allowed to reach.

## Decision

**A host may add kinds. A host may not add to a kind.** A calendar block, a calendar field, a
calendar widget — all fine, all first-class. A new property on `TableNode`, a new slot on
`SectionNode`, a new method on `TableBuilder` — refused.

**The rule is carried by the declaration form, not by review.** Two conventions, each of which makes
half of it structural:

- **Node shapes are `type` aliases; kind registries are `interface`s.** `TableNode`, `SectionNode`,
  `PanelNode`, `TextField` and the rest are `type`, which TypeScript will not merge across a module
  boundary. `Fields`, `Blocks` and `Widgets` are `interface`, which is the entire reason [[0018]]
  chose that keyword. Adding a member to the union is a language feature; adding a member to a node
  is a language error.
- **Factories are macroable; builders are not.** `FieldsFactory` and `WidgetsFactory` extend
  `Macroable` so `fields.calendarDate()` can exist. `TableBuilder`, `SectionBuilder`, `PanelBuilder`
  and every other builder are plain classes, so `table().useCalendarThing()` cannot.

**A block's API is what the block means, and it is closed because a renderer had to agree to it.**
Every property on `TableNode` is a claim every renderer of tables — web, mobile, an MCP viewer —
has to honour. A host adding one produces a payload only that host's renderer understands, which is
a fork of the protocol wearing the protocol's name. A new kind costs the existing renderers nothing:
they have never heard of it, they fall back ([[0031]]), and the extension ships the renderer that
does understand it.

**A kind registered in `Blocks` reaches every content slot, and that is the whole of the choice.**
There is no way to say a calendar may sit in a section but not in a panel, and there should not be
one: a slot narrowed by a knob is a slot whose vocabulary is decided at the call site. When a slot
must be narrowed, the narrowing is a *family* and a container named for it — which is what
`widget-group` already is ([[0057]], [[0058]]). An extension therefore chooses where it registers:
`Blocks` for something that stands anywhere, `Widgets` for something that also tiles inside a group.

## Consequences

- **The invariant is one keyword per declaration, so it can be reviewed by looking.** A node
  declared as `interface` is the bug, and it is visible without knowing why.
- **A host that needs a property on a table has to ask for it.** That is the intended cost. The
  answer is a change to the protocol with a record behind it, or a block of their own that is not a
  table — not a private widening nothing else can read.
- **Narrowing a slot arrives as a container, never as a flag.** If sections one day hold only
  certain blocks, that is a section family with its own registry and a container named for it, on
  [[0057]]'s test — not an option on `SectionNode`.
- **`Macroable` on the two factories is load-bearing and stays.** It is not a convenience for
  built-ins; it is the only door a host builder comes through, and the `keyof InstanceType<T>`
  constraint on `macro` means the door only opens once the matching `declare module` exists.

## What this does not settle

**Whether an extension may replace a built-in kind's renderer.** It can, today: the client merge
order ([[0074]]) lets an extension's `blocks.table` override `TableBlock`. Whether that is a
capability worth having or an accident worth closing has not been argued, and no extension has
wanted it yet.
