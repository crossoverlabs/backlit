/*
 * @backlit/hono
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import { defineApp, defineResource, fields, table, widgets, zone } from '@backlit/sdk'

/**
 * A minimal standard schema for specs. The input type is declared by the
 * caller and, unless a `validate` is given, trusted at runtime. Pass a
 * `validate` to exercise the runtime path: issues, transforms, or both.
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
 * One app with every producer kind registered, the fixture every conformance
 * spec mounts. The detail view echoes its param as the title, so a spec can
 * read back what the address tail delivered.
 */
export function makeApp() {
  const customers = defineResource('customers', [fields.text('id'), fields.text('name')])

  customers.view('list', (_, view) => {
    view.setTitle('Customers')
    return table()
      .setFields([fields.text('id')])
      .withData([{ id: '1' }])
      .onDefect(() => {})
  })

  const detail = customers.view('detail', { params: ['id'] }, (ctx, view) => {
    view.setTitle(ctx.paramValues.id)
    return table()
      .setFields([fields.text('id')])
      .withData([])
  })

  customers.view('overview', () => [zone('stats', () => widgets.stat('Revenue', '$1.2M'))])

  customers.action('create', stubSchema<{ name: string }>(), (ctx) =>
    ctx.notify(`Created ${ctx.data.name}.`)
  )

  customers.action('rename', { params: ['id'] }, stubSchema<{ name: string }>(), (ctx) =>
    ctx.redirectTo(detail, [ctx.paramValues.id])
  )

  customers.action(
    'reject',
    stubSchema<{ name: string }>(() => ({ issues: [{ message: 'name is required' }] })),
    () => {}
  )

  customers.lookup('picker', (_, lookup) =>
    lookup.setFields(customers.pick('id', 'name')).withData([{ id: '1', name: 'Ada' }])
  )

  return defineApp({
    areas: {
      main: {
        resources: { customers: async () => ({ default: customers }) },
        navigation: [],
      },
    },
  })
}
