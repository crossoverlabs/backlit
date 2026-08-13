# 0083. Bind each form to an action schema

- Status: Accepted
- Date: 2026-07-30

## Context

An action schema validates all callers, including forms, tools, and agents. A form still needs compile-time checks that its field names exist in the action input.

## Decision

Create a form from its action:

```ts
const placeOrder = orders.action('place', schema, async (ctx) => {
  const payload = ctx.data
  // ...
})
const formBuilder = form(placeOrder)
```

The form retains the inferred action input type. Each form field name must be a key in that input:

```ts
formBuilder.fields(...orders.pick('taxId', 'channel'))
```

Do not generate the form from the schema. The schema defines what can be submitted. The form defines visible fields, order, and labels.

The check is one-way. Every form field must exist in the action input. The action input can contain keys that have no form field.

A schema-only field, such as `confirmPassword`, does not need a resource field.

## Consequences

- The field-name check is compile-time only because Standard Schema does not expose object keys at runtime.
- Conditional required validation belongs in the action schema.
- Reveal conditions and schema required rules can still become inconsistent.
- Zone `needs` paths can use the same action input type.
- The action remains independent from forms.
- Submit and clear control semantics remain open.
