'use client'

import type React from 'react'
import { BacklitProvider } from '@usebacklit/ui'
import { nextRouter } from '@usebacklit/ui/next'

import { RouterProbe } from './router_probe.tsx'

/** Gives the Next.js adapter to `BacklitProvider`, and shows `RouterProbe` above each page. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <BacklitProvider router={nextRouter}>
      <RouterProbe />
      <main>{children}</main>
    </BacklitProvider>
  )
}
