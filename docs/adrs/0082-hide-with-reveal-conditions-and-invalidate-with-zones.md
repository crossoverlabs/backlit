# 0082. Hide with reveal conditions and invalidate with zones

- Status: Superseded in part — [[0144]] replaces the condition shape; [[0145]] keeps concealed values in current form data but removes their controls from submission
- Date: 2026-07-30

## Context

Some form content already exists and only needs conditional display. Other content depends on a server request. These cases need different value-retention rules.

## Decision

Represent a reveal condition as serializable data, not a function. Use a map of field path to expected value. All entries use AND logic:

```ts
.revealWhen('shipPackage')
.revealWhen({ method: 'express' })
.revealWhen({ country: ['US', 'CA'] })
.revealWhen({ shipPackage: true, country: ['US'] })
.revealUnless({ sameAsBilling: true })
```

Do not add OR expressions. Use a zone when the condition needs more logic or server data.

Do not add conditional required rules to reveal conditions. The action schema owns required validation ([[0083]]).

A reveal condition hides content but keeps its values. Hidden values still submit.

A refreshed zone removes values from its old produced content. Those values are invalid for the new zone response.

Reveal conditions are not access control. The producer must omit data that a user must not receive.

## Consequences

- A hidden reveal region does not request data.
- Typed control values are required for correct condition comparison.
- Blocks inside forms can use the same condition type.
- Repeater paths that reference form-level values remain open.
- Server omission conditions need a different name from client reveal conditions.
