# 0187. React to a new node inside the block

- Status: Accepted
- Date: 2026-09-18

## Context

A view page and a zone render their content as a list of blocks, and the
blocks are keyed by index. A node carries no id, so there is nothing else to
key by. React compares the type and the key at each position and never the
data. Thus, when a new response puts a block of the same kind at a position,
React keeps the instance and gives it the new node.

Most blocks are a pure function of their node, and a kept instance draws the
new node correctly. A few blocks copy a part of their node into their own
state at the first render:

- The form gives `useForm` its `defaultValues`, and the form library reads
  them on the first render only.
- The zone writes the content that the view carried into the React Query
  cache, and it did so one time for each instance.
- The tabs take their active tab from `node.initial`.

Each of these showed stale data after a refetch of the same address. The
form showed the values the person typed before a save, and not the record as
the server normalised it. The zone, when a response put a different zone at
its position, showed the previous zone's content for one frame and fetched
content that the node already carried. The tabs kept an active tab that the
new tab set did not have.

A key that changes with the data is not the answer. It would remount the
block on each new response, and a refetch on window focus would remove what
the person is typing.

## Decision

### A block reacts to a new node, and the instance stays

A block that holds state from its node compares the node it holds with the
node it receives. When the reference differs, the block updates its state
from the new node. The instance is never remounted for a new node.

The reference is a sufficient signal. React Query applies structural sharing,
so a response that is deep-equal to the cached one keeps the old objects, and
a changed response gives a new object only on the path to the change. Thus
the reference changes only when the data of that block changed.

### The reaction keeps the work of the person

Each block writes its own rule, because each block knows which part of its
state comes from the node and which part belongs to the person.

- The form resets to the new initial values and keeps the values the person
  is editing (`keepDirtyValues`). After a successful submit it clears the
  dirty flags, because the server holds the values now, so a refresh that
  follows can show the record as the server saved it.
- The zone writes the new node to the cache under the zone's key, during the
  render, so that the query finds it and makes no request. It writes on the
  first render and on each render where the node changed, and never on a
  render where the node is the one it already wrote, so an old node does not
  overwrite a newer refresh.
- The tabs keep the active tab when the new tab set has a tab with that
  name, and take the new initial tab when it does not.

### State that changes for another reason stays event-driven

A change that comes from an event of the block, and not from the node, is
handled where the event is. The form clears its dirty flags in its submit
handler. No trigger on the node covers it, because the node did not change.

### One key, for a different address

A different view address is a different thing. The view page keys its content
by `resource/view/args`, so a form for one address never shares an instance
with a form for another. This is the only key on data in the renderer.

## Consequences

- A refetch of the same address, from a filter, a refresh, or window focus,
  brings the new data into every block and removes nothing that the person
  is doing.
- A new block kind that holds state from its node must follow this rule. The
  rule is one comparison and one update, and it is local to the block.
- The lookup search input still holds the chosen label in its own state. It
  is the next block to follow this rule.
