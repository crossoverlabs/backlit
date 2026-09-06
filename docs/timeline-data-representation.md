# Timeline data representation

## Core idea

Backlit needs to support two ways to supply data to a fixed component.

### Uniform records

The same fields interpret every row. This is the current table and list model.

```ts
list(customers).setFields({
  leading: fields.text('initials'),
  title: fields.text('name'),
  description: fields.text('email'),
  meta: fields.enum('status', statuses),
  trailing: fields.date('createdAt'),
})
```

The serialized node contains shared fields and row data.

The rows can contain computed properties.

```ts
const customers = records.map((customer) => ({
  ...customer,
  displayName: `${customer.firstName} ${customer.lastName}`,
}))

list(customers).setFields({
  title: fields.text('displayName'),
})
```

Backlit does not automatically provide filtering or sorting for `displayName`. The application owns that behavior.

### Polymorphic records

The display meaning can change for each row.

For example, one list can contain a user, an invoice, and a file.

```js
[
  {
    leading: /* avatar */,
    title: 'Rakesh',
    description: 'rakesh@example.com',
  },
  {
    leading: /* invoice icon */,
    title: 'Invoice INV-2041',
    meta: [/* overdue badge */],
    trailing: '$89.00',
  },
  {
    leading: /* file icon */,
    title: 'contract.pdf',
    description: '2.4 MB',
  },
]
```

There is no useful shared field configuration here. Each row must carry enough information to render its own positions.

The exact Backlit API and serialized value shapes for this mode are not defined yet.

## Fixed components can support both modes

Uniformity is about how the position values are produced. It is not a property of the visual component.

A list can keep these fixed positions.

```js
{
  leading,
  title,
  description,
  meta,
  trailing,
}
```

A timeline can keep these fixed positions.

```js
{
  marker,
  time,
  title,
  description,
  meta,
  body,
}
```

Each component can accept either shared fields and data or self-contained rows. Both inputs produce the same visual component.

Fixed positions are not a problem. They become a problem only if every position accepts arbitrary blocks and layouts. Polymorphism must mean different supported content inside fixed positions. It must not mean a completely different layout for every row.

## List versus timeline

Polymorphism does not separate a list from a timeline.

A list communicates that its items belong together. A timeline communicates that its events happened in a temporal sequence.

A timeline therefore has:

- Event time
- A rail
- A marker on the rail
- Temporal meaning between adjacent items

A list has:

- Generic leading and trailing positions
- No required time
- No relationship between adjacent rows

Both can be uniform or polymorphic.

The current Backlit list is uniform by design. Real-world lists are not always uniform. Search results, notification inboxes, and command results are common polymorphic lists.

Whether Backlit adds a polymorphic input mode to the current list is still an open decision.

## Direct and constructed values

A displayed value can come directly from one field.

```text
status -> Paid
amount -> $89.00
createdAt -> 5 Sep 2026
```

It can also be constructed from several values.

```text
actor + amount + product
    -> Rakesh made a payment of $89.00 for All Access
```

A constructed sentence is application presentation logic. The application must produce it.

Backlit does not need loops, conditions, pluralization rules, or translation rules in its protocol.

## Annotated text

Sometimes the final sentence needs links or badges inside it.

The application first creates the complete translated string with named tokens.

```ts
const text = t('timeline.payment_captured', {
  actor: '%actor',
  amount: money.format(event.amountMinor / 100),
  product: '%product',
})
```

The English translation might produce:

```text
%actor made a payment of $89.00 for %product
```

Another language can move the tokens:

```text
For %product, %actor paid $89.00
```

The value then includes the annotations used by that text.

```js
{
  text,
  annotations: {
    actor: {
      kind: 'link',
      text: event.actor.name,
      resource: 'users',
      view: 'detail',
      args: [event.actor.id],
    },
    product: {
      kind: 'link',
      text: event.product.name,
      resource: 'products',
      view: 'detail',
      args: [event.product.id],
    },
  },
}
```

The constraints are:

- The application creates the complete sentence.
- The translation system controls grammar and token order.
- Backlit replaces named tokens with supported rich elements.
- Backlit does not use text offsets or slicing.
- Annotations belong to the text value that uses them.
- Annotations are not stored separately from a collection of rows.

The exact helper API for producing this value is not defined.

## Other timeline positions

The current intent is:

- `marker` can show a default dot, icon, avatar, or thumbnail.
- `title` can contain plain or annotated text.
- `description` can contain plain or annotated supporting text.
- `meta` can contain compact values such as text, links, dates, or badges.
- `time` contains the event time.
- `body` contains longer content or change details.

An avatar in the rail belongs to `marker`.

An avatar attached to a linked user name belongs to that inline user reference. The same rule applies to a product thumbnail attached to a linked product name. The exact serialized representation for compound references is not defined.

## Storage versus display

The application should normally store event facts.

```js
{
  type: 'payment.captured',
  occurredAt: '2026-09-05T10:00:00Z',
  actorId: 42,
  paymentId: 'pay_9',
  data: {
    amountMinor: 8900,
    currency: 'USD',
    productId: 72,
    cardLast4: '4242',
  },
}
```

It should not normally store the translated sentence.

```text
Rakesh made a payment of $89.00 for All Access
```

A server-side presenter maps the stored event to the fixed timeline positions.

```ts
function presentPaymentEvent(event, locale) {
  // Load related data.
  // Check permissions.
  // Format currency.
  // Translate the sentence.
  // Add annotations.
  // Return the timeline position values.
}
```

Backlit serializes that presentation. The client renders it without knowing what `payment.captured` means.

## Current conclusions

- Keep shared fields and row data for uniform displays.
- Use self-contained rows when the display schema changes per item.
- Do not add a variant registry only to reduce repeated JSON.
- Lists and timelines can both support uniform and polymorphic input.
- Keep fixed semantic positions for each component.
- Do not allow arbitrary per-row layouts.
- Use annotations only when rich elements must appear inside constructed text.
- The exact timeline API, item value shapes, compound reference shape, and `body` limits remain open.
