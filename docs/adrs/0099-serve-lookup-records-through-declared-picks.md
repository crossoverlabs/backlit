# 0099. Serve lookup records through declared picks

- Status: Accepted; completes the lookup request defined in [[0097]]; amended by [[0119]]
- Date: 2026-08-05

## Context

Inputs need server-provided record choices, such as customers or addresses. This is different from view, zone, and action requests. A general JSON endpoint API is not required for the known cases.

## Decision

Declare a lookup on the resource that owns the offered records:

```ts
customers.lookup("picker", resolver);
```

The resolver declares the fields that the lookup can provide and sets matching records. Production remaps those records through the declared fields.

A consumer narrows the lookup with an input variant:

```ts
lookupVia(picker, {
  display: ["avatar", "name"],
  pick: "id",
  fill: { city: "shipCity" },
});
```

`display` defines visible record fields in order. `pick` defines the scalar value written to the input. `fill` maps other record fields to sibling input names.

The protocol variant includes lookup identity and these field names. A lookup request
sends only `searchQuery`. The response node includes declared fields, role selections,
and remapped records.

Field builders declare their protocol value type. Form field binding checks that a lookup pick value is valid for the action input. A field kind without a declared value type continues to use name-only checks.

A zone changes which questions the form contains. A lookup changes the value of an existing question after a user selection. A zone refresh must not overwrite a surviving input value.

For an edit form, a selected relation initial value includes `{ value, label }`. The value seeds react-hook-form before mount. The label initializes the picker without another request.

## Consequences

- `lookupVia` is now implemented.
- The project does not add a general endpoint API.
- `FieldBuilder` gains a value type parameter.
- Static enum options and fetched lookup records remain separate sources.
- Any input kind whose variant registry includes `LookupTarget` can use a lookup.
- Dependent lookups, preflight validation, and app-owned lookups remain open.
