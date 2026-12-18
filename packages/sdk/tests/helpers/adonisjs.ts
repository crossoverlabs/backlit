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

import type { App } from '../../src/main.ts'
import { adonisjs, type AdonisJsOptions } from '../../src/adonisjs/main.ts'

/**
 * Start AdonisJS on an available port with its body parser enabled.
 * Mount the supplied Backlit app, capture request logs and close the
 * server when the test finishes.
 */
export async function startAdonisJsApp(backlitApp: App, options?: AdonisJsOptions) {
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

  backlitApp.mount(adonisjs(server.getRouter(), options))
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
