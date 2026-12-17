import type { Plugin } from 'vite'

import { BACKLIT_MEDIA_TYPE, MANIFEST } from './manifest.ts'

/**
 * A Backlit server in the server of the tests. It answers `GET
 * /backlit/manifest` with the manifest of the fake app, so a test that uses
 * the `fetch` of the platform sends a real request.
 */
export function backlitServer(): Plugin {
  return {
    name: 'backlit-test-server',
    configureServer(server) {
      server.middlewares.use('/backlit/manifest', (request, response) => {
        if (request.method !== 'GET') {
          response.statusCode = 405
          response.end()
          return
        }
        response.setHeader('content-type', BACKLIT_MEDIA_TYPE)
        response.end(JSON.stringify(MANIFEST))
      })
    },
  }
}
