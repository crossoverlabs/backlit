import type React from 'react'

import {
  createMemoryRouter,
  DataProvider,
  RouterProvider,
  type RouterAdapterContract,
} from '../../src/main.ts'

type DataTestProviderOptions = {
  fetch: typeof globalThis.fetch
  slowAfterMilliseconds?: number
  basePath?: string
} & (
  | { initialPath: string; router?: never }
  | { router: RouterAdapterContract; initialPath?: never }
)

/**
 * Wrap test components in the data and router providers. Requests go to
 * `fetch` under `/backlit`.
 */
export function createDataTestProvider(options: DataTestProviderOptions) {
  const router = options.router ?? createMemoryRouter(options.initialPath)
  const { fetch, slowAfterMilliseconds, basePath } = options

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <RouterProvider router={router}>
        <DataProvider
          endpoint="/backlit"
          fetch={fetch}
          {...(slowAfterMilliseconds === undefined ? {} : { slowAfterMilliseconds })}
          {...(basePath === undefined ? {} : { basePath })}
        >
          {children}
        </DataProvider>
      </RouterProvider>
    )
  }

  return { Provider }
}
