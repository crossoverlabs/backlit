import type React from 'react'

import { DefectsProvider, useDefect, type Defect } from '../../src/main.ts'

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

/**
 * A component that reports its message through `useDefect`, as a component of
 * the app does. It renders nothing.
 */
export function DefectProbe({ message }: { message?: string | undefined }): null {
  useDefect(message)
  return null
}
