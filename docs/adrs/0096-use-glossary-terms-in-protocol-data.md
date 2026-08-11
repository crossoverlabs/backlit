# 0096. Use glossary terms in protocol data

- Status: Accepted; renames protocol terms defined in `docs/glossary.md`
- Date: 2026-08-04

## Context

Protocol keys used terms that the glossary had retired. This forced each consumer to translate between documentation and protocol data.

## Decision

Use response terms in the action protocol. `ActionResponse` is a union with ordinary, redirect, and refresh responses. Each response can include notifications. An error response uses `{ ok: false, code, errors }`. Each validation error has a message and optional path.

Rename `ActionIssue` to `ActionError`. Remove redundant result terms from the flat response union.

Use `name` for authored view and zone identity. Use address arguments for record identity. `ViewNode` and `ZoneNode` include resource, name, and address values so each response identifies itself.

Keep a node's own identity at the top level. Put referenced destinations under `target`. Forms, redirects, and relations use this rule.

Use one type name in all packages. For example, use `NavigationEntry` instead of separate item and entry names.

Use current glossary terms in error codes and messages. Use field instead of column in protocol errors.

## Consequences

- Action rejection and success behavior does not change.
- All protocol consumers must rename together.
- `docs/migration.md` defines the required update order.
