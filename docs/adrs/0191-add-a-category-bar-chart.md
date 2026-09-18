# 0191. Add a category bar chart

- Status: Accepted; a chart kind under [[0175]] and [[0190]]
- Date: 2026-09-18

## Context

The page of a newsletter shows the send progress as four stat widgets: the recipients,
the queued emails, the sent emails, and the emails that bounced or failed. The three
states are the parts of the recipients. Four separate numbers do not show that, and
they do not show the share of each state.

[[0175]] sets the method for a new kind: take the Tremor component of the same name and
put each prop into the fields, into the options, or out by rule. [[0190]] puts the
component in the design system.

## Decision

Add a `category-bar` chart. It follows the `CategoryBar` of Tremor.

**Where each Tremor prop went.**

| Tremor prop | Backlit place |
| --- | --- |
| `values` | `fields.values`: number fields of one record, one segment each |
| `showLabels` | `options`, with the default of Tremor |
| `marker` | `options`: a value and an optional tooltip text |
| `marker.showAnimation` | out: the component decides it |
| `colors` | out: theme tokens by segment index |

The design system component has three props that Tremor does not have. `categories`
gives the name of each segment, and with it the bar has a legend. `legendLayout`
selects a list of rows or one row. `valueFormatter` formats each number. On the wire,
`legendLayout` is an option. The names and the formatter come from the fields.

**Authoring.**

```ts
widget()
  .setTitle('Send progress')
  .setChart(
    charts
      .categoryBar(progress)
      .setFields({
        values: [
          fields.number('sent', { label: 'Sent', format: 'integer' }),
          fields.number('queued', { label: 'Queued', format: 'integer' }),
          fields.number('bounced', { label: 'Bounced', format: 'integer' }),
        ],
      })
      .setOptions({ showLabels: false })
  )
```

- The input is one record and not a list of rows. Each number field reads one segment
  from the record. The node has the record in `data`, with only the values of its
  fields.
- The author selects the segments and their order. A segment is there when its value is
  zero, and it keeps its colour, because its index does not change. A list of rows from
  a query with `GROUP BY` does not give this. The input of rows waits until a dashboard
  needs segments that the data decides.
- The label of a field is the name of its segment. The first field formats each number.
- `setOptions` takes `showLabels`, true by default, `legendLayout`, `vertical` by
  default, and `marker`. The node has only the options that the author set.
- The chart has no `onClick`. A segment takes no pointer events.

At least one value, and the kind of each value, are checked at emit.

**Rendering.** The renderer always gives the component the `categories`, so the legend
is always there. A bar with no names cannot be read. The names and the values are the
accessible name of the bar. A value that is no quantity draws as zero.

## Consequences

- `category-bar` enters `Charts`, the `charts` factory of the SDK, and the chart
  registry of the client.
- It is the first chart kind with a record in `data`. A renderer of a host must not
  assume that `data` is a list.
- The page of a newsletter draws its send progress as one widget with a category bar.
