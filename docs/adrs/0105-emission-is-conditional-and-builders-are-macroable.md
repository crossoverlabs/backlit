# 0105. Emission is conditional: every builder can skip, and builders are macroable

- Status: Accepted; extends [[0010]]'s emit step and [[0018]]'s open-seam thesis to builders
- Date: 2026-08-06

## Context

Authorization's emission tier needs things omitted server-side: the nav entry a user
cannot follow, the block they cannot see, the field they cannot read. A middleware
cannot do it — it refuses whole requests ([[0103]]) — and the renderer must not do
it, because a client hiding what the wire still carries is a leak, not a gate.

The first instinct was authorization machinery in the core. It was rejected the same
way validation and auth were before it: the core would learn a vocabulary that
belongs to an extension. What the core actually lacks is smaller and generic —
emit-time conditional inclusion — and authorization is only its first customer.
Feature flags, plan tiers and A/B'd blocks are the same mechanism with a different
condition.

## Decision

**Every builder exposes `skip()`.** A skipped builder contributes nothing at emit: a
skipped field leaves its key off the record — the absence the renderer already
tolerates, because a defect leaves keys off the same way — a skipped block emits no
node, a skipped nav entry never enters the manifest. The wire never carries what was
skipped; there is nothing on the client to inspect.

**A sync pre-emit hook runs with the context.** Builders accept hooks that run in
the producer at emit, where coercion already runs ([[0015]]), receiving the request
context ([[0102]]). They are evaluated per request because a view is a producer run
per request ([[0033]]) — a condition authored once is decided fresh each time. Sync
is a contract, not a convenience: anything a hook consults was resolved onto the
context by a middleware before any resolver ran ([[0103]]). One lazy fetch inside a
hook would make every builder's emit async retroactively; the contract exists so
that never happens.

**Builders are macroable.** An extension adds chainable authoring methods to field
builders and block builders — [[0018]]'s open-seam move, applied one tier up. A
macro is sugar that compiles to a hook: `hideUnless('email.view')` registers a hook
that calls `skip()` when the gate says no. The authoring surface belongs to the
extension; the mechanism belongs to the core.

**Skipping and transforming are two mechanisms at one hook point.** A skip removes;
a transform rewrites a value on its way through the remapper stage ([[0084]]) — a
masked field is present with its value redacted, a hidden field is absent. Both hang
off the same pre-emit hook, and a record or macro must never pretend one is the
other.

**The core never learns why.** `skip()` takes no reason and the hook carries no
vocabulary. What a permission is, what a flag is, what a tier is — extension
knowledge, permanently.

## Consequences

- Authorization, feature flags and plan gating ship as extensions with zero core
  changes; the core's surface is three things: hooks, `skip()`, macroable builders.
- Whatever a hook consults varies the emission: a zone or manifest whose builders
  consult the user is per-user output, with the caching consequences carried by the
  record that introduces the condition (authorization's, first).
- Emit stays sync end to end, which keeps [[0015]]'s producer pipeline as it is.

## What this does not settle

**The registration signature.** Hook and macro API shapes land with the code; this
record settles that they exist, where they run, and what they may not do.

**Ordering among hooks on one builder.** Registration order until a real conflict
demands more.
