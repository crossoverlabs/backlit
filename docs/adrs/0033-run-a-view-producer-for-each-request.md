# 0033. Run a view producer for each request

- Status: Accepted
- Date: 2026-07-22

## Context

A view can query data and return protocol nodes. The project needs a clear definition of an authored view.

## Decision

An authored view is a function of request context. It fetches data and returns nodes. Its result is a new view response ([[0032]]) for each request.

Do not store request data in the authored view definition.

## Consequences

- One view producer can return different responses for different requests.
- The host can run the complete view or one zone ([[0023]]).
- The producer does not cache callback results.
- The author controls query work in the callback.
