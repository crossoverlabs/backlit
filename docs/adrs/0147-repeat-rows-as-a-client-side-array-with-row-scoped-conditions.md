# 0147. Repeat rows as a client-side array with row-scoped conditions

- Status: Accepted
- Date: 2026-08-19

## Context

Line-item screens are the center of admin forms: invoice lines, draft
order items, one group of fields repeated as many times as the user
needs. The rows submit as an array on one key. Adding a row changes no
server state and needs no server knowledge, so a round-trip per row is
pure cost. A condition inside a row must read that row: this row's gift
note follows this row's gift flag, not another row's.

## Decision

The repeater is a form block with a key and a row template. The form
mints it — `formBuilder.repeater('lines')` — and the repeater mints its
own row blocks the way the form mints `fields()`: row field names compile
against the array element type of the action's input. The same shape, one
level down.

Rows submit as an array of objects at the repeater's key. Values address
by index — `lines.0.quantity` — which the action's dotted error paths
already speak ([[0083]]).

A condition on anything inside a row reads paths against the row, with
the row as root ([[0144]]). The visible data masks per row ([[0145]]): a
concealed row field keeps its value as memory and leaves that row's
payload. From outside, `some` quantifies over the rows.

Adding and removing rows is a client edit of the draft. No request is
made. The client carries a row's values and produced content with the
row, not with its index, so removal re-indexes without mixing rows.

Zones do not sit inside rows. A row field whose data follows another row
value uses a lookup with row-relative needs, so no row index ever reaches
the wire.

## Consequences

- The action's schema validates rows as `array(object)` and its errors
  land on the failing row's field.
- One template serves every row; per-row behavior is data, not authored
  repetition.
- A condition inside a row cannot reach form-level values. The need has
  not appeared; if it does, the scope rule is the place to extend.
- The React renderer builds on `useFieldArray` with kept values, which
  the prototype proved against row add, remove, and per-row reveal.
