/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { PanelNode, SectionNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import { stringifySearchParams } from '../src/search_params.ts'
import type { BacklitClientContract, NavigateFunction } from '../src/types.ts'
import { testLink, testSearchParams } from './harness.tsx'

/** Neither block reads the client; the provider needs one all the same. */
const client = {} as BacklitClientContract

/** A tick standing in for an application's icon set. */
const icons = { pencil: () => <svg data-testid="pencil-icon" /> }

function renderNode(
  node: PanelNode | SectionNode,
  navigate: NavigateFunction,
  overrides: Partial<BacklitClientContract> = {}
): ReturnType<typeof render> {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BacklitProvider
        client={{ ...client, ...overrides }}
        icons={icons}
        link={testLink}
        navigate={navigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('BlockActions', () => {
  test('draws a disabled action without building its form or dialog', () => {
    const runAction = vi.fn()

    renderNode(
      {
        kind: 'panel',
        actions: [
          {
            kind: 'action',
            text: 'Archive',
            disabled: true,
          },
        ],
        slots: { content: [] },
      },
      vi.fn(),
      { runAction }
    )

    expect(screen.getByRole('button', { name: 'Archive' })).toBeDisabled()
    expect(document.querySelector('form')).toBeNull()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(runAction).not.toHaveBeenCalled()
  })

  test('fills a destructive primary action and outlines a plain one ([[0183]])', () => {
    renderNode(
      {
        kind: 'panel',
        actions: [
          {
            kind: 'action',
            text: 'Delete',
            intent: 'destructive',
            primary: true,
            form: {
              kind: 'form',
              target: { resource: 'products', action: 'delete', args: ['7'] },
              slots: { content: [] },
            },
          },
          {
            kind: 'action',
            text: 'Archive',
            form: {
              kind: 'form',
              target: { resource: 'products', action: 'archive', args: ['7'] },
              slots: { content: [] },
            },
          },
        ],
        slots: { content: [] },
      },
      vi.fn()
    )

    // The intent picks the colour and `primary` picks the weight, so a
    // destructive main action fills and an untoned one stays outlined.
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass('bg-destructive')
    expect(screen.getByRole('button', { name: 'Archive' })).toHaveClass('bg-popover')
  })

  test('fills a primary visit, which has no intent to carry ([[0183]])', () => {
    renderNode(
      {
        kind: 'panel',
        actions: [
          {
            kind: 'visit',
            resource: 'products',
            view: 'create',
            text: 'New product',
            primary: true,
          },
          { kind: 'visit', resource: 'products', view: 'list', text: 'All products' },
        ],
        slots: { content: [] },
      },
      vi.fn()
    )

    // A create control navigates, so it is a visit and not an action. It still
    // has to be the main control of its section.
    expect(screen.getByRole('link', { name: 'New product' })).toHaveClass('bg-primary')
    expect(screen.getByRole('link', { name: 'All products' })).toHaveClass('bg-popover')
  })

  test('draws a panel action as a link to its complete target', () => {
    const navigate = vi.fn()

    renderNode(
      {
        kind: 'panel',
        title: 'Details',
        actions: [
          {
            kind: 'visit',
            resource: 'products',
            view: 'edit',
            args: ['7'],
            text: 'Edit product',
            icon: 'pencil',
          },
        ],
        slots: { content: [] },
      },
      navigate
    )

    expect(screen.getByTestId('pencil-icon')).toBeInTheDocument()

    // A visit has an address, so it draws as a link and the address is the
    // contract ([[0179]]). The host builds the URL; here that is the harness.
    expect(screen.getByRole('link', { name: /Edit product/ })).toHaveAttribute(
      'href',
      '/products/edit/7'
    )
    expect(navigate).not.toHaveBeenCalled()
  })

  test('draws a section action beside the heading', () => {
    const navigate = vi.fn()

    renderNode(
      {
        kind: 'section',
        title: 'Catalog',
        actions: [{ kind: 'visit', resource: 'products', view: 'create', text: 'New product' }],
        slots: { content: [] },
      },
      navigate
    )

    expect(screen.getByRole('link', { name: 'New product' })).toHaveAttribute(
      'href',
      '/products/create'
    )
    expect(navigate).not.toHaveBeenCalled()
  })

  test('hands the search state of a visit to the host', () => {
    const navigate = vi.fn()
    renderNode(
      {
        kind: 'section',
        title: 'Catalog',
        actions: [
          {
            kind: 'visit',
            resource: 'products',
            view: 'list',
            text: 'Archived',
            search: { f: { status: 'archived' } },
          },
        ],
        slots: { content: [] },
      },
      navigate
    )

    // The query is built with the same function the host uses, so the test
    // says the search state reaches the link, not how it is encoded.
    const query = stringifySearchParams({ f: { status: 'archived' } })
    expect(screen.getByRole('link', { name: 'Archived' })).toHaveAttribute(
      'href',
      `/products/list?${query}`
    )
    expect(navigate).not.toHaveBeenCalled()
  })

  test('submits a direct fieldless action without a form element', async () => {
    const runAction = vi.fn().mockResolvedValue({ kind: 'success', status: 200 })

    renderNode(
      {
        kind: 'panel',
        actions: [
          {
            kind: 'action',
            text: 'Archive',
            form: {
              kind: 'form',
              target: { resource: 'orders', action: 'archive', args: ['7'] },
              slots: { content: [] },
            },
          },
        ],
        slots: { content: [] },
      },
      vi.fn(),
      { runAction }
    )

    expect(document.querySelector('form')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }))

    await waitFor(() => expect(runAction).toHaveBeenCalledWith('orders', 'archive', {}, ['7']))
    expect(document.querySelector('form')).toBeNull()
  })

  test('submits a fieldless confirmation without a form element', async () => {
    const runAction = vi.fn().mockResolvedValue({ kind: 'success', status: 200 })

    renderNode(
      {
        kind: 'panel',
        actions: [
          {
            kind: 'action',
            text: 'Archive',
            dialog: { title: 'Archive this order?' },
            form: {
              kind: 'form',
              target: { resource: 'orders', action: 'archive', args: ['7'] },
              submit: { label: 'Archive order' },
              slots: { content: [] },
            },
          },
        ],
        slots: { content: [] },
      },
      vi.fn(),
      { runAction }
    )

    expect(document.querySelector('form')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }))

    expect(screen.getByRole('dialog', { name: 'Archive this order?' })).toBeInTheDocument()
    expect(document.querySelector('form')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Archive order' }))
    await waitFor(() =>
      expect(runAction).toHaveBeenCalledWith('orders', 'archive', {}, ['7'], { mode: 'modal' })
    )
  })

  test('keeps a fieldless action inside a regular form from submitting that form', async () => {
    const runAction = vi.fn().mockResolvedValue({ kind: 'success', status: 200 })

    renderNode(
      {
        kind: 'panel',
        slots: {
          content: [
            {
              kind: 'form',
              target: { resource: 'orders', action: 'save', args: ['7'] },
              slots: {
                content: [
                  {
                    kind: 'panel',
                    actions: [
                      {
                        kind: 'action',
                        text: 'Archive',
                        form: {
                          kind: 'form',
                          target: { resource: 'orders', action: 'archive', args: ['7'] },
                          slots: { content: [] },
                        },
                      },
                    ],
                    slots: { content: [] },
                  },
                ],
              },
            },
          ],
        },
      },
      vi.fn(),
      { runAction }
    )

    expect(document.querySelectorAll('form')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }))

    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1))
    expect(runAction).toHaveBeenCalledWith('orders', 'archive', {}, ['7'])
    expect(runAction).not.toHaveBeenCalledWith('orders', 'save', expect.anything(), ['7'])
  })

  test('portals an action form outside the regular form that contains its trigger', () => {
    renderNode(
      {
        kind: 'panel',
        slots: {
          content: [
            {
              kind: 'form',
              target: { resource: 'orders', action: 'save', args: ['7'] },
              slots: {
                content: [
                  {
                    kind: 'panel',
                    actions: [
                      {
                        kind: 'action',
                        text: 'Refund',
                        dialog: { title: 'Refund this order?' },
                        form: {
                          kind: 'form',
                          target: { resource: 'orders', action: 'refund', args: ['7'] },
                          slots: {
                            content: [
                              {
                                kind: 'form-fields',
                                fields: [{ kind: 'text', name: 'reason', label: 'Reason' }],
                              },
                            ],
                          },
                        },
                      },
                    ],
                    slots: { content: [] },
                  },
                ],
              },
            },
          ],
        },
      },
      vi.fn()
    )

    const regularForm = document.querySelector('form')
    expect(regularForm).not.toBeNull()
    expect(document.querySelectorAll('form')).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Refund' }))

    const dialog = screen.getByRole('dialog', { name: 'Refund this order?' })
    const actionForm = dialog.querySelector('form')
    expect(actionForm).not.toBeNull()
    expect(document.querySelectorAll('form')).toHaveLength(2)
    expect(regularForm).not.toContainElement(actionForm)
  })

  test('opens a dialog and submits its fixed fields', async () => {
    const runAction = vi.fn().mockResolvedValue({ kind: 'success', status: 200 })

    renderNode(
      {
        kind: 'section',
        actions: [
          {
            kind: 'action',
            text: 'Refund',
            dialog: {
              title: 'Refund this order?',
              description: 'Enter a reason.',
            },
            form: {
              kind: 'form',
              target: { resource: 'orders', action: 'refund', args: ['7'] },
              initial: { reason: 'Damaged' },
              submit: { label: 'Confirm refund' },
              slots: {
                content: [
                  {
                    kind: 'form-fields',
                    fields: [{ kind: 'text', name: 'reason', label: 'Reason' }],
                  },
                ],
              },
            },
          },
        ],
        slots: { content: [] },
      },
      vi.fn(),
      { runAction }
    )

    expect(document.querySelector('form')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Refund' }))
    expect(screen.getByRole('dialog', { name: 'Refund this order?' })).toBeInTheDocument()
    expect(screen.getByLabelText('Reason')).toHaveValue('Damaged')

    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Wrong item' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirm refund' }))

    await waitFor(() =>
      expect(runAction).toHaveBeenCalledWith('orders', 'refund', { reason: 'Wrong item' }, ['7'], {
        mode: 'modal',
      })
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Refund this order?' })).not.toBeInTheDocument()
    )
  })
})
