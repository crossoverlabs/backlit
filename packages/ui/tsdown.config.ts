/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * React is external: the host application owns the React instance, and a second
 * copy bundled in here would break hooks.
 *
 * The protocol is external for the same reason one level up in the types. Bundled,
 * its declarations are copied into this package's own, and a copy cannot be
 * merged into, so an extension adding a field kind would widen the real registry
 * while the renderer went on reading a frozen snapshot of it, and registering a
 * component for that kind would not compile.
 *
 * Each router adapter is its own entry, so that `@usebacklit/ui` imports no
 * router library. TanStack Router and Next.js are optional peer dependencies:
 * only an app that imports their subpath installs them.
 */
export default defineConfig({
  entry: {
    main: 'src/main.ts',
    tanstack_router: 'src/routers/tanstack_router.tsx',
    next_router: 'src/routers/next_router.tsx',
    memory_router: 'src/routers/memory_router.tsx',
  },
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      '@usebacklit/protocol',
      '@usebacklit/design-system',
      '@usebacklit/ui-core',
      '@tanstack/react-router',
      'next',
      /^next\//,
    ],
  },
})
