/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, FormFieldsNode, FormNode, Response } from '@backlit/contract'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Mock } from 'vitest'
import { describe, expect, test, vi } from 'vitest'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract, NavigateFunction } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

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
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

function fieldsNode(node: Partial<FormFieldsNode> = {}): FormFieldsNode {
  return {
    kind: 'form-fields',
    fields: [{ kind: 'text', name: 'name', label: 'Full name' }],
    ...node,
  }
}

function formNode(node: Partial<FormNode> = {}): FormNode {
  return {
    kind: 'form',
    target: { resource: 'orders', action: 'place' },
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
                  name: 'notes',
                  label: 'Notes',
                  description: 'Anything the team should know.',
                  inputVariant: 'textarea',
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
              fields: [{ kind: 'text', name: 'email', label: 'Email', displayVariant: 'email' }],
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
                  name: 'channel',
                  label: 'Channel',
                  inputVariant: 'select',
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
                { kind: 'text', name: 'name', label: 'Full name' },
                {
                  kind: 'enum',
                  name: 'channel',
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
              title: 'Customer',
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

  test('draws declared peers inside one shared line', () => {
    const { container } = renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [
                { kind: 'text', name: 'name', label: 'Full name' },
                { kind: 'text', name: 'email', label: 'Email' },
                { kind: 'text', name: 'notes', label: 'Notes' },
              ],
              peers: [['name', 'email']],
            }),
          ],
        },
      })
    )

    const grid = container.querySelector('[class*="grid-template-columns"]')
    expect(grid).not.toBeNull()
    expect(grid?.querySelectorAll('[data-slot="field"]')).toHaveLength(2)
  })

  test('draws a number input and applies its step', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [{ kind: 'number', name: 'quantity', label: 'Quantity', step: 0.5 }],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Quantity')).toHaveAttribute('type', 'number')
    expect(screen.getByLabelText('Quantity')).toHaveAttribute('step', '0.5')
  })

  test('draws boolean checkbox and toggle variants', () => {
    renderNode(
      formNode({
        initial: { approved: true, featured: false },
        slots: {
          content: [
            fieldsNode({
              fields: [
                { kind: 'boolean', name: 'approved', label: 'Approved' },
                {
                  kind: 'boolean',
                  name: 'featured',
                  label: 'Featured',
                  inputVariant: 'toggle',
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByRole('checkbox', { name: 'Approved' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Featured' })).not.toBeChecked()
  })

  test('draws a native picker for a date picker variant', () => {
    renderNode(
      formNode({
        initial: { startsAt: '2026-08-14T09:30:00.000Z' },
        slots: {
          content: [
            fieldsNode({
              fields: [
                {
                  kind: 'date',
                  name: 'startsAt',
                  label: 'Starts at',
                  displayVariant: 'datetime',
                  inputVariant: 'picker',
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Starts at')).toHaveAttribute('type', 'datetime-local')
    expect(screen.getByLabelText('Starts at')).toHaveValue('2026-08-14T09:30')
  })

  test('draws has relations as read-only values through the display field', () => {
    renderNode(
      formNode({
        initial: { orders: ['A-1042'] },
        slots: {
          content: [
            fieldsNode({
              fields: [
                {
                  kind: 'has',
                  name: 'orders',
                  label: 'Orders',
                  display: { kind: 'text', name: 'number', label: '' },
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByText('A-1042')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  test('draws group members under the group path', () => {
    renderNode(
      formNode({
        initial: { address: { street: '42 Analytical Engine Way', postcode: 'N1' } },
        slots: {
          content: [
            fieldsNode({
              fields: [
                {
                  kind: 'group',
                  name: 'address',
                  label: 'Address',
                  fields: [
                    { kind: 'text', name: 'street', label: 'Street' },
                    { kind: 'text', name: 'postcode', label: 'Postcode' },
                  ],
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Street')).toHaveAttribute('name', 'address.street')
    expect(screen.getByLabelText('Street')).toHaveValue('42 Analytical Engine Way')
    expect(screen.getByLabelText('Postcode')).toHaveAttribute('name', 'address.postcode')
  })
})

describe('FormBlock | submission', () => {
  /** Renders against a client that returns `response` for the submission. */
  function renderWithResponse(
    response: Response,
    node = formNode()
  ): { runAction: Mock; navigate: Mock } {
    const runAction = vi.fn().mockResolvedValue(response)
    const navigate = vi.fn()
    renderNode(node, { runAction }, navigate)

    return { runAction, navigate }
  }

  test('sends the payload to the action the node targets, beside its address', async () => {
    const { runAction } = renderWithResponse({ kind: 'success', status: 200 })

    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Harminder Virk' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() =>
      // A create form carries no args, so the invocation names none.
      expect(runAction).toHaveBeenCalledWith(
        'orders',
        'place',
        { name: 'Harminder Virk' },
        undefined
      )
    )
  })

  test('names the args it is addressed with in the invocation, never in the payload', async () => {
    const { runAction } = renderWithResponse(
      { kind: 'success', status: 200 },
      formNode({ target: { resource: 'orders', action: 'place', args: ['42'] } })
    )

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ada' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    // The payload holds what was typed and nothing else; the address travels
    // beside it.
    await waitFor(() =>
      expect(runAction).toHaveBeenCalledWith('orders', 'place', { name: 'Ada' }, ['42'])
    )
  })

  test('puts an error next to the field its path names, in place of the description', async () => {
    renderWithResponse(
      {
        kind: 'error',
        status: 422,
        code: 'E_ACTION_VALIDATION_FAILED',
        errors: [{ path: 'name', message: 'Too short.' }],
      },
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [
                { kind: 'text', name: 'name', label: 'Full name', description: 'As on the card.' },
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

  test('puts an error that names no field at the head of the form, all of them', async () => {
    renderWithResponse({
      kind: 'error',
      status: 422,
      code: 'E_PAYMENT_DECLINED',
      errors: [{ message: 'Payment was declined.' }, { message: 'The basket has since changed.' }],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(screen.getByText('Payment was declined.')).toBeInTheDocument())
    expect(screen.getByText('The basket has since changed.')).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('says nothing at the head of a form that was not refused', async () => {
    const { runAction } = renderWithResponse({ kind: 'success', status: 200 })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(runAction).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('shows what the action said, each notification in the order it was given', async () => {
    renderWithResponse({
      kind: 'success',
      status: 200,
      notifications: [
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
    const { navigate } = renderWithResponse({
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'customers', view: 'detail', args: ['42'] },
      notifications: [{ text: 'Customer created.' }],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        resource: 'customers',
        view: 'detail',
        args: ['42'],
      })
    )
    // The notification outlives the screen that raised it, which is the whole
    // reason the queue sits above the tree.
    expect(screen.getByText('Customer created.')).toBeInTheDocument()
  })

  test('stays where it is when the response is a refresh', async () => {
    const { navigate } = renderWithResponse({
      kind: 'refresh',
      status: 200,
      zones: ['basket'],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled())
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe('FormBlock | conditions', () => {
  /** `kind` equals the literal: the driver every test below types into. */
  function kindIs(value: string): Condition {
    return { kind: 'condition-predicate', path: 'kind', op: 'eq', right: { value } }
  }

  const kind: FormFieldsNode['fields'][number] = { kind: 'text', name: 'kind', label: 'Kind' }

  function renderForm(content: FormNode['slots']['content'], initial?: Record<string, unknown>) {
    const runAction = vi.fn().mockResolvedValue({ kind: 'success', status: 200 })
    renderNode(formNode({ slots: { content }, ...(initial !== undefined && { initial }) }), {
      runAction,
    })
    return runAction
  }

  function type(label: string, value: string) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }

  async function submitted(runAction: Mock): Promise<unknown> {
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(runAction).toHaveBeenCalled())
    const payload: unknown = runAction.mock.lastCall?.[2]
    runAction.mockClear()
    return payload
  }

  test('shows a field while its reveal condition holds and leaves it out of the payload otherwise', async () => {
    const runAction = renderForm([
      fieldsNode({
        fields: [kind, { kind: 'text', name: 'taxId', label: 'Tax ID', reveal: kindIs('company') }],
      }),
    ])

    expect(screen.queryByLabelText('Tax ID')).not.toBeInTheDocument()
    expect(await submitted(runAction)).toEqual({ kind: '' })

    type('Kind', 'company')
    type('Tax ID', 'GB123')
    expect(await submitted(runAction)).toEqual({ kind: 'company', taxId: 'GB123' })

    type('Kind', 'person')
    expect(screen.queryByLabelText('Tax ID')).not.toBeInTheDocument()
    expect(await submitted(runAction)).toEqual({ kind: 'person' })
  })

  test('seeds a returning field from the initial values, not from the edit made before it left', () => {
    renderForm(
      [
        fieldsNode({
          fields: [
            kind,
            { kind: 'text', name: 'taxId', label: 'Tax ID', reveal: kindIs('company') },
          ],
        }),
      ],
      { kind: 'company', taxId: 'GB123' }
    )

    type('Tax ID', 'GB999')
    type('Kind', 'person')
    type('Kind', 'company')

    expect(screen.getByLabelText('Tax ID')).toHaveValue('GB123')
  })

  test('shows a block while its reveal condition holds', () => {
    renderForm([
      fieldsNode({ fields: [kind] }),
      {
        kind: 'panel',
        title: 'Company details',
        reveal: kindIs('company'),
        slots: {
          content: [fieldsNode({ fields: [{ kind: 'text', name: 'taxId', label: 'Tax ID' }] })],
        },
      },
    ])

    expect(screen.queryByText('Company details')).not.toBeInTheDocument()

    type('Kind', 'company')
    expect(screen.getByText('Company details')).toBeInTheDocument()
    expect(screen.getByLabelText('Tax ID')).toBeInTheDocument()

    type('Kind', 'person')
    expect(screen.queryByText('Company details')).not.toBeInTheDocument()
  })

  test('conceals a dependent on its own when the field it reads is concealed', () => {
    renderForm(
      [
        fieldsNode({
          fields: [
            kind,
            { kind: 'text', name: 'country', label: 'Country', reveal: kindIs('company') },
            {
              kind: 'text',
              name: 'customs',
              label: 'Customs note',
              reveal: {
                kind: 'condition-predicate',
                path: 'country',
                op: 'eq',
                right: { value: 'US' },
              },
            },
          ],
        }),
      ],
      { kind: 'company', country: 'US' }
    )

    expect(screen.getByLabelText('Customs note')).toBeInTheDocument()

    // Concealing the country removes its value from the store, so the note
    // that reads it reads nothing and conceals too ([[0152]]).
    type('Kind', 'person')
    expect(screen.queryByLabelText('Country')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Customs note')).not.toBeInTheDocument()
  })

  test('disables a field while its enable condition fails and leaves it out of the payload', async () => {
    const runAction = renderForm(
      [
        fieldsNode({
          fields: [kind, { kind: 'text', name: 'note', label: 'Note', enable: kindIs('company') }],
        }),
      ],
      { note: 'Deliver to reception' }
    )

    expect(screen.getByLabelText('Note')).toBeDisabled()
    expect(screen.getByLabelText('Note')).toHaveValue('Deliver to reception')
    expect(await submitted(runAction)).toEqual({ kind: '' })

    type('Kind', 'company')
    expect(screen.getByLabelText('Note')).toBeEnabled()
    expect(await submitted(runAction)).toEqual({ kind: 'company', note: 'Deliver to reception' })
  })

  test('disables every member of a disabled group', () => {
    renderForm([
      fieldsNode({
        fields: [
          kind,
          {
            kind: 'group',
            name: 'address',
            label: 'Address',
            enable: kindIs('company'),
            fields: [
              { kind: 'text', name: 'line1', label: 'Line 1' },
              { kind: 'text', name: 'postcode', label: 'Postcode' },
            ],
          },
        ],
      }),
    ])

    expect(screen.getByLabelText('Line 1')).toBeDisabled()
    expect(screen.getByLabelText('Postcode')).toBeDisabled()

    type('Kind', 'company')
    expect(screen.getByLabelText('Line 1')).toBeEnabled()
    expect(screen.getByLabelText('Postcode')).toBeEnabled()
  })

  test('compares two number controls as numbers through a path operand', () => {
    renderForm([
      fieldsNode({
        fields: [
          { kind: 'number', name: 'estimate', label: 'Estimate' },
          { kind: 'number', name: 'budget', label: 'Budget' },
          {
            kind: 'text',
            name: 'approval',
            label: 'Approval',
            reveal: {
              kind: 'condition-predicate',
              path: 'estimate',
              op: 'gt',
              right: { path: 'budget' },
            },
          },
        ],
      }),
    ])

    type('Estimate', '900')
    type('Budget', '1000')
    expect(screen.queryByLabelText('Approval')).not.toBeInTheDocument()

    type('Estimate', '1200')
    expect(screen.getByLabelText('Approval')).toBeInTheDocument()
  })
})
