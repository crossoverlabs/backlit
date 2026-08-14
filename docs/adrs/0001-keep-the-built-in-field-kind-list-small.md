# 0001. Keep the built-in field kind list small

- Status: Accepted; amended by [[0119]]
- Date: 2026-07-17

## Context

Each field kind needs server and frontend behavior for the roles that support it. Many
presentation changes do not change what the value means.

## Decision

Use a small built-in field kind list. Use role variants for choices such as email, URL,
and phone. Add a kind only when its value has a different data structure or behavior.

The initial kinds are text, number, boolean, date, enum, ref, and has. ADR 0018 permits a
host extension to add a kind.

## Consequences

- Role remapper and primitive maps stay small.
- New variants do not require a new field kind.
- Unsupported values such as files and rich text stay deferred until there is a real
  requirement.
- Each supported role and kind pair has default behavior.
