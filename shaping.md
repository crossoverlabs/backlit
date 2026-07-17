## Goal

The goal of Backlit is to provide a rich SDK + Protocol for expressing common operations that most of the internal apps, backoffice panels and admin dashboards needs. It includes:

- Creating dashboard widgets
- Performing CRUD actions
- Displaying data using rich interface elements like tables, boards, and so on.
- Defining actions that can execute workflows
- Exposing MCP tools
- And the list will keep on expanding as we go

The major difference or USP of Backlit is, you never write frontend code (unless you really want to). The Backlit protocol is used to create a variety of apps. A frontend renderer can use this protocol to create a frontend app, a mobile renderer can create a mobile app, a MCP viewer can use the same read/write actions as tools. 

Another key aspect of Backlit is, it allows users to use their existing infra and packages. For example: We don’t ship with baked-in validation (use whatever you like), we don’t ship Auth (use whatever you like), we don’t ship opinions around how the data should be shaped (we are an admin dashboard that is meant to view/act on existing data). Because of these decisions, our APIs will take one way or the other.

## Data adapter agnostic

Entire SDK is data adapter agnostic and data is fetched at runtime. We will see that later in this doc.

## Type-safe SDK

The entire authoring layer of SDK has to be strictly type-safe, since that is what will allow agents to write the scaffolding and have a deterministic gate to make sure everything works.

## Resource - The backbone

There are no resources at the protocol layer. Protocol is all about expressing tables, boards, detail views, and so on. Resource is part of the authoring layer and its primary job is to make authoring easy and avoid repeating things that can be expressed once.

A small change, protocol has to be resource aware, since a lot of identifiers will point to other resources.

### Fields

Fields is the first primitive that is defined at the resource level and then every other API can use the resource to reference fields. This is because fields never change. If there is a table called `users` with a columns `name`, `email`, `role` , `created_at`, `username`. Then the types and constraints of these fields will always be the same, no matter what.

It’s not like the role is an enum or string values during display and suddenly a boolean during creation. Ofcourse, forms will render an enum differently from a table, but that is per rendering layer decision. Hence, it does make sense to define fields once.

```jsx
import { defineResource, fields } from '@backlit/sdk'

const resource = defineResource('users', [
  fields.string('name', { label: 'Full Name' }),
  fields.identifier('id', { readOnly: true }),
  fields.email('email', {
    visibleWhen: (value, ctx) => {
      return ctx.user.role === 'admin'
    }
  }),
  fields.enum('role', { options: roleOptions, display: 'badge' }),
  fields.dateTime('createdAt', { readOnly: true }),
  fields.dateTime('updatedAt', { remap: (value) => value.toRelativeFromNow() }),
])
```

Here’s something super critical about fields, that is deciding how much configuration they should carry. 

**On one spectrum we may feel like defining validation rules directly on the fields.** However, that goes against the Backlit design, because we want to validation agnostic. Also, global/universal validation rules don’t really work. Validations are more of an action concern. And many actions touches multiple resources and not just one.

Also, if we infer validations from the fields and then automatically validate every payload, then we will enforce a strict over the wire format for form submissions or data acceptance. Something we must avoid.

**The other spectrum is to make fields 100% dumb.** But then that defeats the purpose of having a shared list in first-place.

The criteria here is to not find a purity with what goes in fields and what not. Instead, observe that from real world patterns. Let’s take a couple of examples.

#### Column level permissions

In the following example, we are saying that only admins can view the email for a user. I cannot see any possible reason or scenario, where this condition has to be defined on per view/per API response basis. If email has to be hidden, it has to be hidden everywhere.

```jsx
fields.email('email', {
  visibleWhen: (value, ctx) => {
    return ctx.user.role === 'admin'
  }
})
```

#### Read-only or immutable fields

In the following example, we are saying the `id` is a read-only field. One more time, I cannot think of a scenario, where `id` becomes writeable too when shown in a different view. 

```jsx
fields.email('email', {
  visibleWhen: (value, ctx) => {
    return ctx.user.role === 'admin'
  }
})
```

Anything beyond this, I don’t think should live on fields.

### Field types

A field could of many types. To begin, we will need support for basic data-types like

- string, format (email, phone, and so on)
- number
- enum - choice ( hint - radio, tag )
- enumArray - multiple ( hint - checkbox, tag )
- date
- dateTime
- time
- range ( hint - slider, rating )
- json (pluck - id)
- jsonArray (pluck - id)
- ref (key, value, resource, multiple) - References another resource. Like organisation on a user, tags on post, category on post. A reference never allows adding text input. It will always show a select box with search to search the reference and use it as the value. Think of ref like, belongsTo, manyToMany
- has (resource, multiple) - Reference another resource, but this time as a hasMany or hasOne. Like user has posts, user has profile, user has logins and so on.

#### Modifiers

A modifier can be applied on any field

- identifier - The field is an id and the renderer may decide to render is in a different style
- secret - The value is a secret, hence must never be displayed as it is. If it leaks in the response, then display it as `xxxx`

### Actions

Actions are functions that can be called to act on something. They are most dumbest layer in Backlit, because one is literally just defining a function with a validation schema and every other logic lives within the action callback.

The schema has to be standard schema.

The action is defined on the resource, so that we can namespace it also save it as a reference on the resource. Also, the action itself needs a unique name. In the following example, the action will be uniquely named as `users.save`.

```jsx
import { defineResource } from '@backlit/sdk'

const resource = defineResource('users', [])

const createUser = resource.action('create', z.object({}), (payload, ctx) => {
  await db.insertInto('users').values(payload)
  return ctx.success()
})
```

Actions are also divided into different categories. A standalone action acts on the resource collection. For example, create a new user, new post and so on. Whereas, a `rowAction` acts on a row given its id. A bulk action acts on multiple rows, given an array of ids.

```jsx
const updateUser = resource.rowAction('update', z.object({}), (id, payload, ctx) => {
  await db.insertInto('users').values(payload).where('id', id)
  return ctx.success()
})

const exportSelectedUsers = resource.bulkAction('export', z.object({}), (ids, payload, ctx) => {
  const users = await db.selectFrom('users').whereIn('id', ids)
  return ctx.download(users, { as: 'users.csv' })
})
```

### Views

Views are only way to display something on a page, on in fact even create a page in first place. A table of users is a view, create a new user is a view and so on. There will be dedicated builders to render elements in a view. Also, remember, these views are portable on mobile, browser and even MCP renderers or can be used as plain JSON API.

In the following example, we display a table with fields and filters. The same filters are used for display and also for narrowing down the query. As you can notice, the table is not tied to a resource, it is a generic table builder. However, it can piggyback on the resource to define its fields.

```jsx
const userFilters = defineFilters([
  filters.multiple('role', { options: roleOptions, label: 'Role' }),
  filters.dateRange('createdAt', { label: 'Account creation' })
])

const listUsers = resource.view('list', function (ctx) {
  const query = db.query()
  if (userFilters.role) {
    query.whereIn('role', userFilters.role)
  }
	if (userFilters.created_at) {
    query.whereBetween('created_at', userFilters.createdAt)
  }
  
  const users = await query.exec()
  return table
    .withFields(resource.pluck('id', 'email'))
    .useData(users)
    .withFilters(userFilters)
})
```

Now let’s say within the same table, I want to display columns from a related resource. I can do so as follows.

```jsx
const listUsers = resource.view('list', function (ctx) {  
  const users = await db.query().innerJoin('user_logins', 'users.id', 'user_logins.user_id').exec()

  return table
    .withFields([
      ...resource.pluck('id', 'email'),
      ...userLoginResource.pluck('id')
    ])
    .useData(users)
    .withFilters(userFilters)
})
```

If I wanted to show a count of user followers. I can do that as follows.

```jsx
const listUsers = resource.view('list', function (ctx) {  
  const users = await db.query().select('select count * as followers from user_network where users.id === user_network.following_id').exec()

  return table
    .withFields([
      ...resource.pluck('id', 'email'),
      field.number('followers', { suffix: ' Followers' })
    ])
    .useData(users)
    .withFilters(userFilters)
})
```

If I wanted to display multiple keys from a relationships. I can do that as follows

```jsx
const listUsers = resource.view('list', function (ctx) {  
  const users = await db.query().preload('emails').exec()

  return table
    .withFields([
      ...resource.pluck('id', 'email'),
      field.multiple('emails', { key: 'email', display: 'badge' })
    ])
    .useData(users)
    .withFilters(userFilters)
})
```

Tables can also define actions. There could be a either a bulk action, multiple row level actions, and on click action.

```jsx
table
  .withFields([])
  .useData(users)
  .onClick(actions.navigateTo(createUserForm))
  .rowActions([
    actions.navigateTo(editUserForm, { as: 'modal' }),
    deleteUserAction
  ])
  .bulkActions([
    exportSelectedUsers,
  ])
```

Similar to tables, there will be dedicated builders for creating detailed views, board views, and so on. However, they will be decoupled from resource, which allows to them render and display anything, even cross resources or data that has no resource in first place.

### Forms

Forms are one of the many ways to invoke an action and they are defined as views. In the following example, we display the form fields resource.

```jsx
const createUser = resource.action('create', z.object({}), (payload, ctx) => {
  await db.insertInto('users').values(payload)
  return ctx.success()
})

const createUserForm = resource.view('createUser', function (ctx) {  
  form
    .withFields(resource.pluck('name', 'email', 'role'))
    .saveAction(createUser)
    .clearAction('Clear')
})
```

If we want more control over the layout, we can define the it as follows.

```jsx
form
  .group((group) => group.fields(resource.pluck('name', 'email')))
  .group((group) => group.fields(resource.pluck('role')))
  .separator()
  .saveAction(createUser)
  .clearAction(action.clearForm(), { label: 'Clear' })
```