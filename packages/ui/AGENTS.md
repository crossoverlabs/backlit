# `@usebacklit/ui`

- Side: Client
- It holds: The package that an app installs. It maps the protocol to design system components through `ui-core`.
- It can import: `protocol`, `ui-core`, `design-system`

## Testing

Framework: Vitest, in a browser. Read `docs/testing/vitest.md` at the root of the repository.

- Level: functional
- Surface: each block, rendered alone from protocol data
- Consumer: a developer who installs `ui`, and the person who uses it
- What the consumer can see: the rendered block and how it reacts to the person
- Types: each export of the public API has type tests. They prove what it accepts, what it returns, and what it refuses. Use `expectTypeOf` from `vitest` for a type that must hold, and `@ts-expect-error` with its reason for a call that must fail. A criterion about types is done only when `pnpm typecheck` passes with these tests. The test run does not check types.

## Components

Give each format of a field kind its own component, so that each component is easy to reason about.
