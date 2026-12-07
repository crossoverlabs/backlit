# `@usebacklit/sdk`

- Side: Server
- It holds: The builders that make the protocol, and the stock blocks. They use only the public API of `foundation`.
- It can import: `protocol`, `foundation`

## Testing

Framework: Japa. Read `docs/testing/japa.md` at the root of the repository.

- Level: unit
- Surface: each builder and each stock block
- Consumer: a developer who builds an admin
- What the consumer can see: the protocol data that a builder makes, the errors
- Types: each export of the public API has type tests. They prove what it accepts, what it returns, and what it refuses. Use `expectTypeOf` from `@japa/expect-type` for a type that must hold, and `@ts-expect-error` with its reason for a call that must fail. A criterion about types is done only when `pnpm typecheck` passes with these tests. The test run does not check types.
