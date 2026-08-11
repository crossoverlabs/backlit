# 0051. Give each view its own header

- Status: Accepted
- Date: 2026-07-23

## Context

A view needs a title and description that identify the page. A navigation label cannot supply this information because some views have no navigation entry.

## Decision

Add optional `title` and `description` properties to `ViewNode`. These scalar properties are not slots because they are not node lists.

The producer sets them. The page renderer shows them above content. It shows no header when both properties are absent.

Navigation labels and view titles remain separate authored values. Neither value is derived from the other.

## Consequences

- Collection and detail pages can have headers.
- Blocks do not need to name the complete page.
- A navigation label and view title can become inconsistent.
- Existing views without header properties continue to render.
- A future header action needs a separate decision.
