# SDK documentation coverage

The SDK source and tests define the supported behavior. ADRs provide context;
an older ADR does not override the current source.

## Usage coverage

| SDK area                                                                                        | Reference                                           |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| App, areas, navigation, manifest, resource loading                                              | [App](docs/reference/app.mdx)                       |
| Resource fields, groups, endpoint registration, discovery                                       | [Resources](docs/reference/resources.mdx)           |
| Kernel, middleware, context, transport, HTTP request accessors, responses                       | [Requests](docs/reference/requests.mdx)             |
| View definitions, arguments, addresses, breadcrumbs                                             | [Views](docs/reference/views/view.mdx)              |
| Zones, partial requests, registration                                                           | [Zones](docs/reference/views/zone.mdx)              |
| Action validation, execution, rejections, notifications, redirects, refreshes                   | [Actions](docs/reference/views/action.mdx)          |
| Lookup definitions, parameters, data, roles, input consumers                                    | [Lookups](docs/reference/views/lookup.mdx)          |
| State atoms, filter bindings, pagination, sorting, URL serialization                            | [State](docs/reference/state.mdx)                   |
| All six filter kinds                                                                            | [Filters](docs/reference/filters/index.mdx)         |
| All eight field kinds, options, copies, data conversion                                         | [Fields](docs/reference/fields/index.mdx)           |
| Table, datalist, list modes, timeline modes, panels, sections, groups, callouts, tabs, segments | [Blocks](docs/reference/blocks/index.mdx)           |
| Forms, fields, roles, conditions, repeaters                                                     | [Forms](docs/reference/forms/index.mdx)             |
| Widgets, widget groups, all four chart kinds                                                    | [Widgets](docs/reference/widgets/index.mdx)         |
| Links, visits, small action forms, search inputs, options inputs                                | [Targets](docs/reference/targets/index.mdx)         |
| View, lookup, and action agent metadata                                                         | [Agents](docs/reference/agents.mdx)                 |
| Extensions, macros, remappers, defects, builder contracts                                       | [Extensions](docs/advanced/extensions.mdx)          |
| Custom field roles                                                                              | [Field roles](docs/advanced/field-roles.mdx)        |
| Public classes, factories, helpers, error exports                                               | [Generated SDK API](docs/reference/api/sdk.mdx)     |
| Exported types and type helpers                                                                 | [Generated types](docs/reference/api/types.mdx)     |
| All exported builder and state symbols                                                          | [Generated symbols](docs/reference/api/symbols.mdx) |

## Verification limits

`pnpm --filter @backlit/docs test` reports the current page, example, and export
counts. It executes every referenced resource example and selected complete
request flows. SDK tests cover detailed runtime and type behavior.

The docs build checks static site rendering. Browser checks verify navigation,
source-file selection, and protocol tabs. The examples do not mount the React
renderer. Client interactions belong to the UI package tests.

When you add an SDK feature, update its usage page and a checked example before
you regenerate declarations. The API comparison detects changed signatures;
it cannot determine whether an explanation is complete or correct.
