# 0197. Declare every field in the resource

- Status: Accepted; amends [[0122]]
- Date: 2026-09-22

## Context

[[0122]] models one resource per database table and says that every field
declaration lives in one module, named after the data it describes. It answers
where the columns of a table go. It does not answer where a field goes when it
is not a column: the field of a dialog, the axis and the series of a chart, the
two columns of a bar, and an aggregate that a report shows.

The newsletter demo put fourteen such fields at the top of its files of
callbacks. A reader who wants the fields of a resource had to open each of
those files, which is the problem [[0122]] solved for columns and left open for
everything else.

The same files also declared one field two times. The dashboard declared a rate
under the name `openRate` three times, with the labels `Open rate` and `Opens`
and one more copy. Each copy was written where it was read, thus no reader saw
that the three existed.

## Decision

**A resource is the fields that show its data, not the columns of one table.**
A table still gets a resource ([[0122]]), and a resource can declare more than
the columns. An aggregate, a computed value, and the field of a dialog are data
of the resource that shows them.

**Every field that a callback of a resource reads is declared in the array of
its `defineResource`.** No file of callbacks declares a field.

**The array has two parts.** The columns of the record come first. A comment
then separates them from the aggregates, the computed values, and the other
fields. Each part keeps the order that its page shows.

```ts
export const newsletters = defineResource('newsletters', [
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Subject' }),

  // Not columns: the report, the send progress, and the Send test dialog.
  fields.number('clicks', { label: 'Clicks', format: 'integer' }),
])
```

**One name, one field.** `defineResource` refuses two fields under one name, and
a field has no method that changes a label, thus a second label needs a second
declaration. That is not possible in one array, which makes each such case a
question to answer rather than a copy to write. Two answers the demo needed:

- A stat widget shows the title that `setTitle` gives it and never the label of
  its field ([[0172]]). The field gives the format. Thus one number field and
  one rate field serve each stat of a page.
- A block that shows the same column as another block uses the same label. The
  legend of a chart reads `Open rate`, the same as the column of the table.

**A field group that calls `resource.pick` stays beside the resource.** It
needs the resource to exist, thus it cannot be in the array. It is exported
from the same file, under the same separating comment.

## Consequences

- The fields of a resource are in one array, in one file. An agent that adds a
  block reads that array and picks, and it declares a field only when the
  resource has none that fits.
- The demo lost five duplicate declarations: three rates and one count of the
  dashboard, and one date of the newsletters resource. The date showed that the
  column `updatedAt` was declared with a display that nothing read.
- A resource that a table does not back is still a resource. The rule of
  [[0122]] becomes a sufficient reason for a resource, not the only one.
