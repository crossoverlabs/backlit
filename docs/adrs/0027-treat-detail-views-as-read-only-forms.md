# 0027. Treat detail views as read-only forms

- Status: Superseded by [[0069]] (2026-07-28)
- Date: 2026-07-22

## Context

Forms and detail views both use labels, values, sections, and field groups. The original design tried to use one model for both.

## Decision

A detail view uses form structure in read mode. A form uses the same structure in write mode. Sections group rows. Field groups state that fields belong together without defining a grid.

## Consequences

- The design has no separate detail-view model.
- Sections describe meaning. The renderer controls layout.
- This record does not define form submission.

## Superseded (2026-07-28)

Display and input need different components. For example, an enum display can be a badge, while an enum input can be a searchable select.

[[0069]] replaces this decision with separate properties and form blocks. Both blocks use the same field declarations. [[0068]] keeps field groups as a field kind. The shared polymorphic row value is removed.
