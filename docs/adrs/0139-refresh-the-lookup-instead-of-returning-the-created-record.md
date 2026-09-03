# 0139. Refresh the lookup instead of returning the created record

- Status: Accepted
- Date: 2026-08-17

## Context

A picker must offer to make the record it cannot find. The seam is
settled: the lookup variant carries `create`, one complete visit target
([[0157]]) that ordinarily opens the related resource's create view in
a dialog over the form being filled ([[0137]]).

What remained open is how the created record reaches the picker. Two
shapes were weighed:

- **A dedicated response type.** The opener states its intent and the
  keys it needs through headers — `X-Backlit-Intent: create-ref`,
  the identity and label keys beside it — and the handler answers
  through a response method carrying the pair. The picker selects the
  new record on close. Precise, and more machinery on both sides; it
  is also guidance, since nothing can force a handler to use it.
- **No return channel at all.** Closing a dialog after a success
  already refetches everything under it ([[0136]]). The lookup's query
  is part of that, so the picker's next ask includes the new record,
  and the person picks it.

## Decision

The refresh is the mechanism. The create flow ends with the dialog's
ordinary success handling — close, refetch — and the picker holds no
handshake code. The created record is found the way any record is
found: by asking the lookup.

The intent headers stay reserved as the later, additive path. They
ride the same seam the surface header rides ([[0136]]), the keys the
picker needs are already known to the variant, and a handler that
ignores them still works — which is what makes the addition safe to
defer until the cost of the missing auto-selection shows.

## Consequences

- The person picks the record they just created instead of finding it
  selected. This is the trade, accepted knowingly.
- A create view serves the picker with nothing picker-specific in it:
  the same view, the same action, answering for its surface.
- The refetch after the dialog closes is total, so the fresh record
  appears without any targeted invalidation.
- When auto-selection is added, it changes the picker and the willing
  handler only; every existing create flow keeps working unchanged.
