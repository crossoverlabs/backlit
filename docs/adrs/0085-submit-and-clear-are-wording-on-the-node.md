# 0085. Submit and clear are wording on the node, not blocks and not a slot

- Status: Accepted; settles the question [[0083]] parked
- Date: 2026-08-03

## Context

[[0083]] closed with an open question: `shaping.md` sketches `clearAction(action.clearForm())`
beside a `saveAction` that is a real action — "two different things sharing a spelling", and
neither had been put to [[0057]]'s test of asking what each *is*.

Asked, they come apart immediately. Submitting is invoking the one action the form is bound
to, which the node already names in `action` — there is nothing more to say about *what*
happens, only what the control reads. Clearing is client behaviour: the draft goes back to
`initial` and nothing travels. Neither is an action, so neither belongs in the action
vocabulary, and the sketch's shared spelling was the mistake.

That still leaves how the controls cross the wire, and three shapes were on the table. The
throwaway prototype had shipped one of them — a `form-submit` block placed in the form's
content — and it looks right until placement is taken seriously: a mobile renderer wants a
sticky bottom bar, desktop wants bottom-right, and an MCP consumer wants no control at all
because the tool invocation *is* the submit. A block in `content` authors a position that
[[0059]] already gave to the renderer; on a phone it pins a button mid-scroll.

The second shape was a `slots.actions` region, by analogy with a section's `aside`
([[0071]]). But a slot implies authored content and there is none — nothing block-shaped
belongs in a button row, so the slot would need a new "form control" node family invented
only to narrow it ([[0057]]).

The prior art agrees with neither: Slack modals carry `submit`/`close` as labels on the
view, FormKit's form auto-renders its submit from a prop, and JSON Forms ships no submit at
all. Nobody models the button row as content.

## Decision

**The form node carries `submit?: { label }` and `clear?: { label }` — wording, nothing
else.** The controls are interaction chrome ([[0059]]): the renderer draws them, places
them, and supplies its own wording when the node has none. A form with no `clear` shows no
clear control, which is most forms.

**Clear restores `initial` on the client.** Nothing travels when it runs. With uncontrolled
inputs this is the platform's own reset, not machinery.

**There is no second submit target.** The whole of [[0083]]'s type gate hangs on the form
binding to one action and its one schema; a second target would need a second schema and
the binding collapses. The secondary things a real form wants — cancel, back — are
navigation, which is a link ([[0065]]), not an action.

## Consequences

- Each control is `{ label }` rather than a bare string, so a control can grow a property
  later — a confirm phrase, a danger tone — without reshaping the node.
- The prototype's `form-submit` block is rejected and does not carry into the contract.
- Promoting the controls to a slot later, if a real screen ever demands authored placement,
  is additive; the reverse — retiring a shipped slot — would be a break. The cheap position
  is this one.
- An MCP or plain-JSON consumer ignores both fields, which is correct: for a machine
  caller the invocation is the submit and a draft reset has no meaning.
