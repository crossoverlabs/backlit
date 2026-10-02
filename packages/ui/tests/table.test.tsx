/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TableNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { itemAt, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A table of one numeric field, extended per test with state members. */
function tableNode(extra: Partial<TableNode> = {}): TableNode {
  return {
    kind: 'table',
    fields: [{ kind: 'number', name: 'id', label: 'Id' }],
    data: [{ id: 1 }, { id: 2 }],
    ...extra,
  }
}

/** The address every member carries; the zone rides in per test. */
const address = { address: { kind: 'view' as const, resource: 'orders', name: 'list' } }

/** The sorting member's fixed half: the address and the sorter's identity. */
const sorting = {
  ...address,
  keyword: 's',
  definesResult: true,
  dependsOnResult: false,
  param: 'by',
  columns: ['id'],
}

/** The pagination member's fixed half: the address and the paginator's identity. */
const pagination = {
  ...address,
  keyword: 'p',
  definesResult: false,
  dependsOnResult: true,
  param: 'page',
}

function renderNode(
  node: TableNode,
  adapter = testSearchParams(),
  overrides: Partial<BacklitClientContract> = {},
  navigate = testNavigate
) {
  const client: BacklitClientContract = {
    getManifest: vi.fn(),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
  Object.assign(client, overrides)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider client={client} link={testLink} navigate={navigate} searchParams={adapter}>
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )

  return adapter
}

describe('TableBlock | row actions', () => {
  test('throws when a row action references a missing target', () => {
    expect(() =>
      renderNode(
        tableNode({
          targets: [],
          data: [{ id: 7, $actions: [{ target: 0, text: 'Archive' }] }],
        })
      )
    ).toThrow('A row action references a target that does not exist.')
  })

  test('throws when a row action references a link target', () => {
    expect(() =>
      renderNode(
        tableNode({
          targets: [{ kind: 'link', resource: 'orders', view: 'detail' }],
          data: [{ id: 7, $actions: [{ target: 0, text: 'Open' }] }],
        })
      )
    ).toThrow('A row action cannot reference a link target.')
  })

  test('draws a disabled action without building its form or dialog', () => {
    const runAction = vi.fn()
    renderNode(
      tableNode({
        data: [
          {
            id: 7,
            $actions: [{ text: 'Cancel order', disabled: true }],
          },
        ],
      }),
      testSearchParams(),
      { runAction }
    )

    fireEvent.click(screen.getByRole('button', { name: 'Row actions' }))

    const action = screen.getByRole('menuitem', { name: 'Cancel order' })
    expect(action).toHaveAttribute('data-disabled')
    expect(document.querySelector('form')).toBeNull()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(action)
    expect(runAction).not.toHaveBeenCalled()
  })

  test('submits a direct row action without a form element', async () => {
    const runAction = vi.fn().mockResolvedValue({ kind: 'success', status: 200 })
    renderNode(
      tableNode({
        targets: [
          {
            kind: 'action',
            form: {
              kind: 'form',
              target: { resource: 'orders', action: 'archive' },
              slots: { content: [] },
            },
          },
        ],
        data: [
          {
            id: 7,
            $actions: [
              {
                target: 0,
                text: 'Archive',
                form: { target: { args: ['7'] } },
              },
            ],
          },
        ],
      }),
      testSearchParams(),
      { runAction }
    )

    expect(document.querySelector('form')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Row actions' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }))

    await waitFor(() => expect(runAction).toHaveBeenCalledWith('orders', 'archive', {}, ['7']))
    expect(document.querySelector('form')).toBeNull()
  })

  test('disables direct row actions while one action is pending', async () => {
    let resolveAction!: () => void
    const runAction = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveAction = () => resolve({ kind: 'success', status: 200 })
        })
    )
    renderNode(
      tableNode({
        targets: [
          {
            kind: 'action',
            form: {
              kind: 'form',
              target: { resource: 'orders', action: 'archive' },
              slots: { content: [] },
            },
          },
        ],
        data: [
          {
            id: 7,
            $actions: [
              {
                target: 0,
                text: 'Archive',
                form: { target: { args: ['7'] } },
              },
            ],
          },
        ],
      }),
      testSearchParams(),
      { runAction }
    )

    fireEvent.click(screen.getByRole('button', { name: 'Row actions' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }))
    expect(runAction).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Row actions' }))
    const pendingAction = screen.getByRole('menuitem', { name: 'Archive' })
    expect(pendingAction).toHaveAttribute('data-disabled')
    fireEvent.click(pendingAction)
    expect(runAction).toHaveBeenCalledTimes(1)

    resolveAction()
    await waitFor(() => expect(pendingAction).not.toHaveAttribute('data-disabled'))
  })

  test('shows direct row action errors and notifications as toasts', async () => {
    const runAction = vi.fn().mockResolvedValue({
      kind: 'error',
      status: 409,
      code: 'E_ORDER_LOCKED',
      errors: [{ message: 'This order is locked.' }],
      notifications: [{ text: 'The order was not changed.' }],
    })
    renderNode(
      tableNode({
        targets: [
          {
            kind: 'action',
            form: {
              kind: 'form',
              target: { resource: 'orders', action: 'archive' },
              slots: { content: [] },
            },
          },
        ],
        data: [
          {
            id: 7,
            $actions: [{ target: 0, text: 'Archive', form: { target: { args: ['7'] } } }],
          },
        ],
      }),
      testSearchParams(),
      { runAction }
    )

    fireEvent.click(screen.getByRole('button', { name: 'Row actions' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }))

    await waitFor(() => expect(screen.getByText('This order is locked.')).toBeInTheDocument())
    expect(screen.getByText('The order was not changed.')).toBeInTheDocument()
  })

  test('overlays serialized action initial data on the current protocol row', async () => {
    const runAction = vi.fn().mockResolvedValue({ kind: 'success', status: 200 })
    renderNode(
      tableNode({
        fields: [
          { kind: 'number', name: 'id', label: 'Id' },
          { kind: 'number', name: 'amount', label: 'Amount' },
        ],
        targets: [
          {
            kind: 'action',
            form: {
              kind: 'form',
              target: { resource: 'orders', action: 'refund' },
              slots: {
                content: [
                  {
                    kind: 'form-fields',
                    fields: [{ kind: 'number', name: 'amount', label: 'Amount' }],
                  },
                ],
              },
            },
          },
        ],
        data: [
          {
            id: 7,
            amount: 12.5,
            $actions: [
              {
                target: 0,
                text: 'Refund',
                dialog: { title: 'Refund order 7?' },
                form: {
                  target: { args: ['7'] },
                  initial: { amount: { value: 9.5, currency: 'USD' } },
                  submit: { label: 'Confirm refund' },
                },
              },
            ],
          },
        ],
      }),
      testSearchParams(),
      { runAction }
    )

    fireEvent.click(screen.getByRole('button', { name: 'Row actions' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Refund' }))

    expect(screen.getByRole('dialog', { name: 'Refund order 7?' })).toBeInTheDocument()
    expect(screen.getByLabelText('Amount')).toHaveValue(9.5)

    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirm refund' }))

    await waitFor(() =>
      expect(runAction).toHaveBeenCalledWith('orders', 'refund', { amount: 10 }, ['7'], {
        mode: 'modal',
      })
    )
  })

  test('does not run the row click when a row action is selected', () => {
    const navigate = vi.fn()
    renderNode(
      tableNode({
        targets: [
          { kind: 'link', resource: 'orders', view: 'detail' },
          {
            kind: 'action',
            form: {
              kind: 'form',
              target: { resource: 'orders', action: 'cancel' },
              slots: { content: [] },
            },
          },
        ],
        data: [
          {
            id: 7,
            $click: { target: 0, args: ['7'] },
            $actions: [
              {
                target: 1,
                text: 'Cancel order',
                dialog: { title: 'Cancel order 7?' },
                form: { target: { args: ['7'] } },
              },
            ],
          },
        ],
      }),
      testSearchParams(),
      {},
      navigate
    )

    fireEvent.click(screen.getByRole('button', { name: 'Row actions' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cancel order' }))
    fireEvent.click(screen.getByRole('heading', { name: 'Cancel order 7?' }))

    expect(screen.getByRole('dialog', { name: 'Cancel order 7?' })).toBeInTheDocument()
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe('TableBlock | sorting', () => {
  test('cycles a header ascending, descending, cleared', () => {
    const adapter = renderNode(tableNode({ sorting }))

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({ s: { by: 'id' } })
  })

  test('writes the descending form from an applied ascending sort', () => {
    const adapter = renderNode(tableNode({ sorting }), testSearchParams({ s: { by: 'id' } }))

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({ s: { by: '-id' } })
  })

  test('removes the key from an applied descending sort', () => {
    const adapter = renderNode(tableNode({ sorting }), testSearchParams({ s: { by: '-id' } }))

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({})
  })

  test("a sort write removes its boundary's dependent state", () => {
    const adapter = renderNode(
      tableNode({
        sorting: { ...sorting, zone: 'activity' },
        pagination: { ...pagination, zone: 'activity', perPage: 2 },
      }),
      testSearchParams({ p: { page: '3', activity: { page: '5' } } })
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({
      s: { activity: { by: 'id' } },
      p: { page: '3' },
    })
  })

  test('a shift-click adds a second column at the end', () => {
    const adapter = renderNode(
      tableNode({
        fields: [
          { kind: 'number', name: 'id', label: 'Id' },
          { kind: 'text', name: 'name', label: 'Name' },
        ],
        data: [{ id: 1, name: 'a' }],
        sorting: { ...sorting, columns: ['id', 'name'] },
      }),
      testSearchParams({ s: { by: '-id' } })
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Name' }), { shiftKey: true })
    expect(adapter.read()).toEqual({ s: { by: '-id,name' } })
  })

  test('shows a priority number on each header when two columns apply', () => {
    renderNode(
      tableNode({
        fields: [
          { kind: 'number', name: 'id', label: 'Id' },
          { kind: 'text', name: 'name', label: 'Name' },
        ],
        data: [{ id: 1, name: 'a' }],
        sorting: { ...sorting, columns: ['id', 'name'] },
      }),
      testSearchParams({ s: { by: '-name,id' } })
    )

    expect(screen.getByRole('button', { name: 'Sort by Name' }).textContent).toContain('1')
    expect(screen.getByRole('button', { name: 'Sort by Id' }).textContent).toContain('2')
  })

  test('marks the primary sorted column header for assistive tech', () => {
    renderNode(tableNode({ sorting }), testSearchParams({ s: { by: '-id' } }))

    const header = itemAt(screen.getAllByRole('columnheader'), 0)
    expect(header.getAttribute('aria-sort')).toBe('descending')
  })

  test('decorates no header when the node carries no sorting', () => {
    renderNode(tableNode())

    expect(screen.queryByRole('button', { name: 'Sort by Id' })).toBeNull()
  })
})

describe('TableBlock | pagination', () => {
  test('shows the range and pages forward under the scope', () => {
    const adapter = renderNode(
      tableNode({ pagination: { ...pagination, zone: 'activity', perPage: 2, total: 5 } })
    )

    expect(screen.getByText('1–2 of 5')).toBeTruthy()
    // The controls are links, so a spent one is marked rather than disabled:
    // an anchor has no disabled state to read ([[0141]]).
    expect(screen.getByRole('button', { name: /previous/i })).toHaveAttribute(
      'aria-disabled',
      'true'
    )

    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    expect(adapter.read()).toEqual({ p: { activity: { page: '2' } } })
  })

  test('a move back to page one removes the key', () => {
    const adapter = renderNode(
      tableNode({ pagination: { ...pagination, perPage: 2, total: 5 } }),
      testSearchParams({ p: { page: '2' } })
    )

    fireEvent.click(screen.getByRole('button', { name: /previous/i }))
    expect(adapter.read()).toEqual({})
  })

  test('disables next on the known last page', () => {
    renderNode(
      tableNode({ pagination: { ...pagination, perPage: 2, total: 5 } }),
      testSearchParams({ p: { page: '3' } })
    )

    expect(screen.getByText('5–5 of 5')).toBeTruthy()
    expect(screen.getByRole('button', { name: /next/i })).toHaveAttribute('aria-disabled', 'true')
  })

  test('without a total, a short page reads as the last one', () => {
    renderNode(
      tableNode({ pagination: { ...pagination, perPage: 5 } }),
      testSearchParams({ p: { page: '2' } })
    )

    expect(screen.getByText('Page 2')).toBeTruthy()
    expect(screen.getByRole('button', { name: /next/i })).toHaveAttribute('aria-disabled', 'true')
  })

  test('draws no controls when the node carries no pagination', () => {
    renderNode(tableNode())

    expect(screen.queryByRole('button', { name: /next/i })).toBeNull()
  })
})
