import type React from 'react'

import { DefectsProvider, type Defect } from '../../src/main.ts'

/**
 * A reporter of the app that keeps each defect in memory, and a provider that
 * hands it to the tree.
 */
export function collectDefects(): {
  defects: Defect[]
  Provider: (props: { children: React.ReactNode }) => React.ReactElement
} {
  const defects: Defect[] = []

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <DefectsProvider
        reporter={(defect) => {
          defects.push(defect)
        }}
      >
        {children}
      </DefectsProvider>
    )
  }

  return { defects, Provider }
}
