/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Block, Field, ZoneNode } from '@backlit/contract'
import type { Defect, FieldRemapperMap, ParamNames, ReportDefect } from '../src/types.ts'
import { defineResource } from '../src/resource.ts'
import { FieldRemappers } from '../src/field_remappers/main.ts'
import { fields } from '../src/builders/fields/main.ts'
import { charts } from '../src/builders/charts/factory.ts'
import { linkTo } from '../src/builders/link_target.ts'
import { RequestContext } from '../src/request_context.ts'
import { VALUE_FOR } from '../src/symbols.ts'

/** What a context builder needs from a definition: its address parts. */
type Addressed<Params extends ParamNames> = { resource: string; name: string; params: Params }

/** Builds the context the kernel creates for one view request ([[0109]]). */
export function viewContext<Params extends ParamNames>(
  definition: Addressed<Params>,
  args: string[] = []
): RequestContext<'view' | 'zone', Params> {
  return new RequestContext({
    kind: 'view',
    resource: definition.resource,
    name: definition.name,
    args,
  })
}

/** Builds the context the kernel creates for one zone partial ([[0109]]). */
export function zoneContext<Params extends ParamNames>(
  definition: Addressed<Params>,
  args: string[] = []
): RequestContext<'view' | 'zone', Params> {
  return new RequestContext({
    kind: 'zone',
    resource: definition.resource,
    name: definition.name,
    args,
  })
}

/**
 * Builds the context the kernel creates for one action request ([[0109]]):
 * the parsed payload sits on it from creation.
 */
export function actionContext<Params extends ParamNames>(
  definition: Addressed<Params>,
  payload: unknown,
  args: string[] = []
): RequestContext<'action', Params, any> {
  return new RequestContext<'action', Params, any>({
    kind: 'action',
    resource: definition.resource,
    name: definition.name,
    args,
    data: payload,
  })
}

/**
 * Builds the context the kernel creates for one lookup request ([[0109]]),
 * with the args for the lookup's params when it declares any ([[0154]]).
 */
export function lookupContext(
  definition: { resource: string; name: string },
  searchQuery: string = '',
  args: string[] = []
): RequestContext<'lookup'> {
  return new RequestContext<'lookup'>({
    kind: 'lookup',
    resource: definition.resource,
    name: definition.name,
    args,
    searchQuery,
  })
}

/**
 * Narrows a node taken from a content slot to one kind, throwing when it is
 * another. A slot holds a union now that a view carries more than tables, so a
 * spec asserting on a table's data has to say which node it means.
 *
 * It covers the boundary as well as the blocks, because a slot admits one
 * ([[0061]]) — `nodeOfKind(content[0], 'zone')` is how a spec reaches into one.
 */
export function nodeOfKind<Kind extends (Block | ZoneNode)['kind']>(
  node: Block | ZoneNode | undefined,
  kind: Kind
): Extract<Block | ZoneNode, { kind: Kind }> {
  if (node?.kind !== kind) {
    throw new Error(`Expected a "${kind}" node, got "${node?.kind ?? 'nothing'}"`)
  }

  return node as Extract<Block | ZoneNode, { kind: Kind }>
}

/**
 * Narrows a field node to one kind, throwing when it is another — the
 * `nodeOfKind` reasoning applied to the field union.
 */
export function nodeOfField<Kind extends Field['kind']>(
  node: Field | undefined,
  kind: Kind
): Extract<Field, { kind: Kind }> {
  if (node?.kind !== kind) {
    throw new Error(`Expected a "${kind}" field, got "${node?.kind ?? 'nothing'}"`)
  }

  return node as Extract<Field, { kind: Kind }>
}

/**
 * A sample enum vocabulary, reused across field, remapper and table specs.
 */
export const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'user', label: 'User' },
]

/**
 * A sample resource for `ref`/`has` fields to point at, with the view a
 * link may target. It declares `id` because links address by it, and the
 * related resource is the source of truth for a ref ([[0130]]).
 */
export const ORGS = defineResource('orgs', [fields.text('id'), fields.text('name')])

/** The view one org is shown by, declared with the param a link fills. */
export const ORG_DETAIL = ORGS.view('detail', ['id']).use(() => [])

/** A sample relation declaration: direction and display, nothing else. */
export const ORG_REF = { to: () => ORGS, display: 'name' as const }

/**
 * A link target into the org detail view, as a display variant is
 * authored: args read per related record ([[0130]]).
 */
export const ORG_LINK = linkTo(
  () => ORG_DETAIL,
  (org: { id: string }) => [org.id]
)

/** The same link as it travels on a node: the stable identifiers alone ([[0129]]). */
export const ORG_LINK_NODE = {
  kind: 'link' as const,
  resource: 'orgs',
  view: 'detail',
}

/**
 * The smallest chart, for a spec where the chart itself is not the point: a
 * spark area chart with one point.
 */
export function onePointChart() {
  return charts
    .sparkArea([{ day: 1, count: 1 }])
    .setFields({ x: fields.number('day'), series: fields.number('count') })
}

/** The node that `onePointChart()` emits. */
export const ONE_POINT_CHART_NODE = {
  kind: 'spark-area' as const,
  fields: {
    x: { kind: 'number' as const, name: 'day', label: '' },
    series: [{ kind: 'number' as const, name: 'count', label: '' }],
  },
  data: [{ day: 1, count: 1 }],
}

/**
 * The context a spec emits nodes under when the request itself is not the
 * point: relation and group fields take the context to emit their nested
 * fields, and any address-free spec can share this one.
 */
export const EMIT_CONTEXT = viewContext({ resource: 'specs', name: 'main', params: [] })

/**
 * Calls `VALUE_FOR` on a builder with a capturing `report`, returning both
 * the value and the defect reason (if any) so a spec can assert on each.
 */
export function valueFor<Row>(
  builder: {
    [VALUE_FOR]?(record: never, node: never, report: ReportDefect, options?: never): unknown
  },
  row: Row,
  node: unknown
) {
  let reason: string | undefined
  const report: ReportDefect = (message) => {
    reason = message
    return undefined
  }

  const result = builder[VALUE_FOR]?.(row as never, node as never, report)
  return { result, reason }
}

/**
 * Collects the defects a table reports, so a spec can assert on them after the
 * node is emitted rather than watching the console.
 */
export function captureDefects() {
  const defects: Defect[] = []
  const reporter = (defect: Defect) => {
    defects.push(defect)
  }
  return { defects, reporter }
}

/**
 * Calls a single remapper entry with a capturing `report`, returning both the
 * remapped value and the defect reason (if any) so a spec can assert on each.
 */
export function remap<F extends Field>(
  method: (
    value: unknown,
    field: F,
    record: Record<string, unknown>,
    parent: FieldRemappers,
    report: ReportDefect
  ) => unknown,
  value: unknown,
  field: F,
  record: Record<string, unknown> = { [field.name]: value },
  parent: FieldRemappers = new FieldRemappers()
) {
  let reason: string | undefined
  const result = method(value, field, record, parent, (message) => {
    reason = message
    return undefined
  })
  return { result, reason }
}

/** Gives focused remapper tests access through the public role. */
export function createDisplayRemapperMap(): FieldRemapperMap<'display'> {
  const registry = new FieldRemappers()

  return new Proxy({} as FieldRemapperMap<'display'>, {
    get(_target, _kind) {
      return (
        value: unknown,
        field: Field,
        record: Record<string, unknown>,
        _parent: FieldRemappers,
        report: ReportDefect
      ) => registry.remapField(field, record, value, 'display', 'display', report)
    },
  })
}

/**
 * A minimal standard schema for specs. The input type is declared by the
 * caller and, unless a `validate` is given, trusted at runtime — which is all
 * a spec about the authoring layer needs, since the binding it exercises is
 * compile-time only ([[0083]]). Pass a `validate` to exercise the runtime
 * path: issues, transforms, or both.
 */
export function stubSchema<Input extends Record<string, unknown>>(
  validate?: (value: unknown) => StandardSchemaV1.Result<Input>
): StandardSchemaV1<Input, Input> {
  return {
    '~standard': {
      version: 1,
      vendor: 'backlit.specs',
      validate: validate ?? ((value) => ({ value: value as Input })),
    },
  }
}

/**
 * Runs `fn` with `console.warn` replaced, returning every message it received.
 */
export function captureConsoleWarn(fn: () => void) {
  const original = console.warn
  const messages: string[] = []
  console.warn = (...args: unknown[]) => {
    messages.push(args.join(' '))
  }
  try {
    fn()
  } finally {
    console.warn = original
  }
  return messages
}
