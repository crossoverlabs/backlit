# Roadmap — the ten weeks to launch

The plan for Backlit's first public release. It says what is being built, in what order,
and what has been left out on purpose.

This document decides nothing. Every decision it anticipates becomes an ADR when it is
made, and the ADRs remain the only record of what was settled — a plan that names a
direction is not a decision that took it. `shaping.md` holds the exploration,
`migration.md` tracks where the code lags a settled decision, and this tracks where the
work stands against a fixed date.

Re-plotted 2026-08-06, after the request climb's decisions landed as ADRs 0100–0106.

## Appetite and shape

Ten weeks, fixed. Scope is what varies.

| Weeks | |
| --- | --- |
| 1–4 | Cycle 1 — climb the request |
| 5 | Cooldown — re-plot the hill, scout the zone risk, decide the box |
| 6–9 | Cycle 2 — spend the foundation |
| 10 | Launch |

The release is public, so publishing discipline, docs and a starter are launch blockers
rather than follow-ups. The first host is an AdonisJS application, which decides more of
the plan than anything else here.

## Seams and batteries

The host is an AdonisJS app, and an AdonisJS app already has a policy engine, an
authenticator, an event emitter and a logger. The original position — Backlit exposes
the seam each of them attaches to and documents the attachment — survives the request
climb with one refinement: a seam does not mean the host must bring its own. It means
the default is replaceable. Backlit may ship a first-party extension implementing a
seam — a battery — and a host that runs its own machinery swaps it out.

The seams themselves are now records: the answer vocabulary (0100), the codec and
`HttpRequest` (0101), one context with declared augmentation (0102), the middleware
pipeline (0103), retention (0104), conditional emission (0105), and the gate's three
tiers (0106).

| Addon | The seam | The battery |
| --- | --- | --- |
| RBAC | Guard middleware, `skip()`, the gate interface (0106) | `@backlit/rbac` — storage adapter, resolving middleware, the macros, a permissions UI; the bouncer recipe for hosts that swap it |
| Audit | The lifecycle events | A recipe listening with the Adonis emitter |
| Observability | The same events and a logger seam | The host's logger is the adapter |
| Auth | The user on the context; retention (0104) | `@backlit/auth` — login, session, OAuth; scope decided in cooldown |

At launch the current user is resolved by a guard middleware reading the request
(0103) and carried on the context (0102). Whether the credential that guard verifies
was minted by the host's own authenticator or by `@backlit/auth`'s login is the
cooldown decision — the foundation underneath is identical either way.

## The cut line

### Ships

The request foundation as recorded — vocabulary, codec, context, pipeline, retention,
conditional emission (0100–0106) — proven by the first mount. The current user on the
context. The complete set of input primitives. A view that answers a not-found. The
gate's refusal and emission tiers. Filters, sort and pagination. Actions on views and
rows. Failure states and one defect channel. The AdonisJS host package. Publishing
discipline. Docs and a starter.

### Decided in cooldown

What week 10 ships in the box: whether `@backlit/auth` and the `@backlit/rbac`
battery enter scope, and what named work leaves to pay for them. The seams and
recipes ship regardless; the batteries are the open question.

### Post-launch, deliberately

- **Overlay presentation** — showing a view as a modal or a drawer. It is uphill, and
  the term for it does not exist yet. Every view is a page at launch.
- **The wire's value-shape guarantee** — stating each kind's wire value in the contract
  and removing the renderer's shape checks. It is a cleanup that *removes* safety, and
  launch is the window where the checks are most worth keeping. The distinction it must
  preserve: a defect leaves its key off the record, so absent-value checks stay correct
  forever; only the shape checks are candidates.
- **Bulk selection and bulk actions.** Single-row and view-level actions only.
- **The zone rework** — `needs`, `produces` and `reveal` (ADRs 0081, 0082) stay held.
- **Backlit as an OAuth authorization server.** Remote MCP points at an external AS;
  the MCP spec's resource-server split blesses exactly that (0104's context).
- **Native OAuth's jar split** — the system-browser handoff 0104 names and parks.

Publishing discipline sits in Cycle 1 rather than at the end. Peer dependencies and the
one-copy-of-the-SDK rule change how packages are laid out, and the AdonisJS host is the
first consumer that proves the layout. Discovering it is wrong in week 9 is expensive.

## Reading the hill

A scope's position runs 0 to 100. Below 50 is uphill: the approach is still being
worked out. The peak is the moment the approach is known and proven on one real case.
Above 50 is downhill: execution against a settled approach.

A scope that sits at the same position two weeks running has not stalled on effort. It
has stalled on a decision, and the decision is the work.

## Cycle 1 — weeks 1–4: climb the request

The climb's decisions are records now, and the table re-plots to match. What was one
row is three: 0102 merged the objects that made user, state and lifecycle "one climb,"
and the merge revealed their remaining work sits at different heights. Nothing settled
on paper stands past 50 — the peak is the approach *proven on one real case*, and no
request has round-tripped yet.

| Scope | Start | Aug 6 | Week 4 |
| --- | --- | --- | --- |
| The current user on the context | ▲ 15 | ▲ 45 | ▼ 90 |
| Host state on the context | ▲ 15 | ▲ 20 | ▼ 80 |
| The lifecycle events — the observe half | ▲ 15 | ▲ 15 | ▼ 70 |
| The gate — refusal | ▲ 5 | ▲ 45 | ▼ 90 |
| Authorization emission | ▲ 5 | ▲ 40 | ▼ 75 |
| Publishing discipline and package layout | ▲ 10 | ▲ 15 | ▼ 85 |
| The complete set of input primitives | ▼ 75 | ▼ 75 | 100 |
| A view answers a not-found | ▼ 60 | ▼ 80 | 100 |
| `@backlit/adonisjs` — the first real mount | ▲ 20 | ▲ 45 | ▼ 80 |

**The current user on the context.** Settled on paper end to end: one context (0102),
a guard middleware attaches the user (0103), the session seam holds the credential
(0104). At 45 and not past 50 because nothing crests until a mounted request
authenticates for real. What remains is code, and the first host is the proof.

**Host state and the lifecycle events.** The true remaining uphill of the cycle. State
has a landing spot — the context — and nothing else: per-zone scoping and invalidation
(ADR 0021's boundary) are the anticipated record. The events seam has only its
separateness from intercept (0103); which events exist and where a listener installs
are open, and the audit and observability recipes wait on the answer.

**The gate.** 0106 split it. Refusal is execution: a guard speaking 0100's words, with
the depth rule (static keys in middleware, record-state refusals in handlers) already
written. Emission is execution of 0105 plus the one consequence still uphill: the
manifest and permission-shaped zones become per-permission-set output, and their
caching and invalidation have to be designed with the state work, not after it.

**The complete set of input primitives.** The input registry ships `textInput`,
`enumInput` and `refInput`. Every other kind resolves to `FallbackInput`, which renders
nothing and warns. Execution with no unknowns, and the largest gap between what the
protocol describes and what the renderer can draw.

**A view answers a not-found.** 0100 settled the mechanism — a vocabulary member the
host maps to a 404. What remains is the subset typing and the client reading a real
answer where it used to interpret a null.

**`@backlit/adonisjs` — the first real mount.** The adapter's whole surface is
recorded: six accessors including the session seam, two mappings, fixed verbs (0101,
0104), small enough to conformance-test. It crests the day one mounted request
round-trips — and that day is also the proof the four paper-settled rows above are
waiting on, which makes this the row to push first.

The downhill rows remain the filler: whenever a climb stalls on a decision, the work
moves there.

## Week 5 — cooldown

Re-plot every scope honestly, and settle two things:

**The filters spike.** Filters are declared on a zone (ADR 0022), and the zone rework
is held. If filters cannot land on zones as they exist today, they drag the rework in
with them. If the spike says no, the honest move is to ship sort and pagination
through the state channel and hold filters until after launch — not to open the zone
rework in week 7.

**The box decision.** Does `@backlit/auth` enter launch scope, and does the
`@backlit/rbac` battery ship beside its recipe? The foundations are recorded (0104,
0106), so this is a scope trade, not a design question — and it is decided here, with
Cycle 1's evidence, naming what leaves to pay for what enters. Auth in the box also
un-parks the borrowed-address work 0104's flows lean on, so the trade is priced
honestly or not at all.

## Cycle 2 — weeks 6–9: spend the foundation

| Scope | Start | Aug 6 | Week 9 |
| --- | --- | --- | --- |
| Filters, sort and pagination | ▲ 25 | ▲ 25 | ▼ 90 |
| Actions on views and rows | ▲ 30 | ▲ 30 | ▼ 90 |
| Failure states and one defect channel | ▲ 25 | ▲ 35 | ▼ 90 |
| Docs, starter, and the recipes | ▲ 15 | ▲ 15 | ▼ 85 |

Plus whatever the box decision admits, plotted when it is made.

**Filters, sort and pagination** are one scope. They share a channel, an invalidation
boundary and a bar. ADRs 0022 and 0028 settled ownership and placement; the
declaration, the wire shape and the controls are open. Pagination style is a real
fork — offset with a total reads right for an admin panel, and a cursor is the escape
hatch for scale.

**Actions on views and rows.** Actions without params and actions with params; the
naming is the design. A row's args derive from the row the way a relation's link
already derives them — `argsKeys` is the precedent. 0100 and 0102 laid the response
and context under them; open: what node carries them, and how a destructive one asks
for confirmation. ADR 0008's reserved `rowActions`/`bulkActions` names are stale and
do not survive.

**Failure states and one defect channel** are one scope because the reporter seam is
the observability seam, and building them twice is the mistake. 0100 answered the
served half of the taxonomy — not-found, forbidden, unauthenticated and failed are
vocabulary now. Still uphill: loading, empty and degraded on the render side, which
seam shows which state, the reporter's installation, and an error boundary — today one
block that throws takes the page with it.

**Docs** are a scope in both cycles and never a follow-up. A public release is judged
on them, and they are what quietly absorbs a buffer that was meant for code. The RBAC
recipe now has a known shape: a middleware attaching a bouncer-backed gate.

## Week 10 — launch

Publish, ship the starter, announce.

## The constraint

Execution hours are not the limit. The uphill segments are decision time, and decision
time does not parallelize — it is one person's, and it arrives one reviewable change at
a time.

Two things follow. Batch the decisions: write the ADRs a scope needs before its
execution starts, not while it runs — the 0100–0106 batch is what that looks like. And
keep downhill work queued wide enough that there is always something to build while a
decision is being made.

## HTTP capabilities are protocol primitives

Every HTTP capability an author needs gets a primitive in the protocol, so each host
maps it once instead of reinventing it. This section used to hold the open questions;
most are records now — 0100 (the vocabulary and its mapping), 0101 (the codec), 0104
(retention).

| Capability | Answered by |
| --- | --- |
| 200, 201, 204 | a bare or redirect answer |
| 302 within the app | a redirect naming an address |
| 302 out of the app | an external redirect naming a URL (0100) |
| 401, 403, 404, 422 | unauthenticated, forbidden, not-found, failure (0100) |
| 500 | an exception the host maps |
| Set-Cookie | retain and discard riders; the session seam (0104) |

Still open: **download** — in the vocabulary, shape parked with a real consumer
expected (0100); **409 conflict** — two operators editing one record, unscheduled;
**upload** — the action wire is JSON only, so this is a request shape, not an input.

Never Backlit's: cookie *policy*, sessions, CORS, compression, TLS — retention names
the intent and the host maps the mechanism (0104), which is as close to a cookie as
the protocol gets. Rate limiting is the host's policy and answers as an ordinary
failure. Conditional requests are the host's, except as the input to a conflict.
Accepted — a handle to poll for long-running work — stays deliberately out.

## Decisions this plan anticipates

Each becomes an ADR when it is made, numbered from 0107. Listed in the order the plan
needs them.

- How host-owned state reaches a resolver, and how a change to it invalidates one
  zone — designed together with per-permission-set caching (0106's consequence).
- The lifecycle events: which exist, what each carries, and where a listener
  installs — the audit and observability recipes hang off it.
- The failure-state taxonomy's render half — loading, empty, degraded — and which
  seam shows which state.
- One defect channel across both sides, and where its reporter is installed.
- How filters, sort and pagination are declared, and what they put on the wire.
- What node carries an action, and how a destructive one asks for confirmation.
- Publishing: one copy of the SDK, peer dependencies, and what an extension may
  depend on.
- How a download is answered.
- With the box decision, if it admits the batteries: the auth extension's records
  (the borrowed callback address, session minting) and RBAC's gate interface and
  storage schema (0106 parks both).

Glossary entries owed before their scopes start: whatever the state channel is called;
the words 0104 works in — retain, discard, session; and a middleware entry, since the
word now names a Backlit primitive rather than a host's.
