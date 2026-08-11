# 0045. Let zones fetch and blocks render

- Status: Accepted
- Date: 2026-07-23

## Context

A generic block can render many resources. It does not know which endpoint produced its node. The zone already defines refresh scope ([[0021]]).

## Decision

A block is a pure function of its node. It does not fetch data and does not receive the transport client.

The zone reads URL state, requests data, and gives the produced node to its blocks. A control updates URL state. The zone then requests current data.

A remote reference control is the exception. It can request matching options through an injected fetcher. It does not use the raw client or a fixed endpoint.

## Consequences

- Block tests need only a node and renderer context.
- One zone request supplies consistent data to its controls and blocks.
- Blocks cannot access the backend directly.
- A remote reference control uses an injected fetcher.
