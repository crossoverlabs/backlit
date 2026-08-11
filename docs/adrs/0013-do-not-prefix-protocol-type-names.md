# 0013. Do not prefix protocol type names

- Status: Accepted
- Date: 2026-07-17

## Context

Names such as `BacklitTextField` and `BacklitTableNode` avoid import conflicts but make
all type names longer.

## Decision

Use unprefixed protocol type names. If a file has a real name conflict, use an import
alias or namespace import in that file.

## Consequences

- Public types stay short.
- Node types already use names such as `TableNode` and `ViewNode`.
- A later prefix change is a mechanical rename if conflicts become common.
