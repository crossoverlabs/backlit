# 0133. Express conditionals through composition

- Status: Accepted; scopes [[0082]]'s conditions to forms
- Date: 2026-08-17

## Context

Two kinds of conditions shape server-rendered content:

- **Request-scoped.** The condition reads the request — a role, a
  feature flag, a param — and holds the same answer for every record.
  Example: only an admin sees the cost column.
- **Record-scoped.** The condition reads one record. Example: only an
  unshipped line shows Remove; a refunded order hides Refund.

The tempting design is a condition vocabulary on the wire, evaluated by
the client. The system already has one — [[0082]]'s reveal conditions —
and extending it to tables and entries would put server data decisions on
the client.

Both condition kinds already have a plain-code location. A view resolver
runs per request, so request state is available where content is
composed. Entry callbacks and parameter functions run per record
([[0131]]), so record state is available where entries and parameters
are produced.

## Decision

No condition vocabulary exists on the wire for server-rendered data. The
wire carries outcomes.

- **Request-scoped conditions are resolver composition.** The resolver
  includes or leaves out fields, blocks, and entries with plain code.
  For the excluded content, nothing reaches the wire — no node, no
  value, no entry.
- **Record-scoped standalone control conditions use `skip`.** A `visitTo` or
  `submitTo` presentation callback returns `skip: true` to remove that control
  for the record ([[0155]], [[0157]]). The SDK resolves `skip` before it
  resolves target args. The args callback must always return the complete args
  tuple. `skip` does not travel on the wire. `linkTo` has no `skip` because it
  decorates content that another object owns.

[[0082]]'s reveal conditions remain a form concern only. They exist for
one reason that does not apply here: the client owns the form draft, so
the condition must evaluate on the client, between requests. Server
data has no draft; every change arrives through a request the server
composed.

## Consequences

- Conditional entries, columns, and parameters ship with zero new wire
  concepts.
- Either/or conditionals are ordinary branches, and the registry shape
  absorbs them ([[0155]]).
- The boundary is one sentence: server data conditions run on the
  server and emit outcomes; form draft conditions run on the client
  through [[0082]].
- Content excluded for a request is not discoverable from the wire. A
  non-admin response holds no trace of the cost column.
