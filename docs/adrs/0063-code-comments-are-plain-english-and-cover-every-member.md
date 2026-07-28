# 0063. Code comments are plain English and cover every member

- Status: Accepted
- Date: 2026-07-28

## Context

The SDK's comments were written alongside the records that justified them, and they took
on that register. They cite ADRs inline (`([[0055]])`, `([[0061]])`), and they lean on
vocabulary that only means anything to someone who has read those records — *walk*,
*chrome*, *boundary*, *leaf*, *host*, *authored slot*, *the family*. A reader arriving at
`resolver.ts` with no ADR history could not tell what the file did.

Two failures came out of that register rather than out of carelessness.

Comments drifted into asserting things the code does not do. `ViewBuilder`'s `RESOLVE_FOR`
claimed that "a request naming the view's own id is a whole-view request and goes through
`RESOLVE`". Nothing implements it — not the SDK, not the client, not the playground server —
and requesting the view's own id as a zone returns a 404. The sentence was an intention from
[[0021]] that never landed, preserved in a comment as though it had.

And comments defined things by their most visible consequence instead of by what they are.
"A resource is one thing the admin manages, with the fields it has and the views built on
them" makes the screen constitutive, when a resource with no view registered is still a
resource. *Resource* is a web-addressing term — a named thing you can refer to — and Backlit
uses it in exactly that sense: a request addresses a resource by name alone.

Separately, member documentation was applied by judgement. A `use*` method got a comment
when it did something surprising and none when it did not. That reads as deliberate to the
person who made the call and as an oversight to everyone else, and it made the same
question — is this worth a comment? — get re-litigated at every member.

## Decision

**Comments are written in plain English for a reader with no ADR history, and every
property and every method carries one.**

Four rules follow from that:

- **No ADR references in code.** A record justifies a decision; a comment describes code.
  A reader who needs the reasoning goes to `docs/adrs`, and nothing in `src` points there.
- **No private vocabulary.** *Walk*, *chrome*, *boundary*, *leaf* and *authored slot* are
  the records' words. Code says what it does: resolve, heading, zone, a builder with slots.
- **Define by the defining property.** Lead with what makes the thing that thing, in the
  term's established sense, then say what this codebase's version carries. Ask what would
  still be true of X if the most visible thing about it were removed, and write that.
- **Every property and every method is documented.** No judgement call about whether a
  member has earned it. Trivial members get one line.

Length is not part of the rule and brevity does not excuse a gap. Most members need a
single line; the ones carrying something a reader cannot see — an overload order that must
not be swapped, a call that must stay inside a branch — get the paragraph they need.

What a comment must not do is claim behaviour the code does not have. When the two
disagree, the comment is the thing that is wrong.

## Consequences

- `src` no longer references `docs/adrs`, so a record can be amended or superseded without
  a matching sweep through the code. [[0062]] already removed the type-level indirection
  the citations sat beside; this removes the citations.
- Members that were silent now have to be described, and a member that is hard to describe
  in one line is the signal that it does too much. `useContent`'s replace-not-append
  behaviour surfaced this way.
- Writing a definition forces the question of what the thing is. Two comments were found to
  be wrong rather than merely dense once that question was asked, and one described a
  feature that does not exist.
- The rule is uniform, so nothing about a member's documentation is a signal any more. A
  one-line comment on a trivial property means the rule was followed, not that the property
  is interesting.
- This record governs `packages/*/src`. Tests keep their explanatory comments, which carry
  the reasoning a `@ts-expect-error` or an ordering assertion depends on.
