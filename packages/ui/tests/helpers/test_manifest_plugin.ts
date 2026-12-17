import type { Plugin } from 'vite'

import { BACKLIT_MEDIA_TYPE, MANIFEST } from './manifest.ts'

/**
 * Serve the test manifest at `GET /backlit/manifest` so browser tests can
 * use the browser’s own fetch implementation.
 */
export function createTestManifestPlugin(): Plugin {
  return {
    name: 'backlit-test-manifest',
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
