# 0033. A view is a producer evaluated on each request

- Status: Accepted
- Date: 2026-07-22

## Context

`shaping.md` writes a view as a function that queries data and returns a table. The delivery
records already lean on "the producer" that "runs the view whole" or "evaluates one zone's
callback" ([[0023]]). Nothing recorded what a view is as an authored thing, so the producer
those records depend on had no home of its own.

## Decision

A view is authored as a function of request context, not as a static tree. It fetches whatever
it displays and returns nodes; the view payload ([[0032]]) is the output of running it, produced
fresh on each request. Authoring declares how to produce the view; the protocol shape is what a
single evaluation yields. Data is never baked into the authored view — it is fetched every time
the producer runs.

## Consequences

- The same authored view yields different payloads across requests as its data and context
  change; nothing is memoised into the definition.
- A view can be evaluated in isolation, which is what later lets a host serve a whole view or one
  zone within it ([[0023]], [[0021]]).
- Cost lives in the callback and is the author's to manage; the producer does not cache results.
- "The producer" named across the delivery records is this evaluation, now given a home.
