import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { BacklitProvider } from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.tsx'
import { RouterProbe } from './router_probe.tsx'

/** Renders `RouterProbe` in a `BacklitProvider` with a memory router at `path`. */
export async function renderProbeInMemoryAt(path: string): Promise<void> {
  await render(
    <BacklitProvider router={createMemoryRouter(path)}>
      <RouterProbe />
    </BacklitProvider>
  )
}

/** The location that `RouterProbe` shows, such as `/invoices`. */
export function locationIs(path: string) {
  return page.getByText(path, { exact: true })
}

/** The dialog of the leave warning of `RouterProbe`. */
export function leaveWarning() {
  return page.getByRole('alertdialog', { name: 'Leave this page?' })
}
