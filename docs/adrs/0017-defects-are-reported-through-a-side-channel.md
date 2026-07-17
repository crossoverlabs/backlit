# 0017. Defects are reported through an `onDefect` side-channel

- Status: Accepted
- Date: 2026-07-17

## Context

When a cell cannot be coerced, two audiences care about different things. The operator
looking at the panel needs the cell to read as "do not trust this," distinct from an
empty cell. The developer needs to know what broke and where, so they can fix it. A single
return value cannot serve both, and the value that is dangerous to overload is `null`,
which already means "empty data."

## Decision

A cell has three states: the key is **missing** (a structural defect), the value is
**empty** (`null`/`undefined`, legitimate data), or the value is a **defect** (present but
un-coercible). A remapper reports a defect by calling `onDefect(reason)`, which returns
`undefined`; the caller then omits the key from the wire. Empty survives as `null`.

`onDefect` is a reporting side-channel, not the return value. The caller owns both the
context (row index, column key, which it holds at the call site) and the policy — the
default warns to the console and never throws, so a broken cell cannot take down the render
path; a caller may swap in a reporter that throws in development or collects for a report.

## Consequences

- Defect and missing-key both collapse to an absent key on the wire, which is correct: they
  mean the same thing to the renderer. The reason, useful only to a developer, travels the
  side-channel where a developer is listening.
- Calling `onDefect` is deliberate, so an override that falls off the end and returns
  `undefined` without calling it is distinguishable from a declared defect.
- The row index is a weak locator — position in a result set, not a stable record identity.
  It is what exists until the `identifier` modifier from `shaping.md` does.
- This is what lets rendering stay lenient ([[0014]]) without going silent: best-effort on
  the wire, loud to the developer at author time.
