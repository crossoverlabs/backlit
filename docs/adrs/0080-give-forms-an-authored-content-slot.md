# 0080. Give forms an authored content slot

- Status: Accepted
- Date: 2026-07-30

## Context

A form can contain input fields, read-only data, and zones that update dependent content. A terminal block that accepts only `Field[]` cannot contain these nodes. A form is also not a refresh scope.

## Decision

A form is a block with an authored slot:

```ts
FormNode.slots.content: (Block | ZoneNode)[]
```

It is a container under [[0055]], not a new protocol level.

Field blocks are classified by submitted data structure:

| Block           | Submitted data                 |
| --------------- | ------------------------------ |
| `form-fields`   | Each field at its own key      |
| `form-group`    | One object at the group key    |
| `form-repeater` | An array of objects at the key |

Do not add a separate list of scalar values. Use a repeater with one field.

`form.group()` defines nested submission data. It is different from `fields.group()`, which creates one displayed composite value from a flat record.

A read-only block inside a form does not register input values. `form.fields(...)` creates a field block for the form slot.

## Consequences

- Zones can occur inside forms.
- Forms can occur inside zones.
- A form in a zone cannot contain another zone.
- Blocks inside forms can have reveal conditions.
- Display grouping and submission grouping remain separate.
- Multi-step forms remain open and can need an extension.
