/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Spinner } from '@backlit/shadcn-design-system'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract, IconRegistry } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** Stands in for an icon of another family, so a swap can be seen. */
function otherFamilyIcon({ className }: { className?: string | undefined }) {
  return <svg data-testid="other-family" className={className} />
}

function renderWithIcons(icons?: IconRegistry) {
  const client = {
    getManifest: vi.fn(),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  } as BacklitClientContract
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
        {...(icons && { icons })}
      >
        <Spinner />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('the icon registry', () => {
  test('draws the default icon of a name when the app registers none', () => {
    const { container } = renderWithIcons()

    expect(container.querySelector('[data-slot="spinner"]')).toBeInTheDocument()
    expect(screen.queryByTestId('other-family')).not.toBeInTheDocument()
  })

  test('draws what the app registered, in a component of the design system', () => {
    // The spinner is drawn by the design system and names `spinner` itself.
    // Nothing of the renderer stands between the two, so this is the whole
    // path: an app registers a name, and the design system draws it.
    renderWithIcons({ spinner: otherFamilyIcon })

    expect(screen.getByTestId('other-family')).toBeInTheDocument()
  })

  test('keeps the class the component asked for', () => {
    renderWithIcons({ spinner: otherFamilyIcon })

    // The class carries the animation and the size a parent gives it, so a
    // replaced icon must still receive it.
    expect(screen.getByTestId('other-family')).toHaveClass('animate-spin')
  })
})
