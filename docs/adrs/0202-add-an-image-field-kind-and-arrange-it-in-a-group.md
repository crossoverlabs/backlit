# 0202. Add an image field kind and arrange it in a group

- Status: Accepted; extends [[0001]] and [[0018]]; follows [[0054]], [[0068]], [[0132]]
  and [[0198]]
- Date: 2026-09-23

## Context

A product has a thumbnail and a user has an avatar. A screen shows the image alone, in
a table column, or beside the name, in a list row and in a ref display. The store keeps
the image as a URL column, as a storage key the resolver signs into a URL, or in a
media table reached through a relation. In every case the value the field reads is
one URL string, and the resolver owns the signing, because that is host business.

Two designs were considered.

An image option beside a text value, per record, the way [[0132]] carries a currency
code: `{ value: 'Ada', image: url }`. It needs no kind. It also gives no image column
on its own, no image in a table without a name beside it, and no input later.

An image kind, and the composition through a group. [[0001]] deferred files until a
real requirement, and this is one. The value has a different behaviour: the renderer
fetches and draws it, and a later record gives it an upload input.

## Decision

**Kind.** `image` is added to the field registry.

```ts
export interface ImageDisplayVariants {
  thumbnail: 'thumbnail'
  avatar: 'avatar'
}

export type ImageField = FieldBase &
  GetFieldRoleOptionsFor<'image'> & {
    kind: 'image'
    /** The alternative text. Static on the node, or per record beside the value. */
    alt?: string
  }
```

The display role supports the kind. `thumbnail` is the default and draws a square.
`avatar` draws a circle. The input role does not support the kind: a form that lists
an image field reports a defect, as [[0119]] rules for an unsupported pair. An upload
is a transport decision and is a later record.

**Display.** The wire value is the URL string. The remapper reads the value for its
shape, the way [[0198]] reads a date:

- A string is the URL.
- An object with a string member `url` or `src` gives that member. A media library
  gives this shape.
- `null` and `undefined` are `null`.
- Anything else is a defect.

`alt` travels by the presence rule of [[0132]]. Static, it sits on the node. Per record,
each value carries it beside the URL: `{ value: url, alt: 'Ada' }`.

```ts
fields.image('thumbnailUrl', { label: 'Thumbnail' })

fields
  .image('avatarUrl', { label: 'Avatar', displayVariant: 'avatar' })
  .configure((row) => ({ alt: row.name }))
```

An avatar with a `null` value draws the design system's avatar fallback. A thumbnail
with a `null` value draws nothing.

**Image beside a value.** The composition is a group ([[0068]]). No new API exists for
it.

```ts
fields.group('product', [fields.image('thumbnailUrl'), fields.text('name'), fields.text('sku')], {
  label: 'Product',
})

fields.ref('author', () => users, {
  display: fields.group('author', [fields.image('avatarUrl'), fields.text('name')], {
    label: 'Author',
  }),
})
```

**Arrangement.** The group display today stacks every member. The renderer's group
display now places an image member before the other members: the image on the left,
the other members stacked to its right. [[0054]] permits this. The renderer arranges
the members of a declared group, and the rule it forbids is to infer a group from
siblings. A host that wants a different arrangement registers its own component for
the group kind, which is the escape hatch the group display already names.

**Filters.** None.

## Consequences

- A thumbnail column, an avatar in a list row and an avatar in a ref display come from
  one declaration on the resource.
- A ref that displays through a group with an image draws the image without a change
  to the ref.
- The resolver gives a URL. A signed URL, a base URL and a CDN are the resolver's
  business, and the field never learns a storage key.
- The remapper registry gains one display entry. The primitive registry gains one
  display primitive. The input role map has no `image` entry.
- The group display reads a member's kind to arrange it. That is the first place the
  renderer arranges by kind, and it stays inside a declared group.

## Not in this record

- An upload input and the file transport it needs.
- A gallery, a cover image on a record view, and an image in a widget.
- Initials as the avatar fallback, which need the name beside the URL.
- A width and a height beside the URL.
