# 0207. Let an extension contribute middleware and areas

- Status: Accepted; extends the extension API of [[0109]]
- Date: 2026-10-01

## Context

Today an extension is a function that the app runs one time. It adds macros, such as a
field builder, and returns its name and version for the manifest.

An auth extension must do more. It must run middleware that sets `ctx.user` and serves
the login page. Other extensions, such as an audit log, must add their own resources
and navigation. An extension is a small app, and it must contribute the same parts as
an app.

## Decision

An extension returns its identity and the parts that it contributes:

```ts
type BacklitExtension = () => {
  name: string
  version: string
  middleware?: MiddlewareLoader[]
  areas?: {
    [area: string]: {
      label: string
      icon?: string
      resources: Record<string, ResourceLoader>
      navigation: NavigationItem<string>[]
    }
  }
}
```

The parts have the same form as the parts of `defineApp`.

An extension that needs configuration is a function that returns the extension:

```ts
defineApp({
  extensions: [emailPasswordAuth({ users })],
  ...
})
```

### Middleware order

The middleware of the extensions runs first, in the order of the `extensions` list.
The middleware of the app runs after it. So an app middleware can read the values that
an extension sets, such as `ctx.user`.

### Areas

The app adds the areas of each extension to its own areas. The rules for the areas of
the app apply:

- Two areas cannot have the same name. When an extension area has the name of an app
  area or of an area of another extension, the app throws an error.
- Two areas cannot register the same resource. The existing check applies.

The manifest shows the extension areas after the app areas, in the order of the
`extensions` list.

### Manifest identity

The manifest still gets only the name and the version of each extension.

### Context values

An extension adds a value to the context with declaration merging on `RequestContext`,
and its middleware sets the value. For example, an auth extension adds
`ctx.emailPasswordAuth`. This needs no new API.

## Consequences

- An auth extension contributes its middleware without help from the app.
- An extension can ship complete resources with their views, actions, and lookups.
- The typed resource map of the app does not include extension resources. A navigation
  entry of an extension can point only at the resources of that extension.
- An extension cannot put its middleware between two app middleware.
