# 0200. Add an indicator display variant with a derived hue

- Status: Accepted; amends [[0053]] and [[0165]]; follows [[0119]] and [[0132]]
- Date: 2026-09-23

## Context

A category name, a queue name, a label: a coloured mark before the value tells records
apart at a glance. The colour comes from one of three places:

- The developer knows the meaning at declaration. A queue named `urgent` is a warning.
- The end user picked the colour, and the row stores it as a hex string. A label in
  GitHub or Linear works this way.
- Nobody stored a colour, and the marks must still differ from each other.

[[0053]] forbids a literal colour in protocol data, so the theme owns the palette. The
rule is about a colour a developer writes. A colour the end user chose is record data
the theme cannot know.

The text field has no display variant today. [[0165]] left the registry open for a
way of showing a text value. An indicator is one: the value stays a string, and only
how it is shown changes.

## Decision

**Variant.** `indicator` is added to the text display variants and to the enum display
variants.

```ts
export interface TextDisplayVariants {
  indicator: 'indicator'
}

export interface EnumDisplayVariants {
  badge: 'badge'
  text: 'text'
  indicator: 'indicator'
}
```

**Options on the text field.** `tone` is one of the five of [[0053]]. `color` is a CSS
colour string. The type is a union on the variant, so both are accepted only with
`indicator`.

```ts
export type TextField = FieldBase &
  GetFieldRoleOptionsFor<'text'> & {
    kind: 'text'
    format?: TextFormat
  } & ({ displayVariant?: undefined } | { displayVariant: 'indicator'; tone?: Tone })
```

The options travel by the presence rule of [[0132]]. `tone` is static on the node or
per record beside the value. `color` is per record only: the authoring type has no
static `color`, so a developer's literal colour cannot reach the node. That keeps
[[0053]] intact.

```ts
// the meaning is known at declaration
fields.text('queue', { label: 'Queue', displayVariant: 'indicator', tone: 'warning' })

// the colour is stored on the row
fields
  .text('name', { label: 'Category', displayVariant: 'indicator' })
  .configure((row) => ({ color: row.color }))
// on the wire: { value: 'Bugs', color: '#d73a4a' }
```

A per-record `tone` or `color` on a text field without the indicator variant is a
defect: reported, and the value left out.

**The renderer's rule.** The renderer draws the mark in this order:

1. `color` on the value: the colour as given.
2. `tone` on the node or on the value: the theme token of that tone.
3. Neither: a hue derived from the value. The renderer hashes the string with djb2 and
   indexes the theme's indicator palette with the hash modulo the palette size. The
   same value gives the same hue on every render, every page and every record.

The derived hue is the default, and it lives in the renderer. The server sends the
value only. A hash of a short string costs nanoseconds, so no memo is needed.

**Enum.** The enum indicator variant draws the mark in the option's tone before the
option's label. An option without a tone gets a hue derived from the option's value.
That differs from the badge variant, where [[0053]] makes an untoned option neutral. A
neutral mark on every option would show nothing.

**Design system.** The design system gets an indicator palette of eight hue tokens,
defined for light and dark. The renderer indexes into it. A host changes the hues
through the tokens, and the palette stays the host's.

**The shape of the mark.** A dot, a square or a bar is the renderer's decision. The
protocol says only that the value carries an indicator.

## Consequences

- A ref that displays through a text field with the indicator variant gets the mark
  without a change.
- The first text display variant exists. `displayVariant` on a text field says how the
  value is shown, as [[0165]] intended.
- `color` is the first protocol value that holds a literal colour. It is always record
  data, never declaration.
- The number of hues is fixed at eight. Two values that hash to the same index share a
  hue. That is accepted: the mark helps a person scan, it does not identify.

## Not in this record

- An icon as the indicator, drawn through the icon registry of [[0182]].
- An input control for the colour.
