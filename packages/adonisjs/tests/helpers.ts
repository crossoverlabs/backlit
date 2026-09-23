/*
 * @backlit/adonisjs
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import { AppFactory } from '@adonisjs/core/factories/app'
import { ServerFactory } from '@adonisjs/core/factories/http'
import BodyParserMiddleware from '@adonisjs/core/bodyparser_middleware'
import { defineConfig } from '@adonisjs/core/bodyparser'
import { blocks, charts, defineApp, defineResource, fields, widget } from '@backlit/sdk'

import { backlitRoutes } from '../src/routes.ts'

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

  customers.view('overview').use(() => [
    blocks.zone('stats', () =>
      widget()
        .setTitle('Revenue')
        .setChart(
          charts
            .sparkArea([{ day: 1, revenue: 1 }])
            .setFields({ x: fields.number('day'), series: fields.number('revenue') })
        )
    ),
  ])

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
    areas: {
      main: {
        label: 'Main',
        resources: { customers: async () => ({ default: customers }) },
        navigation: [],
      },
    },
  })
}

/**
 * One booted AdonisJS server with the routes mounted, listening on a port the
 * operating system picks.
 *
 * The specs make real requests, because the parts under test are the parts a
 * hand-made context skips: the router decides which pattern a URL matches,
 * and the body parser reads the body before a handler runs. The body parser
 * is registered the way an application registers it, as server middleware
 * around every route.
 */
export async function makeServer(prefix?: string) {
  const app = new AppFactory().create(new URL('./', import.meta.url), () => {})
  await app.init()
  await app.boot()

  const server = new ServerFactory().merge({ app }).create()
  const bodyparser = new BodyParserMiddleware(defineConfig({}))
  server.use([
    async () => ({
      default: class {
        handle(...args: Parameters<BodyParserMiddleware['handle']>) {
          return bodyparser.handle(...args)
        }
      },
    }),
  ])

  const router = server.getRouter()
  const backlit = makeApp()
  if (prefix) {
    router.group(() => backlitRoutes(router, backlit)).prefix(prefix)
  } else {
    backlitRoutes(router, backlit)
  }
  await server.boot()

  const node = createServer((req, res) => server.handle(req, res))
  await new Promise<void>((resolve) => node.listen(0, resolve))
  const { port } = node.address() as AddressInfo

  return {
    /** One request against the mounted routes, addressed by path. */
    request(path: string, init?: RequestInit) {
      return fetch(`http://localhost:${port}${path}`, init)
    },
    /** One JSON POST, the way a client submits an action. */
    post(path: string, body: string) {
      return fetch(`http://localhost:${port}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
    },
    close() {
      return new Promise<void>((resolve) => node.close(() => resolve()))
    },
  }
}
