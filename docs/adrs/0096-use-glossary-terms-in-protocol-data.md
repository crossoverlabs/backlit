# 0096. Use glossary terms in protocol data

- Status: Accepted; renames protocol terms defined in `docs/glossary.md`; response structure amended by [[0100]] on 2026-08-11
- Date: 2026-08-04

## Context

Protocol keys used terms that the glossary had retired. This forced each consumer to translate between documentation and protocol data.

## Decision

Use the common protocol response terms for actions. The SDK defines the response kinds
that an action can return. Each response can include notifications. An error response
uses `{ kind: 'error', status, code, errors? }`. Each user or field error has a message
and an optional path.

Remove redundant result terms from the response union. [[0100]] replaces the
action-specific error structure with the common error response.

Use `name` for authored view and zone identity. Use address arguments for record identity. `ViewNode` and `ZoneNode` include resource, name, and address values so each response identifies itself.

Keep a node's own identity at the top level. Put referenced destinations under `target`. Forms, redirects, and relations use this rule.

Use one type name in all packages. For example, use `NavigationEntry` instead of separate item and entry names.

Use current glossary terms in error codes and messages. Use field instead of column in protocol errors.

## Consequences

- Action rejection and success behavior does not change.
- All protocol consumers must rename together.
- `docs/migration.md` defines the required update order.
