# 0048. The design-system boundary is one-way by definition

- Status: Accepted
- Date: 2026-07-23

## Context

With the design system extracted into its own package ([[0047]]), the dependency runs one way today.
The real question is whether it holds as the system grows — whether a design-system component will
ever have a genuine need to reach back into Backlit. If that need is real, the package boundary is a
fiction waiting to break.

## Decision

A design-system component never depends on Backlit, and this is definitional, not a rule enforced by
watching imports. A design-system component is domain-agnostic: it knows variants, interaction and
children, never a Backlit concept — no resource, view, field or node. The moment a component needs
one of those, it has stopped being a design-system component and become a Backlit block or primitive.

The test for which side a component belongs on: **would a non-Backlit app use it unchanged?** Yes —
it is the design system's. No — it is Backlit's.

When a design-system component appears to need the domain, the resolution is inversion, never an
import: the component exposes a prop, a slot or a render-prop, and Backlit fills it. A generic table
takes column definitions and renders them; Backlit maps fields to columns and passes them down. An
autocomplete takes an injected fetcher ([[0045]]); Backlit provides it. The urge to import Backlit
into a design-system component is the signal to invert or to re-home the component — never to add the
import.

## Consequences

- The one-way dependency is structural, held by what the layers are, not by vigilance over each new
  import.
- A component's side is settled by the litmus test, so a borderline case has an answer rather than a
  debate.
- Inversion keeps presentational components reusable: the thing that would have coupled them to
  Backlit becomes a prop any caller can fill.
- Theming is the same inversion expressed in CSS rather than props ([[0049]]).
