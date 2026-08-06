# 0100. One answer vocabulary, and each primitive declares its subset

- Status: Accepted; extends [[0090]] and [[0092]] beyond the action
- Date: 2026-08-06

## Context

[[0090]] made a refusal an answer rather than an exception, and [[0092]] settled the
action's response API: one outcome, with notices riding along. Both records grew on the
action alone. Every other request shape still has exactly two moves — produce its node,
or throw — and throwing reads as a failed request, not as an answer.

That gap now blocks the lifecycle climb. A view resolver has no way to say a record
does not exist. The gate must be able to say "forbidden" through a view request, and
the current-user work needs "unauthenticated" spoken the same way. A lookup can fail
for reasons its consumer should see. And the middleware pipeline (recorded separately)
must be able to answer before any resolver runs, which it can only do if the thing it
answers with is not action-shaped.

Widening the action's vocabulary alone was the named trap: it would leave a view unable
to say the very word the gate exists to say.

## Decision

**Every request-shaped primitive answers from one vocabulary.** Its members: the
ordinary answer (the node the primitive exists to produce), a redirect, a refresh, a
failure carrying issues ([[0090]]), not-found, forbidden, and unauthenticated. Notices
ride any member, as [[0092]] established for the action. A member is an answer, never
an exception; throwing remains what a defect does.

**Each primitive declares the subset it may use, and the declaration is typed.** The
difference between a view, a zone, an action and a lookup is not what they receive but
what they may say back, and it is enforced where the resolver is written. The known
subsets: a lookup may fail but never redirect — nothing on the other end can follow
one. A view and a zone may answer not-found, forbidden, unauthenticated and redirect.
An action may use every member.

**An answer is transport-free, and the host maps each member once.** The protocol
stays routing-free ([[0004]]) and Backlit ships methods, not a server ([[0039]]); the
vocabulary is how that position survives contact with real HTTP. The mapping is
mechanical and lives in the host adapter: not-found is a 404, forbidden a 403,
unauthenticated a 401, a failure a 422, a redirect a 302, the ordinary answer a 200. A
non-HTTP caller — an MCP tool, an agent — maps the same members to its own transport,
which is the reason they are words and not numbers.

**An external redirect names a URL, and it is a separate member from the in-app
redirect.** An in-app redirect names an address — resource, view, args — exactly as
[[0092]] shaped it. The external redirect is the one place a raw URL enters the
vocabulary, and the crossing is deliberate: a payment page, an OAuth authorize URL and
a presigned download are not addresses Backlit can name. Keeping the two members apart
keeps the raw URL from leaking into the addressed world.

## Consequences

- The view's not-found gap closes by vocabulary rather than a view-only mechanism. The
  client already treats a null view as a not-found; it now has a real answer to read
  instead of an accident to interpret.
- The gate and the middleware pipeline become possible: anything that can answer
  before a resolver runs speaks this vocabulary, so nothing downstream asks who
  answered.
- The wire speaks the glossary ([[0096]]): each member's wire name is a glossary word,
  and the glossary gains entries for the members before their scopes start.
- Rate limiting and every other host-owned policy answers as an ordinary failure; the
  host needs nothing new from Backlit to say no.

## What this does not settle

**Download.** It belongs to the vocabulary — answered once here rather than per host —
but it is the only member that hands back bytes instead of telling the screen what to
do next, and its shape is undesigned. Parked with a real consumer expected.

**Retained credentials.** An answer that hands the client something to hold and replay
is its own record.

**Each member's wire shape.** The names are settled; the encoding rides the wire work
as it lands, through [[0096]]'s rule that the wire speaks the glossary.
