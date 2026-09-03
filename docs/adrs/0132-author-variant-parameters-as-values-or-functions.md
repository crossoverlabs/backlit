# 0132. Author variant parameters as values or functions

- Status: Accepted; extends [[0119]]; the value rule for [[0131]]
- Date: 2026-08-17

## Context

A variant parameter sometimes needs a runtime value. A currency code can
be fixed, can come from a fetched parent, or can differ per record. The
former currency design used a union — a fixed `currency` or a
`currencyKey` read off the record — and the key half is a key reference,
removed by [[0127]].

Per-member function unions were considered and rejected: every option
type would restate each member as `value | function`, and every field
kind would define its own per-member callback surface. The distinction
belongs to the call, not the member.

A wire marker for per-record parameters was also rejected. The wire is
machine-emitted: the authoring type requires the parameter, so "the
author forgot it" cannot reach the wire, and a sentinel would guard
against a state that cannot occur — while being a legal value for
free-string parameters.

## Decision

How configuration is given decides where it travels:

- **An object is static.** `configure(options)` merges plain
  configuration; it travels on the node.
- **A callback is per-record.** `configure((record) => options)` is read
  per record at emit ([[0131]]); what it returns travels with each
  value. Returning undefined leaves that record untouched. Calls chain
  through immutable copies ([[0120]]), so static and per-record
  configuration compose.

Stable identifiers stay static. A variant's `kind` is one, so a callback
supplies parameter values and never a kind; swapping the variant itself
is static configuration, and a per-record code with no matching static
variant is a defect.

The wire rule is presence:

- A parameter configured statically emits on the node. Values stay
  scalar: a fixed currency code sits on the node once.
- A parameter resolved per record is absent from the node, and each
  value carries it in an object beside the field's own value:
  `{ "value": 129.9, "currency": "USD" }`.

The client reads a parameter from the node. When the node omits it, the
value carries it. The decision comes from the node — the declaration —
never from inspecting a value's shape.

The contract types both halves per kind — the node type with its
optional parameters, the value shape — so server emit, client
primitives, and extensions share them. Each value shape names its
members for what they are; there is no reserved key.

A parameter that fails validation at resolve is a defect: reported, and
the value left out.

## Consequences

- One property per parameter and one plain options type per field kind.
  The currency union collapses; `currencyKey` is deleted; no option
  member is a function union.
- The wire pays per record only for what varies per record.
- No sentinel vocabulary exists. Absence on the node is the complete
  signal, and it is unambiguous because the emitter is a machine.
- Authoring types live in the SDK; wire types live in the contract. The
  one member they swap is a builder for a node — a field link is authored
  as its `linkTo` builder and emitted as its address ([[0130]], [[0157]]) —
  so a hand-written node never typechecks as authoring.
- Any extension variant gets the same mechanism without new rules:
  declare parameters, accept static and per-record configuration through
  `configure`, register the type pair.
