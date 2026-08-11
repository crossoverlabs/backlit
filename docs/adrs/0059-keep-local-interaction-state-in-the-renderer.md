# 0059. Keep local interaction state in the renderer

- Status: Accepted
- Date: 2026-07-27

## Context

Sections can need collapse controls, anchors, sticky headings, and actions. These features do not all need zone state.

## Decision

The renderer owns collapse, expansion, document anchors, sticky headings, and hover controls. These features do not change fetched data and do not enter protocol data.

A document anchor is not a zone address. The renderer can create an anchor from a title or its own rule. The protocol does not add a route identifier for it.

Actions can enter protocol data. Adding an action slot does not change a section into a zone.

A node becomes a zone only when it owns state that changes fetched data, such as filters, sort, or pagination.

## Consequences

- Local interaction does not create unnecessary refresh boundaries.
- A renderer selects how to store collapse state.
- A section can gain action slots without becoming a zone.
- This rule applies to future tabs, disclosures, and steppers.
