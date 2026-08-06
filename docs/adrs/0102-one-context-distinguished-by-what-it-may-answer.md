# 0102. One context, distinguished by what it may answer

- Status: Accepted; merges the carriers [[0092]] and [[0094]] grew on two classes
- Date: 2026-08-06

## Context

The SDK carries a `ViewContext` and an `ActionContext` today — the same resource,
name, args and typed `paramValues` written twice — and the request climb was about to
mint a third and fourth: a `ZoneContext` was argued for and briefly agreed to, and a
lookup would want one next. Meanwhile everything Cycle 1 adds arrives on the context:
the current user, host state, whatever a middleware attaches. Four carrier classes
means every one of those lands four times, and every extension that augments the
context has four targets to augment.

The unification became available the moment [[0100]] moved the difference between the
primitives out of the object they receive: a view, a zone, an action and a lookup
differ in what they may say back, and that difference lives in a return type, not in
a carrier.

## Decision

**One context class carries every request.** Created once per request, shared by
reference with everything resolved along the way — as `ViewContext` already is. It
carries the resource, the primitive's name, the args, and `paramValues` typed by the
declaration ([[0094]], [[0098]]): what both classes hold today, written once. Zone
registration and its duplicate refusal ride it unchanged.

**A `kind` discriminates the structural remainder.** `view`, `zone`, `action`,
`lookup` — the same move nodes made in [[0007]]. The action's validated payload is
the one structural addition, present exactly when the kind is `action`. A zone
request is a scoped view request and adds nothing.

**The difference is what a resolver may return, never what it receives.** The context
offers the full set of answer-minting helpers — fail, redirect, refresh, notify, and
the refusal members — to every resolver alike. The subset each primitive may use
([[0100]]) is enforced at the resolver's return type, where the resolver is written.
A lookup resolver can call `redirect` and be told no at the return position; nothing
is withheld from the object, so the pipeline can hand one context to anything.

**The context is augmentable, and augmentation is declared.** A middleware that
attaches `user`, `locale` or host state does two things: sets the property at
runtime, and declares it by declaration merging on the one class — the same open
seam [[0018]] gave field kinds. One class is half the point: every extension
augments one target, and a resolver reads `context.user` typed, never cast.

## Consequences

- `ViewContext` and `ActionContext` merge; `ZoneContext` and `LookupContext` are
  never born. The migration ledger picks up the rename.
- The Cycle 1 climb — user, state, lifecycle — lands on one object once, which was
  the roadmap's argument for treating it as one climb, now made structural.
- Middleware (recorded next) need exactly one signature: they receive the context
  every resolver receives, which is what lets them be resolvers that decline.
- The answer helpers move off `ActionContext` and become common; [[0092]]'s response
  objects are unchanged, only minted from one place.

## What this does not settle

**The payload's static type.** The payload is present when the kind is `action`;
deriving its type from the action's schema at the handler is its own typing work,
tracked with the forms chain ([[0083]]).

**State's scoping.** Host state arrives on the context, but its per-zone scoping and
invalidation ([[0021]]) is the anticipated state record, not this one.

**The class's name.** One class needs one name and the glossary gets it when the
code lands; this record settles the shape, not the word.
