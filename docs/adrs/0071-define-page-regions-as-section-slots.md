# 0071. Define page regions as section slots

- Status: Accepted
- Date: 2026-07-29

## Context

Record pages often have main activity content and related identity content beside it. A generic panel group would need unlimited layout settings. A view-level split would also affect full-width content that must remain above the split.

## Decision

Add an optional `aside` region to a section:

```ts
slots: {
  content: (Block | ZoneNode)[]
  aside?: (Block | ZoneNode)[]
}
```

`content` and `aside` identify semantic roles. They do not identify left, right, width, or column count. A renderer can place them side by side or in sequence.

Put these regions on each section, not on the complete view. A full-width widget group above a split area uses two sections.

A nested section can define its own aside region.

## Consequences

- Do not add a panel group.
- A new semantic page region requires a new named slot.
- A zone can occur in either section slot.
- Width, fixed position, and narrow-screen behavior remain renderer decisions.
- The view does not get the same regions.
