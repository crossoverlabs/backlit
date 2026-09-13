# 0178. Register the Markdown display as a block

- Status: Accepted; amends [[0165]] and [[0177]]
- Date: 2026-09-13

## Context

The Markdown preview uses the blocks registry. The Markdown display still uses
a separate prop and separate logic to select host and extension overrides.

## Decision

Register the display as `blocks.markdown`. Remove the separate `markdown` prop
from `BacklitApp`, `BacklitProvider`, and client extensions. Use the standard
blocks registry merge for both display and preview.

The display component still receives `{ source: string }`. The built-in
component renders Markdown through the design system. The built-in preview
uses `blocks.markdown`. A host can replace the preview independently through
`blocks['markdown-preview']`.

## Consequences

- Hosts and extensions configure both components through `blocks`.
- Existing display overrides must move to `blocks.markdown`.
- The provider no longer needs separate Markdown selection logic.
