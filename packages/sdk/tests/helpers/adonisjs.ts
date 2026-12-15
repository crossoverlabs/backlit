/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { AppFactory } from '@adonisjs/core/factories/app'
import { BodyParserMiddlewareFactory } from '@adonisjs/core/factories/bodyparser'
import { ServerFactory } from '@adonisjs/core/factories/http'
import { LoggerFactory } from '@adonisjs/core/factories/logger'
import { getActiveTest } from '@japa/runner'
import type {
  BacklitResponse,
  ErrorResponse,
  Manifest,
  RedirectResponse,
  SuccessResponse,
} from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import { App, type Resolver } from '../../src/main.ts'
import { adonisjs, type AdonisJsOptions } from '../../src/adonisjs/main.ts'

/**
 * The release version of the packages, which each Backlit response carries.
 */
export const VERSION = packageJson.version

/** A `success` response with status `200`. */
export function success(): SuccessResponse {
  return { backlit: VERSION, type: 'success', status: 200 }
}

/** A `redirect` response to a view. */
export function redirect(resource: string, view: string): RedirectResponse {
  return { backlit: VERSION, type: 'redirect', status: 200, to: { resource, view } }
}

/** An `error` response. */
export function error(status: number, message: string): ErrorResponse {
  return { backlit: VERSION, type: 'error', status, message }
}

/**
 * The route of a view, a zone and an action, with the path segment of its
 * kind and the options of its request
 */
export const CALL_ROUTES = [
  { kind: 'view' as const, segment: 'views', init: {} },
  { kind: 'zone' as const, segment: 'zones', init: {} },
  { kind: 'action' as const, segment: 'actions', init: { method: 'POST' } },
]

/**
 * A stream that yields each response in its order, as a view or an action
 * that streams does.
 */
export async function* streamOf(...responses: BacklitResponse[]): AsyncIterable<BacklitResponse> {
  for (const response of responses) {
    yield response
  }
}

/**
 * An AdonisJS app on a free port of Node.js, with the body parser middleware
 * of AdonisJS and a logger that keeps each line in `logs`. Each request gets
 * an id, and the logger of the request writes it as `request_id`. The app mounts
 * the Backlit `App` that the test gives, or an `App` with the resolver and the
 * manifest that the test gives, with the adapter options of the test. The
 * server closes when the test ends.
 */
export async function startAdonisJsApp(
  options: ({ resolver: Resolver; manifest?: Manifest } | { app: App }) & {
    adapter?: AdonisJsOptions
  }
) {
  const test = getActiveTest()
  if (test === undefined) {
    throw new TypeError('startAdonisJsApp runs only inside a test')
  }

  const logs: string[] = []
  const logger = new LoggerFactory()
    .merge({ enabled: true, level: 'info' })
    .pushLogsTo(logs)
    .create()
  const app = new AppFactory().create(new URL('./', import.meta.url))
  await app.init()
  const server = new ServerFactory()
    .merge({ app, logger, config: { generateRequestId: true } })
    .create()
  const bodyparser = new BodyParserMiddlewareFactory().create()
  server.use([
    async () => ({
      default: class {
        handle(...args: Parameters<typeof bodyparser.handle>) {
          return bodyparser.handle(...args)
        }
      },
    }),
  ])

  const backlitApp =
    'app' in options
      ? options.app
      : new App(
          options.resolver,
          options.manifest === undefined ? {} : { manifest: options.manifest }
        )
  backlitApp.mount(adonisjs(server.getRouter(), options.adapter))
  await server.boot()

  const http = createServer((req, res) => server.handle(req, res))
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve))
  test.cleanup(
    () =>
      new Promise<void>((resolve, reject) => {
        http.close((closeError) => (closeError === undefined ? resolve() : reject(closeError)))
      })
  )

  const { port } = http.address() as AddressInfo
  return { url: `http://127.0.0.1:${port}`, logs }
}

/**
 * The value of a cookie in the `Set-Cookie` headers of a response, with its
 * attributes, or `undefined`.
 */
export function setCookie(response: Response, name: string): string | undefined {
  return response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${name}=`))
}
