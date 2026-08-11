# 0053. Add a semantic tone to enum options

- Status: Accepted
- Date: 2026-07-23

## Context

Enum badges can use color to identify states such as success, warning, or danger. A literal color in protocol data would bypass host theme tokens.

## Decision

Add this optional property to `EnumOption`:

```ts
tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
```

The producer sets the meaning. The renderer maps it to a themed badge variant. An option without a tone uses `neutral`.

Tone belongs to the option because one enum can contain options with different meanings.

## Consequences

- Status badges can use semantic color.
- The tone list is closed and has five values.
- Literal colors are not valid tone values.
- Existing options remain neutral.
- The host controls actual colors through theme tokens.
