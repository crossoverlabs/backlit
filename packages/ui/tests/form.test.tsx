/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionResult, FormFieldsNode, FormNode } from '@backlit/contract'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Mock } from 'vitest'
import { describe, expect, test, vi } from 'vitest'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract, NavigateFunction } from '../src/types.ts'
import { testLink, testNavigate } from './harness.tsx'

/** The block reads nothing from the client until it submits; the provider needs one all the same. */
const client = {} as BacklitClientContract

/**
 * Mounts a node the way an application does: the request cache, then the
 * context. The cache is real rather than stubbed because a form's outcome
 * refreshes through it ([[0092]]), and one built per render keeps each test's
 * invalidations to itself.
 */
function renderNode(
  node: FormNode,
  overrides: Partial<BacklitClientContract> = {},
  navigate: NavigateFunction = testNavigate
): ReturnType<typeof render> {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={{ ...client, ...overrides } as BacklitClientContract}
        link={testLink}
        navigate={navigate}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

function fieldsNode(node: Partial<FormFieldsNode> = {}): FormFieldsNode {
  return {
    kind: 'form-fields',
    fields: [{ kind: 'text', key: 'name', label: 'Full name' }],
    ...node,
  }
}

function formNode(node: Partial<FormNode> = {}): FormNode {
  return {
    kind: 'form',
    resource: 'orders',
    action: 'place',
    slots: { content: [fieldsNode()] },
    ...node,
  }
}

describe('FormBlock', () => {
  test('draws a labelled text input for a text field', () => {
    renderNode(formNode())

    const control = screen.getByLabelText('Full name')
    expect(control.tagName).toBe('INPUT')
    expect(control).toHaveAttribute('name', 'name')
  })

  test('draws a textarea when the field asks for one, and a description under it', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [
                {
                  kind: 'text',
                  key: 'notes',
                  label: 'Notes',
                  description: 'Anything the team should know.',
                  inputHint: 'textarea',
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Notes').tagName).toBe('TEXTAREA')
    expect(screen.getByText('Anything the team should know.')).toBeInTheDocument()
  })

  test('draws an email field as an email input', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [{ kind: 'text', key: 'email', label: 'Email', format: 'email' }],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
  })

  test('draws a select for an enum field, resting on its placeholder', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [
                {
                  kind: 'enum',
                  key: 'channel',
                  label: 'Channel',
                  inputHint: 'select',
                  options: [
                    { value: 'web', label: 'Web' },
                    { value: 'phone', label: 'Phone' },
                  ],
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByText('Select…')).toBeInTheDocument()
  })

  test('seeds the controls from the initial values', () => {
    renderNode(
      formNode({
        initial: { name: 'Harminder Virk', channel: 'web' },
        slots: {
          content: [
            fieldsNode({
              fields: [
                { kind: 'text', key: 'name', label: 'Full name' },
                {
                  kind: 'enum',
                  key: 'channel',
                  label: 'Channel',
                  options: [{ value: 'web', label: 'Web' }],
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Full name')).toHaveValue('Harminder Virk')
    expect(screen.getByText('Web')).toBeInTheDocument()
  })

  test('renders the form inside a panel like any other block', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            {
              kind: 'panel',
              header: { title: 'Customer' },
              slots: { content: [fieldsNode()] },
            },
          ],
        },
      })
    )

    expect(screen.getByText('Customer')).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
  })

  test('words the submit control from the node, falling back to its own', () => {
    renderNode(formNode({ submit: { label: 'Place order' } }))
    expect(screen.getByRole('button', { name: 'Place order' })).toBeInTheDocument()

    renderNode(formNode())
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument()
  })

  test('offers a clear control only when the node carries one, and it restores the seed', () => {
    const bare = renderNode(formNode())
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument()
    bare.unmount()

    renderNode(
      formNode({
        initial: { name: 'Harminder Virk' },
        clear: { label: 'Reset' },
      })
    )

    const control = screen.getByLabelText('Full name')
    fireEvent.change(control, { target: { value: 'Someone else' } })
    expect(control).toHaveValue('Someone else')

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(control).toHaveValue('Harminder Virk')
  })

  test('draws peers named by rows inside one shared line', () => {
    const { container } = renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [
                { kind: 'text', key: 'name', label: 'Full name' },
                { kind: 'text', key: 'email', label: 'Email' },
                { kind: 'text', key: 'notes', label: 'Notes' },
              ],
              rows: [['name', 'email']],
            }),
          ],
        },
      })
    )

    const grid = container.querySelector('[class*="grid-template-columns"]')
    expect(grid).not.toBeNull()
    expect(grid?.querySelectorAll('[data-slot="field"]')).toHaveLength(2)
  })

  test('draws no control for a kind with none registered, keeping the label', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({ fields: [{ kind: 'number', key: 'quantity', label: 'Quantity' }] }),
          ],
        },
      })
    )

    expect(screen.getByText('Quantity')).toBeInTheDocument()
    expect(screen.queryByLabelText('Quantity')).not.toBeInTheDocument()
  })
})

describe('FormBlock | submission', () => {
  /** Renders against a client that answers the submission with `result`. */
  function renderWithResult(
    result: ActionResult,
    node = formNode()
  ): { runAction: Mock; navigate: Mock } {
    const runAction = vi.fn().mockResolvedValue(result)
    const navigate = vi.fn()
    renderNode(node, { runAction }, navigate)

    return { runAction, navigate }
  }

  test('sends the draft to the action the node names, in the two halves the client takes', async () => {
    const { runAction } = renderWithResult({ ok: true })

    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Harminder Virk' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() =>
      // A create form is about no row, so the invocation names none.
      expect(runAction).toHaveBeenCalledWith(
        'orders',
        'place',
        { name: 'Harminder Virk' },
        undefined
      )
    )
  })

  test('names the row it edits in the invocation, never in the draft', async () => {
    const { runAction } = renderWithResult({ ok: true }, formNode({ rowId: '42' }))

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ada' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    // The draft holds what was typed and nothing else; the row travels beside it.
    await waitFor(() =>
      expect(runAction).toHaveBeenCalledWith('orders', 'place', { name: 'Ada' }, '42')
    )
  })

  test('puts an issue next to the field its path names, in place of the description', async () => {
    renderWithResult(
      {
        ok: false,
        code: 'E_ACTION_VALIDATION_FAILED',
        issues: [{ path: 'name', message: 'Too short.' }],
      },
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [
                { kind: 'text', key: 'name', label: 'Full name', description: 'As on the card.' },
              ],
            }),
          ],
        },
      })
    )

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(screen.getByText('Too short.')).toBeInTheDocument())
    expect(screen.queryByText('As on the card.')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true')
  })

  test('puts an issue that names no field at the head of the form, all of them', async () => {
    renderWithResult({
      ok: false,
      code: 'E_PAYMENT_DECLINED',
      issues: [{ message: 'Payment was declined.' }, { message: 'The basket has since changed.' }],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(screen.getByText('Payment was declined.')).toBeInTheDocument())
    expect(screen.getByText('The basket has since changed.')).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('says nothing at the head of a form that was not refused', async () => {
    const { runAction } = renderWithResult({ ok: true })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(runAction).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('shows what the action said, each notice in the order it was given', async () => {
    renderWithResult({
      ok: true,
      notify: [
        { text: 'Customer created.' },
        { title: 'Heads up', text: 'Two lines were trimmed.', tone: 'warning' },
      ],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(screen.getByText('Customer created.')).toBeInTheDocument())
    expect(screen.getByText('Heads up')).toBeInTheDocument()
    expect(screen.getByText('Two lines were trimmed.')).toBeInTheDocument()
  })

  test('goes where a redirect said, carrying the record it named', async () => {
    const { navigate } = renderWithResult({
      ok: true,
      notify: [{ text: 'Customer created.' }],
      outcome: { kind: 'redirect', resource: 'customers', view: 'detail', rowId: '42' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        resource: 'customers',
        view: 'detail',
        rowId: '42',
      })
    )
    // The notice outlives the screen that raised it, which is the whole reason
    // the queue sits above the tree.
    expect(screen.getByText('Customer created.')).toBeInTheDocument()
  })

  test('stays where it is when the outcome is a refresh', async () => {
    const { navigate } = renderWithResult({
      ok: true,
      outcome: { kind: 'refresh', zones: ['basket'] },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled())
    expect(navigate).not.toHaveBeenCalled()
  })
})
