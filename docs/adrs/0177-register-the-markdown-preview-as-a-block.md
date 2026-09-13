# 0177. Register the Markdown preview as a block

- Status: Accepted; amends [[0171]]
- Date: 2026-09-13

## Context

[[0171]] added a separate `markdownPreview` prop to the provider. `BacklitApp`
does not pass this prop to the provider. It already passes the blocks registry.

## Decision

Register the preview as `blocks['markdown-preview']`. Remove the separate prop
from the provider and client extensions. Hosts and extensions use the same
registry entry. Later extensions replace earlier entries. The host entry has
final precedence.

The component still receives `{ source: string }` and runs inside the form.
It can read other fields through `useFormValues()`. It is a client component;
this change does not add a protocol node or a server builder.

The built-in preview uses the resolved `markdown` display component. The
`markdown` prop continues to control the display of stored Markdown.

## Consequences

- `BacklitApp` passes preview overrides through its existing `blocks` prop.
- Existing preview overrides must move to `blocks['markdown-preview']`.
- Hosts continue to own email templates and preview rendering.
