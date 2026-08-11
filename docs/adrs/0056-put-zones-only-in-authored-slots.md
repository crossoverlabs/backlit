# 0056. Put zones only in authored slots

- Status: Accepted; missing-zone response defined on 2026-08-11
- Date: 2026-07-27

## Context

The producer must process one zone independently. It also needs a rule for valid zone placement.

## Decision

A zone can occur in an authored slot. It cannot occur in a produced slot. A node without slots cannot contain a zone.

Therefore, a zone cannot contain another zone. An inner zone would not exist until the outer callback ran. Its identity could also depend on produced data.

A partial request traverses the authored composition tree. During traversal:

- Each zone name enters a set, including skipped zones. A duplicate throws.
- The target zone runs its callback. Other zone callbacks do not run.
- A container traverses its authored slots. It adds no wrapper to a partial response.
- A block without slots stops traversal.

If traversal does not find the requested zone, the SDK returns an `ErrorResponse` with
status `404` and code `E_ZONE_NOT_FOUND`. Internal traversal can use `undefined` while
it searches. `undefined` does not leave the zone response boundary.

Composition runs for every request. Therefore, authors should put queries in zones when possible. Composition can still query when it must create zone declarations from data.

## Consequences

- Container depth does not change zone addressing.
- A partial request requires one composition pass and one target-zone callback.
- Authors must use stable zone names.
- Duplicate zone names throw on complete and partial requests.
- An unknown zone is an expected error response. It does not throw an exception.
- The producer API remains open in this record.
