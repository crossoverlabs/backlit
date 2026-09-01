# 0149. Represent conditions as predicates, groups, and quantifiers

- Status: Accepted; replaces the protocol shape and SDK sketch of [[0144]]
- Date: 2026-09-01

## Context

[[0144]] selects a typed condition tree and rejects expression strings. Its
protocol shape was a first sketch. It gives comparisons an `op`, but it gives
Boolean composition separate `all`, `any`, and `not` properties. It also uses
one SDK method for each condition form. This shape becomes uneven when the
protocol adds presence tests, text tests, array tests, path operands, and nested
groups.

A condition can compare a path with a literal or with another path. Operations
such as membership, text suffix, array overlap, and length comparison can need
either source on the right. Boolean groups can contain predicates, quantifiers,
and other groups at any depth.

## Decision

The protocol has one condition family. Each member has a `kind` with the
`condition-` prefix. A condition is a predicate, a group, or a quantifier:

```ts
type ConditionOperand = { value: unknown } | { path: string };

type Condition = ConditionPredicate | ConditionGroup | ConditionQuantifier;

type ConditionPredicate =
  | {
      kind: "condition-predicate";
      path: string;
      op:
        | "eq"
        | "neq"
        | "gt"
        | "gte"
        | "lt"
        | "lte"
        | "in"
        | "not-in"
        | "text-contains"
        | "text-starts-with"
        | "text-ends-with"
        | "array-contains"
        | "array-overlaps"
        | "array-contains-all"
        | "length-eq"
        | "length-gt"
        | "length-gte"
        | "length-lt"
        | "length-lte";
      right: ConditionOperand;
    }
  | {
      kind: "condition-predicate";
      path: string;
      op:
        | "missing"
        | "present"
        | "null"
        | "not-null"
        | "empty"
        | "not-empty"
        | "filled"
        | "unfilled";
    };

type ConditionGroup = {
  kind: "condition-group";
  op: "all" | "any" | "none";
  conditions: [Condition, ...Condition[]];
};

type ConditionQuantifier = {
  kind: "condition-quantifier";
  path: string;
  op: "some" | "every";
  condition: Condition;
};
```

`ConditionOperand` makes the right source explicit. `{ value }` carries a
literal. `{ path }` reads current form data. The SDK checks that the two operand
types are compatible. It also checks these operation-specific rules:

- Equality operands have compatible value types.
- Ordered operands have compatible ordered types.
- `in` and `not-in` take an array of the left value type on the right.
- Text operations take a string on each side.
- `array-contains` takes one value of the array element type on the right.
- `array-overlaps` and `array-contains-all` take a compatible array on the
  right.
- Length operations take a number on the right.

The client compares current form data without coercion. An incompatible runtime
value makes the predicate false and reports a protocol defect in development.

Value-state predicates have exact meanings:

- `missing` means that the path does not exist or resolves to `undefined`.
- `null` means that the value is exactly `null`.
- `empty` means an empty string or an empty array.
- `filled` means not missing, not `null`, and not empty. `false` and `0` are
  filled.
- `present`, `not-null`, `not-empty`, and `unfilled` are the direct inverses.

There is no truthy predicate.

A condition group contains one or more conditions. Groups are recursive. `all`
uses AND, `any` uses OR, and `none` is true when no child is true. A one-child
`none` group negates any condition. There is no `condition-not` node. Direct
negative predicates use an inverse operation where one exists. For example,
not equal emits `neq`, not greater-than emits `lte`, and not in emits `not-in`.

Mixed groups keep their nesting. For example, an `all` inside an `any` inside a
`none` represents `NOT ((a AND b) OR (c AND d))`. A client evaluates groups
recursively and stops when the result is known.

A quantifier evaluates its child condition against array members. Paths in the
child condition are relative to the current member. `some` is true when at
least one member matches. `every` is true when every member matches and is true
for an empty array. An SDK `none` operation for array members emits a one-child
`condition-group` with `op: 'none'` around a `some` quantifier.

SDK conveniences do not add protocol nodes. An inclusive range emits an `all`
group with `gte` and `lte` predicates. A literal `containsAny` can emit an
`array-overlaps` predicate. A literal `containsAll` can emit an
`array-contains-all` predicate. The same predicates accept a right-side path,
which the client reads at evaluation time.

`reveal` and `enable` hold a `Condition`. They remain independent optional
properties on each in-form node. The SDK authoring surface that creates and
attaches these nodes is designed separately from this wire contract.

Conditions are presentation. They do not define validation, authorization,
arithmetic, date arithmetic, server lookups, asynchronous checks, or form UI
state such as dirty, touched, and invalid. A zone handles arithmetic, date
arithmetic, and other cases that need computation or server data. The renderer
owns sensible defaults for dirty, touched, and error state. These defaults do
not add protocol or SDK options.

## Consequences

- Every condition node is identifiable by its `condition-` kind prefix.
- Predicates use the same shape for literal and path operands.
- Recursive groups represent nested Boolean logic without expression strings.
- Direct inverse operations keep common negative predicates as one node.
- `none` provides general negation without a separate top-level kind.
- Quantifiers make row scope explicit in the protocol.
- The next design step can focus on SDK names and type inference without
  changing the wire tree.
