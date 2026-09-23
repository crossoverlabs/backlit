/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  Condition,
  FormFieldsNode,
  FormNode,
  FormRepeaterNode,
  Response,
} from '@backlit/contract'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Mock } from 'vitest'
import { describe, expect, test, vi } from 'vitest'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { BacklitNode } from '../src/node.tsx'
import { useFormValues } from '../src/hooks.ts'
import { BacklitProvider } from '../src/provider.tsx'
import { BacklitApp } from '../src/app.tsx'
import { TextDisplay } from '../src/primitives/text_display.tsx'
import type { BacklitClientContract, NavigateFunction } from '../src/types.ts'
import { elementFor, itemAt, testLink, testNavigate, testSearchParams } from './harness.tsx'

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
        client={{ ...client, ...overrides }}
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

  // The initial value arrives as the pretty-printed text, and the textarea
  // holds it as it is ([[0201]]).
  test('draws an image field as a URL input seeded with its URL', () => {
    renderNode(
      formNode({
        initial: { photo: 'https://cdn.test/watch.png' },
        slots: {
          content: [fieldsNode({ fields: [{ kind: 'image', name: 'photo', label: 'Photo' }] })],
        },
      })
    )

    const control = screen.getByLabelText('Photo')
    expect(control).toHaveAttribute('type', 'url')
    expect(control).toHaveValue('https://cdn.test/watch.png')
  })

  test('draws a JSON field as a mono textarea seeded with its text', () => {
    const text = '{\n  "plan": "pro"\n}'
    renderNode(
      formNode({
        initial: { metadata: text },
        slots: {
          content: [
            fieldsNode({ fields: [{ kind: 'json', name: 'metadata', label: 'Metadata' }] }),
          ],
        },
      })
    )

    const control = screen.getByLabelText('Metadata')
    expect(control.tagName).toBe('TEXTAREA')
    expect(control).toHaveClass('font-mono')
    expect(control).toHaveValue(text)
  })

  test('draws an email field as an email input', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [{ kind: 'text', name: 'email', label: 'Email', format: 'email' }],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
  })

  test('draws a markdown field as a textarea beside a preview that follows what is typed', () => {
    const { container } = renderNode(
      formNode({
        initial: { body: '# Hello' },
        slots: {
          content: [
            fieldsNode({
              fields: [{ kind: 'text', name: 'body', label: 'Body', format: 'markdown' }],
            }),
          ],
        },
      })
    )

    const control = screen.getByLabelText('Body')
    expect(control.tagName).toBe('TEXTAREA')
    expect(control).toHaveAttribute('name', 'body')

    const preview = elementFor(container, '[data-slot="markdown-preview"]')
    expect(preview.querySelector('h1')).toHaveTextContent('Hello')

    // The editor listens for `input`, the event typing raises, and not for
    // `change`, which a textarea raises only when it is left.
    fireEvent.input(control, { target: { value: 'Now **bold**' } })
    expect(preview.querySelector('h1')).toBeNull()
    expect(preview.querySelector('[data-streamdown="strong"]')).toHaveTextContent('bold')
  })

  test('renders no raw HTML in the markdown preview', () => {
    const { container } = renderNode(
      formNode({
        initial: { body: 'Plain <b>raw</b> text' },
        slots: {
          content: [
            fieldsNode({
              fields: [{ kind: 'text', name: 'body', label: 'Body', format: 'markdown' }],
            }),
          ],
        },
      })
    )

    const preview = elementFor(container, '[data-slot="markdown-preview"]')
    expect(preview.querySelector('b')).toBeNull()
    expect(preview).toHaveTextContent('Plain')
  })

  test('draws a markdown field as a plain textarea when the field asks for one', () => {
    const { container } = renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [
                {
                  kind: 'text',
                  name: 'body',
                  label: 'Body',
                  format: 'markdown',
                  inputVariant: 'textarea',
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Body').tagName).toBe('TEXTAREA')
    expect(container.querySelector('[data-slot="markdown-preview"]')).toBeNull()
  })

  test('draws the markdown preview through the display the host supplied when no preview is set', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <BacklitProvider
          client={client}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          blocks={{
            markdown: ({ source }) => <output data-testid="host-markdown">{source.length}</output>,
          }}
        >
          <BacklitNode
            node={formNode({
              initial: { body: 'four' },
              slots: {
                content: [
                  fieldsNode({
                    fields: [{ kind: 'text', name: 'body', label: 'Body', format: 'markdown' }],
                  }),
                ],
              },
            })}
          />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByTestId('host-markdown')).toHaveTextContent('4')
  })

  test('draws the markdown preview through the preview the host supplied, not the display', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <BacklitProvider
          client={client}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          blocks={{
            'markdown': ({ source }) => (
              <output data-testid="host-markdown">{source.length}</output>
            ),
            'markdown-preview': ({ source }) => (
              <output data-testid="host-preview">{source.toUpperCase()}</output>
            ),
          }}
        >
          <BacklitNode
            node={formNode({
              initial: { body: 'four' },
              slots: {
                content: [
                  fieldsNode({
                    fields: [{ kind: 'text', name: 'body', label: 'Body', format: 'markdown' }],
                  }),
                ],
              },
            })}
          />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.queryByTestId('host-markdown')).toBeNull()
    expect(screen.getByTestId('host-preview')).toHaveTextContent('FOUR')

    fireEvent.input(screen.getByLabelText('Body'), { target: { value: 'five' } })
    expect(screen.getByTestId('host-preview')).toHaveTextContent('FIVE')
  })

  test('lets the host preview read the other fields of the form as they change', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    function EmailPreview({ source }: { source: string }) {
      const values = useFormValues()

      return (
        <output data-testid="host-preview">
          {String(values.subject)}: {source}
        </output>
      )
    }

    render(
      <QueryClientProvider client={queryClient}>
        <BacklitProvider
          client={client}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          blocks={{ 'markdown-preview': EmailPreview }}
        >
          <BacklitNode
            node={formNode({
              initial: { subject: 'Hello', body: 'four' },
              slots: {
                content: [
                  fieldsNode({
                    fields: [
                      { kind: 'text', name: 'subject', label: 'Subject' },
                      { kind: 'text', name: 'body', label: 'Body', format: 'markdown' },
                    ],
                  }),
                ],
              },
            })}
          />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByTestId('host-preview')).toHaveTextContent('Hello: four')

    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Welcome' } })
    expect(screen.getByTestId('host-preview')).toHaveTextContent('Welcome: four')
  })

  test.each([
    { key: 'markdown', override: false },
    { key: 'markdown', override: true },
    { key: 'markdown-preview', override: false },
    { key: 'markdown-preview', override: true },
  ] as const)(
    'passes $key blocks through BacklitApp with host override $override',
    ({ key, override }) => {
      function FirstPreview({ source }: { source: string }) {
        return <output>First: {source}</output>
      }
      function LastPreview({ source }: { source: string }) {
        return <output>Last: {source}</output>
      }
      function HostPreview({ source }: { source: string }) {
        return <output>Host: {source}</output>
      }

      render(
        <BacklitApp
          baseUrl="/api"
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          extensions={[
            { name: 'first', blocks: { [key]: FirstPreview } },
            { name: 'last', blocks: { [key]: LastPreview } },
          ]}
          {...(override && { blocks: { [key]: HostPreview } })}
        >
          {key === 'markdown' && (
            <TextDisplay
              field={{ kind: 'text', name: 'stored', label: 'Stored', format: 'markdown' }}
              value="stored"
            />
          )}
          <BacklitNode
            node={formNode({
              initial: { body: 'four' },
              slots: {
                content: [
                  fieldsNode({
                    fields: [{ kind: 'text', name: 'body', label: 'Body', format: 'markdown' }],
                  }),
                ],
              },
            })}
          />
        </BacklitApp>
      )

      const label = override ? 'Host' : 'Last'
      if (key === 'markdown') {
        expect(screen.getByText(`${label}: stored`)).toBeInTheDocument()
      }
      expect(screen.getByText(`${label}: four`)).toBeInTheDocument()
      fireEvent.input(screen.getByLabelText('Body'), { target: { value: 'five' } })
      expect(screen.getByText(`${label}: five`)).toBeInTheDocument()
    }
  )

  test('refuses to read form values outside a form', () => {
    function Outside() {
      useFormValues()
      return null
    }

    // React logs the thrown render error; silence it for this expected case.
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Outside />)).toThrow(/No form/)
    error.mockRestore()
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

  test('derives the number step from the decimals, then from the format', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({
              fields: [
                { kind: 'number', name: 'price', label: 'Price', format: 'currency', decimals: 2 },
                { kind: 'number', name: 'count', label: 'Count', format: 'integer' },
                { kind: 'number', name: 'weight', label: 'Weight' },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Price')).toHaveAttribute('step', '0.01')
    expect(screen.getByLabelText('Count')).toHaveAttribute('step', '1')
    expect(screen.getByLabelText('Weight')).not.toHaveAttribute('step')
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

  test('draws the native input for the input variant, in the field zone', () => {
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
                  inputVariant: 'input',
                  timeZone: 'Asia/Kolkata',
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Starts at')).toHaveAttribute('type', 'datetime-local')
    expect(screen.getByLabelText('Starts at')).toHaveValue('2026-08-14T15:00')
  })

  test('draws a native date input for a day field', () => {
    renderNode(
      formNode({
        initial: { closedOn: '2026-08-14' },
        slots: {
          content: [
            fieldsNode({
              fields: [
                {
                  kind: 'date',
                  name: 'closedOn',
                  label: 'Closed on',
                  precision: 'day',
                  inputVariant: 'input',
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Closed on')).toHaveAttribute('type', 'date')
    expect(screen.getByLabelText('Closed on')).toHaveValue('2026-08-14')
  })

  test('draws a time input for a time field', () => {
    renderNode(
      formNode({
        initial: { opensAt: '09:30' },
        slots: {
          content: [
            fieldsNode({
              fields: [
                {
                  kind: 'date',
                  name: 'opensAt',
                  label: 'Opens at',
                  precision: 'time',
                  minuteStep: 15,
                },
              ],
            }),
          ],
        },
      })
    )

    expect(screen.getByLabelText('Opens at')).toHaveAttribute('type', 'time')
    expect(screen.getByLabelText('Opens at')).toHaveAttribute('step', '900')
    expect(screen.getByLabelText('Opens at')).toHaveValue('09:30')
  })

  test('draws the picker as a field of parts that show the value in the field zone', () => {
    renderNode(
      formNode({
        initial: { startsAt: '2026-08-14T09:30:00.000Z' },
        slots: {
          content: [
            fieldsNode({
              fields: [
                { kind: 'date', name: 'startsAt', label: 'Starts at', timeZone: 'Asia/Kolkata' },
              ],
            }),
          ],
        },
      })
    )

    const control = screen.getByLabelText('Starts at')
    expect(control).toHaveAttribute('role', 'group')

    /*
     * The tests run in UTC, so a value read in the wrong zone would show
     * 9:30 AM. Asia/Kolkata puts the same instant at 3:00 PM.
     */
    const parts = within(control)
      .getAllByRole('spinbutton')
      .map((part) => [part.dataset.type, part.textContent])

    expect(Object.fromEntries(parts)).toEqual({
      month: '8',
      day: '14',
      year: '2026',
      hour: '3',
      minute: '00',
      dayPeriod: 'PM',
    })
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

describe('FormBlock | repeater', () => {
  function repeaterNode(node: Partial<FormRepeaterNode> = {}): FormRepeaterNode {
    return {
      kind: 'form-repeater',
      name: 'lines',
      fields: [
        { kind: 'text', name: 'sku', label: 'SKU' },
        { kind: 'number', name: 'quantity', label: 'Quantity' },
      ],
      rowTitle: 'Line',
      add: { label: 'Add line' },
      remove: { label: 'Remove' },
      ...node,
    }
  }

  function renderRepeater(node: FormRepeaterNode, initial?: Record<string, unknown>) {
    const runAction = vi.fn().mockResolvedValue({ kind: 'success', status: 200 })
    renderNode(
      formNode({ slots: { content: [node] }, ...(initial !== undefined && { initial }) }),
      { runAction }
    )
    return runAction
  }

  function type(label: string, value: string) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }

  async function submitted(runAction: Mock): Promise<unknown> {
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(runAction).toHaveBeenCalled())
    return runAction.mock.lastCall?.[2]
  }

  test('opens with the initial rows, each control under its row path', () => {
    renderRepeater(repeaterNode(), {
      lines: [
        { sku: 'A-1', quantity: 2 },
        { sku: 'B-2', quantity: 1 },
      ],
    })

    const skus = screen.getAllByLabelText('SKU')
    expect(skus.map((control) => control.getAttribute('name'))).toEqual([
      'lines.0.sku',
      'lines.1.sku',
    ])
    expect(skus[0]).toHaveValue('A-1')
    expect(screen.getByText('Line 1')).toBeInTheDocument()
    expect(screen.getByText('Line 2')).toBeInTheDocument()
  })

  test('opens with the minimum number of empty rows when the initial values hold none', () => {
    renderRepeater(repeaterNode({ limits: { min: 2 } }))

    expect(screen.getAllByLabelText('SKU')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Remove Line 1' })).toBeDisabled()
  })

  test('adds a row up to the maximum and removes one down to the minimum', () => {
    renderRepeater(repeaterNode({ limits: { min: 1, max: 2 } }))

    const add = screen.getByRole('button', { name: 'Add line' })
    expect(screen.getAllByLabelText('SKU')).toHaveLength(1)

    fireEvent.click(add)
    expect(screen.getAllByLabelText('SKU')).toHaveLength(2)
    expect(add).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Remove Line 2' }))
    expect(screen.getAllByLabelText('SKU')).toHaveLength(1)
    expect(add).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Remove Line 1' })).toBeDisabled()
  })

  test('submits the rows as an array and closes the gap a removed row leaves', async () => {
    const runAction = renderRepeater(repeaterNode(), {
      lines: [
        { sku: 'A-1', quantity: 2 },
        { sku: 'B-2', quantity: 1 },
      ],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Remove Line 1' }))
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '5' } })

    expect(await submitted(runAction)).toEqual({ lines: [{ sku: 'B-2', quantity: 5 }] })
  })

  test('evaluates a row condition against that row only', () => {
    renderRepeater(
      repeaterNode({
        fields: [
          { kind: 'text', name: 'kind', label: 'Kind' },
          {
            kind: 'text',
            name: 'note',
            label: 'Gift note',
            reveal: {
              kind: 'condition-predicate',
              path: 'kind',
              op: 'eq',
              right: { value: 'gift' },
            },
          },
        ],
      }),
      { lines: [{ kind: 'gift' }, { kind: 'plain' }] }
    )

    expect(screen.getAllByLabelText('Gift note')).toHaveLength(1)
    expect(screen.getByLabelText('Gift note')).toHaveAttribute('name', 'lines.0.note')

    fireEvent.change(itemAt(screen.getAllByLabelText('Kind'), 1), { target: { value: 'gift' } })
    expect(screen.getAllByLabelText('Gift note')).toHaveLength(2)
  })

  test('places an error on the row control its path names, and one at the key under the rows', async () => {
    const runAction = vi.fn().mockResolvedValue({
      kind: 'error',
      status: 422,
      errors: [
        { path: 'lines.1.quantity', message: 'Must be at least 1.' },
        { path: 'lines', message: 'Add at least three lines.' },
      ],
    })
    renderNode(
      formNode({
        slots: { content: [repeaterNode()] },
        initial: { lines: [{ sku: 'A-1' }, { sku: 'B-2' }] },
      }),
      { runAction }
    )

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(screen.getByText('Must be at least 1.')).toBeInTheDocument())
    expect(screen.getAllByLabelText('Quantity')[1]).toBeInvalid()
    expect(screen.getByText('Add at least three lines.')).toBeInTheDocument()
  })

  test('renders nothing while its reveal condition fails', () => {
    renderNode(
      formNode({
        slots: {
          content: [
            fieldsNode({ fields: [{ kind: 'text', name: 'kind', label: 'Kind' }] }),
            repeaterNode({
              reveal: {
                kind: 'condition-predicate',
                path: 'kind',
                op: 'eq',
                right: { value: 'bulk' },
              },
            }),
          ],
        },
      })
    )

    expect(screen.queryByRole('button', { name: 'Add line' })).not.toBeInTheDocument()
    type('Kind', 'bulk')
    expect(screen.getByRole('button', { name: 'Add line' })).toBeInTheDocument()
  })
})
