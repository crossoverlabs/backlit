import type React from 'react'

import {
  createMemoryRouter,
  DataProvider,
  RouterProvider,
  type RouterAdapterContract,
} from '../../src/main.ts'

type DataTestProviderOptions = {
  fetch?: typeof globalThis.fetch
  basePath?: string
} & (
  | { initialPath: string; router?: never }
  | { router: RouterAdapterContract; initialPath?: never }
)

/**
 * Wrap test components in the data and router providers under `/backlit`.
 */
export function createDataTestProvider(options: DataTestProviderOptions) {
  const router = options.router ?? createMemoryRouter(options.initialPath)
  const { fetch = globalThis.fetch, basePath } = options

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <RouterProvider router={router} {...(basePath === undefined ? {} : { basePath })}>
        <DataProvider endpoint="/backlit" fetch={fetch}>
          {children}
        </DataProvider>
      </RouterProvider>
    )
  }

  return { Provider }
}
