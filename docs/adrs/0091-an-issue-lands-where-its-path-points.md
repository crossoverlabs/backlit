# 0091. An issue lands where its path points, and the form's head takes the rest

- Status: Accepted; decision stands, vocabulary superseded by the glossary (issue → error)
- Date: 2026-08-03

## Context

[[0090]] settled what a refusal *is* and how it crosses the wire. The renderer's half is
where it goes on the screen, and it turns on a coincidence that is not one: [[0088]] made
every control uncontrolled and registered with react-hook-form under its field key, and
[[0090]] made an issue's path the key its value travelled under. Those are the same string.

The form node's identity got in the way of this. It carried the action as one qualified name,
`orders.place`, on the reasoning that a name is what travels; but the client's other methods
take a resource and an id apart, and a renderer that has to split a string is a renderer that
can split it wrongly. A zone settled this already ([[0021]]) by carrying its whole triple.

## Decision

**The form node carries the pair, not the name.** `resource` and `action` sit apart, the way
`ZoneNode` carries `resource` and `view` apart, and `runAction(resource, action, payload)`
matches `getZone(resource, view, zoneId)`. The node carries identity; the host builds the
address ([[0004]]).

**An issue with a path is set against that path**, through RHF's `setError`. No mapping table
exists between issue paths and control names, and none can drift, because they are one
string. The first field-named issue takes focus, so what has to be fixed is what is looked at.

**An issue with no path goes to the head of the form**, drawn as a notice on the same surface
[[0070]]'s callout uses. They are kept under the root RHF reserves for errors belonging to no
field, numbered so several survive rather than overwrite one another — a submission can be
refused for more than one reason, and dropping all but the first hides work the person still
has to do.

**A field shows its message in place of its supporting line.** The description and the error
say different things about one control, and stacking them buries the one that must be acted
on. Marking the field wrapper invalid is what puts the control in its error state and tells
assistive technology; both follow from one fact rather than being set twice.

**Nothing is cleared by hand.** RHF drops the errors it holds on the next submit, so the
screen always shows the current answer and the renderer keeps no state of its own beside it.

**The error is drawn where any input-bearing block will reach it.** It sits in the labelled
field wrapper rather than in the form block, so `form-group` and `form-repeater` ([[0080]])
inherit it by construction instead of restating it.

## Consequences

- **The path is load-bearing across three layers** — the payload's key, the control's
  registration, the issue's address — and the fact that one string does all three is what
  makes this small. Anything that breaks the correspondence (a control registering under a
  display name, a host rewriting keys) breaks error placement silently.
- **A nested or repeated field is already covered.** `shipTo.postcode` and `lines.0.qty` are
  RHF's own path syntax, so the group and the repeater need no work here when they land.
- **An issue whose path names no control on screen is silently dropped**, which is the
  asymmetry [[0083]] predicted from a different direction: the schema may require a key the
  form does not show. It surfaces as a submission that fails with nothing visible. A path
  that matches nothing could be diverted to the form's head instead; not done, because it
  would put a stray key's message somewhere it cannot be acted on either.
- **The submit control disables while the submission is in flight**, from RHF's own state —
  chrome, and the renderer's ([[0059]]).
- **`FormNode.action` changed shape before anything shipped**, which is why it cost one
  builder argument and a line in each spec.

## What this does not settle

**What a success looks like on screen.** Nothing is drawn — no notice, no navigation, no
reset — and it waits on the response API [[0090]] parks.

**Whether a refusal should be announced rather than only drawn.** The head notice appears in
the document but nothing moves focus to it, so a person using a screen reader learns about a
form-level refusal only by wandering back up. Focus goes to the first field-named issue when
there is one, which is the common case; the pathless-only case is not handled, and it should
be the first thing revisited when this gets real accessibility attention.
