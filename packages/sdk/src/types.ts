/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { AppPreferences, Field, TableNode } from '@backlit/contract'
import type { FIELD_NAME, TO_NODE } from './symbols.ts'

export interface Nodeable<T> {
  [TO_NODE](): T
}

export interface Named<Name extends string> {
  readonly [FIELD_NAME]: Name
}

export type AnyFieldBuilder = Nodeable<Field> & Named<string>

export type FieldNameOf<Fields extends readonly AnyFieldBuilder[]> =
  Fields[number][typeof FIELD_NAME]

export type PickedFields<
  Fields extends readonly AnyFieldBuilder[],
  Keys extends readonly string[],
> = { -readonly [Index in keyof Keys]: Extract<Fields[number], Named<Keys[Index]>> }

/**
 * The request context handed to a view's resolver. It is empty for now and
 * grows into request-scoped state — filters, sort, pagination, the user — as
 * those land.
 */
export type ViewContext = Record<string, never>

/**
 * A view's producer. It is evaluated per request: it fetches whatever the view
 * displays and returns the content block. The view node is built from what it
 * returns, so data is never baked into the definition.
 */
export type ViewResolver = (ctx: ViewContext) => Nodeable<TableNode> | Promise<Nodeable<TableNode>>

/**
 * The view's authored header ([[0051]]): a title and a line of description for
 * the page. Both are optional and static per view — the producer's statement
 * about the page, set when the view is registered, not fetched per request.
 */
export type ViewOptions = {
  title?: string
  description?: string
}

/**
 * Reports that a remapper could not coerce a value. Always returns `undefined`,
 * so a remapper can `return onDefect(reason)` in one statement. The caller owns
 * both the reason's context (row, column) and the policy (throw, warn, collect).
 */
export type OnDefect = (reason: string) => undefined

/**
 * A remapper turns whatever an adapter hands back into the representation the
 * protocol specifies for a field kind. It never decides presentation, that is
 * the renderer's job, driven by the hints on the field.
 *
 * A remapper owns the whole value, empty cases included: `null` and `undefined`
 * both reach it, and it decides whether they are empty data or a defect. Only a
 * missing key is withheld, because absence is the caller's concern, not the
 * field's. A value that cannot be coerced is a defect: call `onDefect` with the
 * reason and return its `undefined`, so the caller omits the key and reports
 * where.
 */
export type Remapper = {
  [Kind in Field['kind']]: (
    value: unknown,
    field: Extract<Field, { kind: Kind }>,
    onDefect: OnDefect
  ) => unknown
}

/**
 * A value the producer could not put on the wire, located to a row and column.
 * `rowIndex` is the position within the fetched result set, not a stable record
 * identity, so it is only meaningful alongside the query that produced it.
 */
export interface Defect {
  rowIndex: number
  key: string
  kind: Field['kind']
  value: unknown
  reason: string
}

/**
 * A lazy handle to a resource module. The app holds resources behind these, so
 * a resource is imported only when a request targets one of its views; until
 * then it is never evaluated. The module's default export is the resource.
 */
export type ResourceLoader = () => Promise<{ default: unknown }>

/**
 * One authored navigation entry. `resource` is constrained to the keys of the
 * app's registered resources, so a menu can only point at a resource the app
 * has. The `view` within it is a plain string — a view that does not exist is
 * caught when the entry is followed, not at authoring time.
 */
export type NavigationInput<ResourceKey extends string> = {
  label: string
  resource: ResourceKey
  view: string
  icon?: string
}

/**
 * The shape passed to `defineApp`. `resources` is a map of lazy loaders keyed by
 * the name a navigation entry addresses; `navigation` is authored against those
 * keys.
 */
export type AppConfig<Resources extends Record<string, ResourceLoader>> = {
  preferences?: AppPreferences
  resources: Resources
  navigation: NavigationInput<keyof Resources & string>[]
}

/**
 * Decides what happens when a cell cannot be coerced. Called once per defect.
 * It never changes the wire, which always omits the defective key; it exists to
 * report. A reporter may throw to fail loudly in development.
 */
export type DefectReporter = (defect: Defect) => void
