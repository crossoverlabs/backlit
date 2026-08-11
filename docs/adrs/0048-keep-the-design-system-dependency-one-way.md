# 0048. Keep the design-system dependency one-way

- Status: Accepted
- Date: 2026-07-23

## Context

The design system is a separate package ([[0047]]). Its boundary must remain clear as the system grows.

## Decision

A design-system component does not depend on Backlit concepts. It can know variants, interactions, and children. It cannot know resources, views, fields, or protocol nodes.

Use this test: Can a non-Backlit app use the component without changes? If yes, it belongs in the design system. If no, it belongs in Backlit.

If a generic component needs domain behavior, provide it through a property, slot, render function, or injected fetcher. Do not import Backlit into the design system.

## Consequences

- The package dependency remains one-way.
- Domain behavior enters generic components through public inputs.
- A component that needs Backlit concepts moves to `@backlit/ui`.
- CSS tokens use the same dependency direction ([[0049]]).
