import type React from 'react'

import { DefectsProvider, useReportDefect, type Defect } from '../../src/main.ts'

/**
 * Collect defects in memory and provide the reporter to the test tree.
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
 * Report the message through `useReportDefect` without rendering any content.
 */
export function DefectProbe({ message }: { message?: string | undefined }): null {
  useReportDefect(message)
  return null
}
