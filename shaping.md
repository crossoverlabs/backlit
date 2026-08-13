# Product design notes

This document records the initial product goals. It is not an API reference. ADRs and
the glossary define the current design.

## Goal

Backlit provides an SDK and protocol for internal applications, back-office tools, and
admin interfaces. It supports:

- dashboard widgets
- create, read, update, and delete operations
- tables and other data views
- workflow actions
- MCP tools

An author can build these features without frontend code. Different renderers can use
the same protocol for web, mobile, or MCP interfaces.

Backlit must work with existing application infrastructure. It does not require one
database, validation library, authentication system, or data structure.

## Data access

The SDK does not depend on a data adapter. Resolvers load data at request time. A host
can use any database or API client.

## Type safety

The SDK authoring API must be type-safe. Type errors must detect invalid field names,
addresses, and builder combinations before runtime. This is important for code that
agents generate.

## Resources

A resource is the main authoring unit. It defines fields and contains views, actions,
and lookups. A resource is not a protocol node.

### Fields

A field defines one value once. Views and forms can reuse the same field declaration.
The renderer can display the field differently in each context.

Fields must not define action validation. Validation belongs to the action schema.
Different actions can apply different rules to the same field.

A field can include stable properties that apply in all uses. Examples are:

- the field name and label
- its kind and format
- enum options
- relation information
- display and input hints

Authorization can remove or mask a field during node production. The field declaration
does not replace the action handler's write authorization.

### Field kinds

The initial design considered these value categories:

- text with formats such as email and phone
- number
- enum with one or many values
- date and time values
- range values
- structured JSON values
- ref relations
- has relations

The accepted field-kind list is in the glossary and contract. Extensions can add more
kinds.

## Actions

An action has a unique name, a standard schema, and a handler. The schema validates the
payload. The handler performs application work and returns a response.

An action can declare params. This supports operations on one record without a separate
row-action API. Bulk actions are deferred until after the first release.

Example structure:

```ts
const userList = users.view("list", resolver);

const createUser = users.action("create", schema, async (payload, ctx) => {
  await db.insertInto("users").values(payload);
  return ctx.redirectTo(userList).notify("User created.");
});
```

The exact response API is defined by ADRs 0090, 0092, and 0100.

## Views

A view is the page-level request unit. A view resolver loads data and returns blocks.
The protocol can be used by a web renderer, another UI renderer, or a non-UI client.

A block is not tied to one resource. It can use fields from more than one resource or
use fields that are local to the view.

Example structure:

```ts
const listUsers = users.view("list", async () => {
  const records = await db.query().from("users");

  return table()
    .setFields(users.pick("id", "email", "role"))
    .withData(records);
});
```

A view can declare params for record-specific data:

```ts
const showUser = users.view("show", { params: ["id"] }, async (ctx) => {
  const record = await db
    .query()
    .from("users")
    .where("id", ctx.paramValues.id)
    .first();

  return datalist()
    .setFields(users.pick("id", "email", "role"))
    .withData(record);
});
```

Filters, sorting, pagination, and actions are planned features. Their final APIs need
separate ADRs.

## Forms

A form is a block that submits one action payload. It uses fields that match the action
schema. The form can use a simple field list or nested layout blocks.

Example structure:

```ts
return createForm(createUser)
  .useInitial({ name: "", email: "" })
  .useContent(formFields(users.pick("name", "email", "role")));
```

The form protocol, initial values, field groups, options, and client state are defined
by ADRs 0080–0089.
