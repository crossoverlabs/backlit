# 0038. Use direct bindings for cross-references

- Status: Accepted
- Date: 2026-07-22

## Context

Views, actions, and forms can reference each other. Direct variable bindings give these references type checks. A reference cycle across modules can prevent TypeScript from inferring the types.

## Decision

Use direct bindings for authored cross-references. Do not replace them with string addresses.

For a cross-module cycle, add an explicit type annotation to each binding in the cycle. This prevents an implicit `any` type and keeps type checks.

## Consequences

- TypeScript and refactoring tools can follow references.
- A one-way reference needs no extra annotation.
- A cyclic reference needs local type annotations.
- Reference types must remain easy to write explicitly.
