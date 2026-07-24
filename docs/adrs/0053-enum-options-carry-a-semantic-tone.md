# 0053. Enum options carry a semantic tone

- Status: Accepted
- Date: 2026-07-23

## Context

An enum renders as a badge when its field asks for one ([[0018]] hints, `displayHint: 'badge'`), but
every badge is the same neutral grey. Real status columns read by colour — a paid order green, a
cancelled one red, a pending one amber — and a uniform badge throws that signal away. The colour
belongs to the option: "cancelled" is the thing that is bad, not the column.

Colour cannot travel as a literal. A hex value on the wire would bind the protocol to one palette and
bypass the theme, which is a token contract the host overrides ([[0049]]); a value the producer hard-codes
is a value the host can no longer restyle. What can travel is the *meaning* the colour carries — the
same split the protocol keeps everywhere: it declares meaning, the renderer decides appearance ([[0002]]).

## Decision

An enum option carries an optional `tone`: a semantic name, not a colour. `EnumOption` gains
`tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'`. The producer tags each option with what
it means; the renderer maps the tone to a themed badge variant, and an option with no tone renders
neutral, exactly as before. The tone set is small and fixed for the same reason the field kind list is
([[0001]]) — a handful of meanings covers the cases, and a closed set keeps the mapping total.

The mapping from tone to colour lives in the renderer against the design-system theme, so the palette
is the host's to override through the token contract ([[0049]]), never the producer's to fix. Tone sits
on the option, not the field, because a single enum mixes tones — one column holds a green "delivered"
and a red "cancelled".

## Consequences

- Status columns read by colour, driven entirely by the wire: the producer names tones, the renderer
  and theme decide how they look.
- The set is closed at five tones; a case that wants a sixth meaning is a decision to widen the set,
  not a licence to pass a colour. This is [[0001]]'s small-list discipline applied to tone.
- `tone` is optional and additive, so every existing enum renders unchanged — a neutral badge — until
  an option opts in.
- Tone is presentation-by-meaning, the enum echo of the navigation icon token ([[0052]]): a stable
  name on the wire, an appearance resolved on the client.
