import type React from 'react'

import { createMemoryRouter, RouterProvider } from '../../src/main.ts'

/**
 * Wrap test components in a memory router that starts at `initialPath`.
 */
export function createMemoryRouterProvider(initialPath: string): {
  Provider: (props: { children: React.ReactNode }) => React.ReactElement
} {
  const router = createMemoryRouter(initialPath)

  function Provider({ children }: { children: React.ReactNode }) {
    return <RouterProvider router={router}>{children}</RouterProvider>
  }

  return { Provider }
}
