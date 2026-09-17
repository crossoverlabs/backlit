# 0183. Give an action an intent and a primary flag

- Status: Accepted
- Date: 2026-09-17

## Context

An action target carries `text`, `icon` and `tooltip`, and nothing else. An
author cannot say that an action removes data, and cannot say that an action is
the one the screen wants.

`Tone` ([[0053]]) does not answer this. A tone reports the state of a thing: the
state of a record in a badge, the direction of a stat, the type of a message. An
action has no state. It has an effect, which happens after a click. The two sets
also disagree on their values: `info` says nothing about an action, and `danger`
in a badge says that a record is in a bad state, not that a control destroys
data.

[[0002]] keeps out data a renderer can infer. The renderer cannot infer the
effect. Nothing in an action named `revoke` tells it that the key is gone after
the click.

The renderer also cannot infer which action is the main one. Placement looked
sufficient at first, but it is not. A page of cards gives each card one action
in the same slot, and all of them stay quiet. A section gives its "Create
invoice" action the same slot, and that one is the main action of the page. The
slot is equal in both. Only the author knows the difference.

Effect and importance are two separate facts. A control can hold either, both or
neither: "Cancel" holds neither, "Create invoice" is the main control and removes
nothing, "Delete" in an overflow menu removes data and is not the main control,
and the submit control of a "Delete workspace" form is both.

They also belong to different sets of controls. Only an action has an effect on
the data. Every control has importance, including a control that navigates: a
section's "Create invoice" opens a create view, so it is a visit target and not
an action, and it is still the main control of its section.

## Decision

Add two properties, one for each fact, and put each one where its fact applies.

```ts
/**
 * What an action does to the data — never a literal colour, and never the
 * state of a thing, which is what `Tone` reports ([[0053]]). Absent reads as
 * `neutral`.
 */
export type ActionIntent = 'neutral' | 'destructive'
```

```ts
intent?: ActionIntent
primary?: boolean
```

`intent` is the effect of the click. `destructive` removes data, and the person
cannot get it back: delete, revoke, purge, remove a member. `neutral` is every
other action, and an action without an intent is neutral.

`primary` is the importance. It says that this is the action the screen wants.
It does not select a colour. It raises the weight of the intent that is already
there.

The renderer maps the pair like this:

| `intent`      | `primary` | The control                  |
| ------------- | --------- | ---------------------------- |
| absent        | absent    | outlined, neutral            |
| absent        | `true`    | filled, neutral              |
| `destructive` | absent    | outlined, destructive colour |
| `destructive` | `true`    | filled, destructive colour   |

A filled neutral control is the near-black one that the design system calls
`default`, not the accent. The accent stays for the places a host wants its
brand, which is not the same thing as the main action of a screen.

The placement keeps the rest. A menu entry draws as a menu entry and takes the
colour from the intent, because a row's overflow menu holds a destructive action
that is not filled.

`primary` goes on `TargetPresentation`, which a visit target and an action
target both carry. `intent` goes on the action types only:

- `ActionTargetValue` and `ActionTarget`
- the `$actions` member of a record row

`intent` stays off `TargetPresentation` because a visit shares that type and a
link has no effect on the data.

`FormNode['submit']` spells both out. A submit control carries no address, so it
shares none of the rest of a target's presentation.

An href target is left alone. It declares its own wording rather than sharing
`TargetPresentation`, and an outbound link is not the main control of a screen.

### Two values, not three

A third value, for an action with a large but reversible effect — suspend a
user, cancel a subscription, publish to production — was considered and left
out. No screen has needed it. The set is closed, so a third value is a later
decision rather than something an author can invent.

Two values also keep the change inside the design system as it stands. The four
cells of the table are `outline`, `default`, `destructive-outline` and
`destructive`, and the button has all four today.

## Consequences

- An author declares the effect of an action once, and every host draws it the
  same way.
- The colour stays the host's ([[0049]]). The protocol carries a meaning, and
  the renderer reads the theme.
- `Tone` and `ActionIntent` are two closed sets with two purposes. A value of
  one is never valid in the other.
- An action that is destructive and also the main control of the screen sets both
  properties. The two are independent, so no precedence rule is needed.
- A visit that navigates to a create view marks itself primary. It draws filled,
  and it stays a link, so it keeps the middle press, the new tab and the address
  the pointer reads.
- An existing control declares neither property and stays outlined and neutral,
  which is what every action control draws today.
- The button of the design system needs no change. It keeps one `variant` prop
  that mixes weight and colour, and `destructive-outline` stays one name for two
  ideas. A third intent would force that prop to split into weight and colour,
  and that is the cost this decision defers.
