/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FormNode, SuccessResponse, ViewNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitProvider } from '../src/provider.tsx'
import { BacklitViewPage } from '../src/pages/view_page.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A view of one form whose only field starts with the given name. */
function formView(resource: string, name: string): SuccessResponse & { node: ViewNode } {
  const form: FormNode = {
    kind: 'form',
    target: { resource, action: 'save' },
    initial: { name },
    slots: {
      content: [
        { kind: 'form-fields', fields: [{ kind: 'text', name: 'name', label: 'Full name' }] },
      ],
    },
  }
  return {
    kind: 'success',
    status: 200,
    node: { kind: 'view', resource, name: 'edit', slots: { content: [form] } },
  }
}

describe('BacklitViewPage', () => {
  test('draws a new tree for a new address, so a form starts from its own values', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn((resource: string) => Promise.resolve(formView(resource, resource))),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const page = (resource: string) => (
      <QueryClientProvider client={queryClient}>
        <BacklitProvider
          client={client}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
        >
          <BacklitViewPage resource={resource} view="edit" />
        </BacklitProvider>
      </QueryClientProvider>
    )

    const { rerender } = render(page('sender'))
    await waitFor(() => expect(screen.getByLabelText('Full name')).toHaveValue('sender'))

    rerender(page('team'))
    await waitFor(() => expect(screen.getByLabelText('Full name')).toHaveValue('team'))

    // The first view is in the cache now, so it arrives with no spinner
    // between the two trees.
    rerender(page('sender'))
    await waitFor(() => expect(screen.getByLabelText('Full name')).toHaveValue('sender'))
  })
})
