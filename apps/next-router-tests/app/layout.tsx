import type React from 'react'

import { Providers } from '../src/providers.tsx'

/** Each page reads the location of the request, so no page is prerendered. */
export const dynamic = 'force-dynamic'

export const metadata = { title: 'An app on Next.js' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
