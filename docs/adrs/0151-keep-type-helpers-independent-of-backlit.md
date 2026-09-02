# 0151. Keep type helpers independent of Backlit

- Status: Accepted
- Date: 2026-09-01

## Context

Some TypeScript operations need complex conditional and mapped types. Keeping
these operations in a product package makes its domain types difficult to read.
It can also cause the same operation to have different implementations in
different packages.

`@backlit/types-helpers` gives these operations one package. The Backlit scope
identifies who maintains the package. It must not limit the helpers to Backlit.

A product requirement can easily enter a generic helper as a hidden rule. This
would make the helper difficult to reuse and would hide product policy outside
the package that owns that policy.

## Decision

`@backlit/types-helpers` contains only generic TypeScript type operations. Each
operation must be useful in a TypeScript project that does not use Backlit.

A helper must follow these rules:

- Its inputs and outputs use general TypeScript concepts.
- Its name does not use Backlit product terms.
- Its behavior does not depend on the Backlit protocol, SDK, renderer, forms,
  fields, actions, resources, or other product concepts.
- Its public declarations have no production dependency on another Backlit
  package. Backlit development tools can stay as development dependencies.
- Its tests use neutral TypeScript data shapes and need no Backlit package.
- Code adapted from another project keeps its source and license information.

Examples of generic helpers include `Paths`, `Get`, `IsAny`, and `IsNever`.
Examples that do not belong in this package include `DataPath`,
`ConditionOperand`, and `GetFieldValue`.

Backlit-specific policy stays in the package that owns the policy. That package
can compose generic helpers or pass generic options to them. A generic helper
must not add a default or a special case only because one Backlit feature needs
it.

If a Backlit requirement cannot be expressed with an existing helper, first
decide if the new operation is useful outside Backlit. Add it to
`@backlit/types-helpers` only when the answer is yes. Otherwise, keep it in the
Backlit package that needs it.

## Consequences

- Backlit domain types stay small and show only domain decisions.
- Other TypeScript projects can use the helper package without Backlit
  knowledge.
- The helper package can evolve as an independent TypeScript utility package.
- A Backlit package can need a small wrapper around a generic helper.
- Product policy remains visible in the product package and its ADRs.
