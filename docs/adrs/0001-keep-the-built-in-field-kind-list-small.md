# 0001. Keep the built-in field kind list small

- Status: Accepted
- Date: 2026-07-17

## Context

Each field kind requires support in every renderer. A format usually needs only a value
formatting function.

## Decision

Use a small built-in field kind list. Use formats for variants such as email, URL, and
phone. Add a kind only when its value has a different data structure or behavior.

The initial kinds are text, number, boolean, date, enum, ref, and has. ADR 0018 permits a
host extension to add a kind.

## Consequences

- Renderers have fewer required branches.
- New formats are easy to add.
- Unsupported values such as files and rich text stay deferred until there is a real
  requirement.
- Each kind has a default format.
