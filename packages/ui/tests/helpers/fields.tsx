import type React from 'react'
import type { BooleanField } from '@backlit/protocol'
import type { Defect } from '@backlit/ui-core'

import { BacklitProvider, type ComponentRegistry } from '../../src/main.ts'

/** A boolean field named `isPaid`, with the options of one test. */
export function booleanField(options: Partial<BooleanField> = {}): BooleanField {
  return { kind: 'boolean', name: 'isPaid', label: 'Paid', ...options }
}

/**
 * A Backlit provider for one test. It keeps each defect it receives in
 * `defects`, and layers `components` over the built-in components.
 */
export function providerWith(components?: ComponentRegistry) {
  const defects: Defect[] = []
  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <BacklitProvider
        {...(components && { components })}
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
