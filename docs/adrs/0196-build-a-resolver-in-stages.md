# 0196. Build a resolver in stages

- Status: Accepted
- Date: 2026-09-22

## Context

The callback of a view, a zone, or a lookup does its work in one run of mixed
statements. A builder is made inside the argument of another builder, so the
page is one expression. The report view of the newsletter demo is such an
expression of about 150 lines, and the dashboard is one of about 180.

The other work has no fixed position either. Of the twelve views of the demo,
some set the page title as the first statement, one sets it after the record
loads, and one sets it after the guard that redirects. A value computed from
the data sits inside the argument that reads it. A row list is mapped inside
the call that shows it. Six places choose between an empty list and a list of
blocks inside the argument of `setContent`.

A reader cannot see where the data ends and the layout starts, and an agent
that adds one block must read the full expression to find the correct
position.

## Decision

A resolver runs in stages, in this order. A stage that has no work is absent.

1. **Check the address.** The param checks that can fail before anything is
   read.
2. **Read.** `ctx.parse`, the `apply` calls that make the query, and the calls
   that get the data.
3. **Guard.** The failure or the redirect that the data decides.
4. **Derive.** The values computed from the data, which includes the mapping
   of rows.
5. **Describe the page.** `setTitle`, `setDescription`, and `setBreadcrumb` on
   the view builder.
6. **Build.** One const for each builder, the leaves first.
7. **Compose.** The return, which puts together the consts and makes no
   builder.

Stage 2 and stage 3 can alternate, because a second read can need the result
of the first guard. The stages after stage 3 run one time, in this order.

**One const for each node of the page.** A block, a widget, a chart, and a
target get a const, and no one of them is made inside the argument of another,
except in the composition of stage 7. A target that takes a row callback
follows this rule too.

**A field is not a node of the page.** A field, a field group, and a part of a
form, which is `form.fields` and `form.repeater`, stay in the argument that
reads them. A const for one of them gives it a second name and moves it away
from the block that shows it.

**A file of callbacks declares no field.** Each field of a resource is in the
array of its `defineResource` ([[0197]]), and a callback reads it with
`resource.get` or `resource.pick` ([[0120]]).

**A dialog is a separate const.** The object or the callback that `setDialog`
takes is declared before the target that holds it. A dialog is a part of the
page that has its own text, and a future dialog API will make this a builder.

**An action is different.** It has no builder, thus its stages are: check the
address, do the work, branch on the result, and answer.

**A lookup** has stage 1, stage 2, stage 6, and stage 7. Its composition is
`lookup.setFields(...).withData(...)`.

A resolver that returns one builder with no builder in its arguments is a
composition already, and it does not change.

## Consequences

- Each node of a page has a name. The report view gets about ten names and the
  dashboard about fifteen. A name that describes the part is the goal, for
  example `deliverySection`, not `section1`.
- A `resource.ts` holds the resource with each of its fields ([[0197]]) and its
  state atoms. A file of callbacks holds callbacks.
- The composition of stage 7 shows the shape of the page, as the one
  expression did, but each part of it can be read on its own.
- A conditional list of blocks is a const of stage 6, not a condition inside
  an argument.
- A target that reads a row gets its row type from the block that holds it.
  A const has no such position, thus its callback must name the type, which is
  `(row: (typeof rows)[number])`. One target in the list of subscribers names
  it already, for the same reason.
- The demo apps follow the stages. An example of the documentation shows one
  API and stays as short as it is, because a reader who learns one block does
  not need the stages to read it.
- The actions of the demo follow their order already, thus no action changes.
