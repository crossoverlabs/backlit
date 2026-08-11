# 0063. Write plain code comments for every member

- Status: Accepted
- Date: 2026-07-28

## Context

Some code comments required ADR knowledge, used project metaphors, or described behavior that did not exist. Documentation coverage also depended on individual judgment.

## Decision

Write code comments in plain English for a reader who has not read the ADRs. Document every property and method.

Apply these rules:

- Do not put ADR references in source code comments.
- Do not use private design vocabulary when a direct description is available.
- Define a concept by its essential property.
- Give every property and method at least one useful line.
- Do not describe behavior that code does not implement.

Use a longer comment only when the code has an important constraint that is not visible.

## Consequences

- Source comments do not depend on ADR history.
- Hard-to-describe members can identify code that does too much.
- Uniform documentation coverage does not imply that a member is unusual.
- This rule applies to `packages/*/src`. Tests can keep comments that explain assertions and `@ts-expect-error` use.
