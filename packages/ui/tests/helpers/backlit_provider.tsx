import type React from 'react'
import type { Defect } from '@usebacklit/ui-core'

import {
  BacklitProvider,
  type ComponentRegistry,
  type IconRegistry,
  type RouterAdapterContract,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'

type BacklitTestProviderOptions = {
  endpoint?: string
  fetch?: typeof globalThis.fetch
  slowAfterMilliseconds?: number
  basePath?: string
  components?: ComponentRegistry
  icons?: IconRegistry
} & (
  | { initialPath?: string; router?: never }
  | { router: RouterAdapterContract; initialPath?: never }
)

/**
 * Wrap test components in a `BacklitProvider` backed by a memory router (or a
 * supplied router) under `/backlit`, collecting any reported defects.
 */
export function createBacklitTestProvider(options: BacklitTestProviderOptions = {}) {
  const defects: Defect[] = []
  const router = options.router ?? createMemoryRouter(options.initialPath ?? '/')
  const {
    endpoint = '/backlit',
    fetch,
    slowAfterMilliseconds,
    basePath,
    components,
    icons,
  } = options

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <BacklitProvider
        router={router}
        endpoint={endpoint}
        {...(fetch === undefined ? {} : { fetch })}
        {...(slowAfterMilliseconds === undefined ? {} : { slowAfterMilliseconds })}
        {...(basePath === undefined ? {} : { basePath })}
        {...(components === undefined ? {} : { components })}
        {...(icons === undefined ? {} : { icons })}
        onDefect={(defect) => {
          defects.push(defect)
        }}
      >
        {children}
      </BacklitProvider>
    )
  }

  return { Provider, defects }
}
