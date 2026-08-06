# 0106. Authorization is three tiers, and the schema is never conditional

- Status: Accepted; builds the gate on [[0100]], [[0103]] and [[0105]]; settles the anticipated gate record
- Date: 2026-08-06

## Context

The gate question arrived as one scope — "what is gated, and is it omitted by the
server or hidden by the client" — and shaping split it three ways, because the
things a permission touches have three different shapes: requests, emitted nodes,
and rows. Building one mechanism and bending it across all three was the same trap
the lifecycle work already named once.

The client-hides variant died on arrival: a renderer hiding what the wire carries
is a leak, not a gate, and the renderer already renders exactly what it receives.

## Decision

**Tier one — refusal. Anything with an address is refused whole.** A view, a zone,
an action, a lookup: a guard middleware answers forbidden or unauthenticated
([[0100]], [[0103]]) on a permission key before any resolver runs. Two rules ride
it. A zone request passes the same gate as its view — a refetch must not leak what
the page refused. And refusal has no fixed depth: the guard refuses on a static
key, while "a shipped order cannot be cancelled" is the handler's refusal after it
loaded the record — same word, spoken later. A lookup gates once, at its declaring
resource, as [[0099]] already wrote.

**Tier two — emission. What a user cannot reach is never emitted.** The nav entry,
the block, the field: each is a `skip()` decided by a pre-emit hook ([[0105]]),
authored through the authorization extension's macros — `showIf` on blocks,
`hideUnless` and `maskUnless` on fields. Hiding is security, not presentation: the
value never crosses the wire. Masking is the transform twin — present, redacted.
The manifest builder drops entries whose target view the user cannot reach, and a
nav entry derives its key from that target. `reveal` ([[0082]]) stays what it is —
client-side UX — and is never an authorization mechanism. The manifest and any
emission that consults the user become per-permission-set output; a permission
change invalidates what a permission shaped ([[0021]]'s machinery, a new trigger).

**Tier three — data. Backlit never filters rows.** Which records a table shows is
the resolver's query, written against the host's own data layer with
`context.user` in hand. Backlit gates capabilities and emissions; a predicate over
data is business logic and stays in the resolver.

**Keys derive by convention, and a declaration overrides.** `resource.view('list')`
gates on `users.list` unless the definition pins `.permission('users.read')` —
derived-by-default is what makes an installed gate secure by default and lets the
permissions UI enumerate every key with zero author effort; the override is what
makes keys stable across renames and shareable across primitives (list and detail
under one `users.read`, which derivation cannot express). Keys are runtime
strings: registration is side-effectful and lazy ([[0035]]), so no assembled type
can carry the derived union — an unknown key becomes a defect when its resource
loads. Renaming a primitive without a pinned key mints a new key and orphans its
grants; key stability is a migration contract, documented, not machinery.

**Reads are declarative; writes are conditionals in the handler; the schema is
never conditional.** Emission gating covers every read uniformly because emit is
one pipeline. A gated write is not uniform — drop it, refuse it, default it — so
it stays in business code: the handler checks `ctx.gate.allows('email.edit')` and
decides. The schema stays whole for every caller. The named sharp edge: a
schema-optional privileged field with a hidden input still validates on a crafted
payload — the handler's conditional is the gate, and an author who wants the
boundary declared whole splits the action. That is a choice, not doctrine.

**The core owns no gate.** `ctx.gate` is the authorization extension's augmentation
([[0102]]): its middleware resolves the user's roles and permissions — fully,
before any resolver, which is what lets every downstream check and hook stay sync
([[0105]]) — and attaches the gate. The core ships mechanisms: words, pipeline,
skip. The extension ships the vocabulary.

## Consequences

- `@backlit/rbac` has its whole shape: a storage adapter (schema deferred), a
  resolving middleware, the macros, and a permissions UI that is itself ordinary
  gated resources enumerating the registry live — a new view appears in it, a
  deleted one leaves.
- The bouncer recipe stays a page of docs: a host wiring its own policy engine
  writes a middleware that attaches a gate honoring the same interface.
- Two edges are the adapter's and must be answered when it is built: who sees the
  permissions UI before any grant exists, and what cleans up grants whose key no
  longer enumerates.
- The gate seam scope splits on the roadmap: refusal is downhill execution;
  emission's remaining work is execution of [[0105]] plus the manifest's
  per-permission-set caching.

## What this does not settle

**The gate interface.** What `allows` takes beyond a key — args, a record — lands
when the extension is built, with the auth work it depends on.

**The storage adapter's schema.** Roles, grants, and their tables are the
extension's, decided at build time.

**Typed keys.** A future registration shape that carries names into an assembled
type could type the derived union; nothing is designed for it and the runtime
defect is the check until then.
