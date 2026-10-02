/*
 * @backlit/hono
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Middleware } from '@backlit/sdk/types'
import { blocks, charts, defineApp, defineResource, fields, widget } from '@backlit/sdk'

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
 * A middleware that signs a user in ([[0205]]), so a private address reaches
 * its resolver.
 */
export const signIn: Middleware = async (ctx, next) => {
  ctx.user = {}
  return next()
}

/**
 * One app with every producer kind registered, the fixture every conformance
 * spec mounts. The detail view echoes its param as the title, so a spec can
 * read back what the address tail delivered.
 */
export function makeApp() {
  const customers = defineResource('customers', [fields.text('id'), fields.text('name')])

  customers.view('list').use((_, view) => {
    view.setTitle('Customers')
    return blocks
      .table([{ id: '1' }])
      .setFields([fields.text('id')])
      .onDefect(() => {})
  })

  const detail = customers.view('detail', ['id']).use((ctx, view) => {
    view.setTitle(ctx.paramValues.id)
    return blocks.table([]).setFields([fields.text('id')])
  })

  const stats = customers.zone('stats').use(() =>
    widget()
      .setTitle('Revenue')
      .setChart(
        charts
          .sparkArea([{ day: 1, revenue: 1 }])
          .setFields({ x: fields.number('day'), series: fields.number('revenue') })
      )
  )

  // A zone with a param echoes its param and its ID, so a spec can read back
  // what the address tail and the ID header delivered ([[0208]]).
  customers
    .zone('orders', ['id'])
    .use((ctx, zone) => blocks.callout(`${ctx.paramValues.id} ${zone.id}`))

  customers.view('overview').use(() => [blocks.embed(stats)])

  customers
    .action('create', stubSchema<{ name: string }>())
    .use((ctx) => ctx.notify(`Created ${ctx.data.name}.`))

  customers
    .action('rename', ['id'], stubSchema<{ name: string }>())
    .use((ctx) => ctx.redirectTo(detail, [ctx.paramValues.id]))

  customers
    .action(
      'reject',
      stubSchema<{ name: string }>(() => ({ issues: [{ message: 'name is required' }] }))
    )
    .use(() => {})

  customers
    .lookup('picker')
    .use((_, lookup) =>
      lookup.setFields(customers.pick('id', 'name')).withData([{ id: '1', name: 'Ada' }])
    )

  // A lookup with a param echoes its value as the id, so a spec can read back
  // what the address tail delivered ([[0154]]).
  customers
    .lookup('byCountry', { params: ['country'] })
    .use((ctx, lookup) =>
      lookup
        .setFields(customers.pick('id', 'name'))
        .withData([{ id: ctx.paramValues.country, name: ctx.searchQuery }])
    )

  return defineApp({
    middleware: [async () => ({ default: signIn })],
    areas: {
      main: {
        label: 'Main',
        resources: { customers: async () => ({ default: customers }) },
        navigation: [],
      },
    },
  })
}
