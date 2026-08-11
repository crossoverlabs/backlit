# 0030. Build blocks from overridable parts

- Status: Accepted
- Date: 2026-07-22

## Context

A block can build a data model, render markup, and render field cells. A user can need different markup but want to keep the model and cell resolution.

## Decision

Build each block from these parts:

- A `use<Block>Model(node)` hook builds and returns the data model.
- A cell component resolves field primitives from the registry.
- The block component calls the hook and renders the markup.

Export the model hook and cell component. Do not extract a markup abstraction. To override a block, import the reusable parts and write new markup.

Export block parts from `@backlit/ui/blocks`. Export primitive parts from `@backlit/ui/primitives`. The package root exports provider and renderer integration.

## Consequences

- A custom block can reuse the standard model and cells.
- Markup is not a reusable extension point.
- Each new block follows the same file structure.
- Primitive registries control field-cell overrides.
