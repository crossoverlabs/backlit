/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReactNode } from 'react'
import type { DatalistNode, Manifest, TableNode, TextField } from '@backlit/contract'
import { useFormContext } from 'react-hook-form'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'

import { testLink, testNavigate, testSearchParams } from './harness.tsx'
import { useManifest } from '../src/hooks.ts'
import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type {
  BacklitClientContract,
  BacklitClientExtension,
  FieldPrimitiveProps,
  FieldInputProps,
  FieldRolePrimitiveMap,
} from '../src/types.ts'

interface SummaryRoleVariants {
  text: 'excerpt' | 'html_excerpt'
}

interface QuickInputRoleVariants {
  text: 'compact'
}

declare module '@backlit/contract' {
  interface FieldRoleRegistry {
    summary: SummaryRoleVariants
    quickInput: QuickInputRoleVariants
  }
}

declare module '../src/types.ts' {
  interface FieldInputRoleRegistry {
    quickInput: true
  }
}

/** The summary role's text primitive, reading the variant its field carries. */
function TextSummary({ field, value }: FieldPrimitiveProps<TextField>): ReactNode {
  return <strong>{`${field.summaryVariant}: ${String(value)}`}</strong>
}

const summaryPrimitives = {
  textSummary: TextSummary,
} satisfies FieldRolePrimitiveMap<'summary'>

/** An editable primitive supplied by a custom input role. */
function TextQuickInput({ field, name }: FieldInputProps<TextField>): ReactNode {
  const { register } = useFormContext()
  return <input data-variant={field.quickInputVariant} {...register(name)} />
}

const quickInputPrimitives = {
  textQuickInput: TextQuickInput,
} satisfies FieldRolePrimitiveMap<'quickInput'>

/**
 * A manifest carrying the extensions the server says it installed. Everything
 * else is the smallest shape that satisfies the payload.
 */
function manifestWith(extensions: Manifest['extensions']): Manifest {
  return { preferences: {}, areas: {}, extensions }
}

/** A client that answers with one manifest and refuses everything else. */
function clientFor(manifest: Manifest): BacklitClientContract {
  return {
    getManifest: vi.fn().mockResolvedValue(manifest),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
}

/**
 * Mounts children under a provider carrying the given extensions.
 *
 * Each test names its extensions differently, because a disagreement is only
 * reported once per name for the lifetime of the module and shared names would
 * make one test swallow the next one's warning.
 */
function withProviders(client: BacklitClientContract, extensions: BacklitClientExtension[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
        extensions={extensions}
      >
        {children}
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('extension registries', () => {
  test('render one field through the role primitive selected by its node', () => {
    const extension = {
      name: 'summary',
      primitives: summaryPrimitives,
    } satisfies BacklitClientExtension
    const node: TableNode = {
      kind: 'table',
      fields: [
        {
          kind: 'text',
          name: 'description',
          label: 'Description',
          summaryVariant: 'excerpt',
        },
        { kind: 'text', name: 'author', label: 'Author' },
      ],
      roles: { description: 'summary' },
      data: [{ description: 'A short account', author: 'Harminder Virk' }],
    }

    render(
      <QueryClientProvider client={new QueryClient()}>
        <BacklitProvider
          client={clientFor(manifestWith([]))}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          extensions={[extension]}
        >
          <BacklitNode node={node} />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByText('excerpt: A short account').tagName).toBe('STRONG')
    expect(screen.getByText('Harminder Virk').tagName).not.toBe('STRONG')
  })

  test('use the display primitive when the selected role primitive is absent', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const node: DatalistNode = {
      kind: 'datalist',
      fields: [{ kind: 'text', name: 'description', label: 'Description' }],
      roles: { description: 'summary' },
      data: { description: 'A short account' },
    }

    render(
      <QueryClientProvider client={new QueryClient()}>
        <BacklitProvider
          client={clientFor(manifestWith([]))}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
        >
          <BacklitNode node={node} />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByText('A short account')).toBeInTheDocument()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('no primitive registered for role "summary" and field kind "text"')
    )
    warn.mockClear()
  })

  test('render a form field through a custom editable role primitive', () => {
    const extension = {
      name: 'quick-input',
      primitives: quickInputPrimitives,
    } satisfies BacklitClientExtension

    render(
      <QueryClientProvider client={new QueryClient()}>
        <BacklitProvider
          client={clientFor(manifestWith([]))}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          extensions={[extension]}
        >
          <BacklitNode
            node={{
              kind: 'form',
              target: { resource: 'customers', action: 'create' },
              slots: {
                content: [
                  {
                    kind: 'form-fields',
                    fields: [
                      {
                        kind: 'text',
                        name: 'name',
                        label: 'Name',
                        quickInputVariant: 'compact',
                      },
                    ],
                    roles: { name: 'quickInput' },
                  },
                ],
              },
            }}
          />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByRole('textbox')).toHaveAttribute('data-variant', 'compact')
  })

  test('render lookup records through their selected field roles', async () => {
    const extension = {
      name: 'summary',
      primitives: summaryPrimitives,
    } satisfies BacklitClientExtension
    const client = clientFor(manifestWith([]))
    client.getLookup = vi.fn().mockResolvedValue({
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          {
            kind: 'text',
            name: 'description',
            label: 'Description',
            summaryVariant: 'excerpt',
          },
        ],
        roles: { description: 'summary' },
        data: [{ id: 42, description: 'A short account' }],
      },
    })

    render(
      <QueryClientProvider client={new QueryClient()}>
        <BacklitProvider
          client={client}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          extensions={[extension]}
        >
          <BacklitNode
            node={{
              kind: 'form',
              target: { resource: 'orders', action: 'create' },
              slots: {
                content: [
                  {
                    kind: 'form-fields',
                    fields: [
                      {
                        kind: 'ref',
                        name: 'customer',
                        label: 'Customer',
                        display: { kind: 'text', name: 'description', label: '' },
                        inputVariant: {
                          kind: 'search',
                          lookup: { kind: 'lookup', resource: 'customers', name: 'search' },
                          value: 'id',
                          label: 'description',
                        },
                      },
                    ],
                  },
                ],
              },
            }}
          />
        </BacklitProvider>
      </QueryClientProvider>
    )

    // The control is asked for by its role rather than by a slot: a search
    // lookup draws an input group whose parts carry the group's own slots, and
    // the role is what a person uses to find it either way.
    //
    // The records are fetched only while the list is open, so the list has to
    // be opened first. The arrow key is what opens it, the same way the filter
    // bar's combobox is driven.
    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'ArrowDown' })

    expect(await screen.findByText('excerpt: A short account')).toBeInTheDocument()
  })

  test('render a node kind with the block an extension registered', () => {
    // A kind the contract has never heard of, since an extension's own kind
    // arrives by augmenting `Blocks` from the extension's package. The cast is
    // what stands in for that augmentation here; everything past it is real.
    const extension = {
      name: 'calendar',
      blocks: { calendar: () => <p>from the extension</p> },
    } as unknown as BacklitClientExtension

    render(
      <QueryClientProvider client={new QueryClient()}>
        <BacklitProvider
          client={clientFor(manifestWith([]))}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          extensions={[extension]}
        >
          <BacklitNode node={{ kind: 'calendar' } as never} />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByText('from the extension')).toBeInTheDocument()
  })

  test('let an extension replace a built-in, and the application replace the extension', () => {
    const extension: BacklitClientExtension = {
      name: 'calendar',
      blocks: { callout: () => <p>extension callout</p> },
    }

    const queryClient = new QueryClient()
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <BacklitProvider
          client={clientFor(manifestWith([]))}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          extensions={[extension]}
        >
          <BacklitNode node={{ kind: 'callout', text: 'built in' }} />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByText('extension callout')).toBeInTheDocument()

    rerender(
      <QueryClientProvider client={queryClient}>
        <BacklitProvider
          client={clientFor(manifestWith([]))}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          extensions={[extension]}
          blocks={{ callout: () => <p>application callout</p> }}
        >
          <BacklitNode node={{ kind: 'callout', text: 'built in' }} />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByText('application callout')).toBeInTheDocument()
  })

  test('layer extensions in the order they were installed', () => {
    const first: BacklitClientExtension = {
      name: 'first',
      blocks: { callout: () => <p>first</p> },
    }
    const second: BacklitClientExtension = {
      name: 'second',
      blocks: { callout: () => <p>second</p> },
    }

    render(
      <QueryClientProvider client={new QueryClient()}>
        <BacklitProvider
          client={clientFor(manifestWith([]))}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
          extensions={[first, second]}
        >
          <BacklitNode node={{ kind: 'callout', text: 'built in' }} />
        </BacklitProvider>
      </QueryClientProvider>
    )

    expect(screen.getByText('second')).toBeInTheDocument()
  })
})

describe('extension parity', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

  afterEach(() => warn.mockClear())

  test('warn when the server has an extension this client does not', async () => {
    const client = clientFor(manifestWith([{ name: 'server-only', version: '1.0.0' }]))
    const { result } = renderHook(() => useManifest(), { wrapper: withProviders(client, []) })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'the server has extension "server-only" installed, this client does not'
      )
    )
  })

  test('warn when this client has an extension the server does not', async () => {
    const client = clientFor(manifestWith([]))
    const { result } = renderHook(() => useManifest(), {
      wrapper: withProviders(client, [{ name: 'client-only' }]),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'this client has extension "client-only" installed, the server does not'
      )
    )
  })

  test('report both versions when the two sides differ', async () => {
    const client = clientFor(manifestWith([{ name: 'skewed', version: '2.1.0' }]))
    const { result } = renderHook(() => useManifest(), {
      wrapper: withProviders(client, [{ name: 'skewed', version: '1.4.0' }]),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('the server has 2.1.0, this client has 1.4.0')
    )
  })

  test('say nothing when both sides agree', async () => {
    const client = clientFor(manifestWith([{ name: 'agreed', version: '1.0.0' }]))
    const { result } = renderHook(() => useManifest(), {
      wrapper: withProviders(client, [{ name: 'agreed', version: '1.0.0' }]),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(warn).not.toHaveBeenCalled()
  })

  test('say nothing about a version only one side gives', async () => {
    const client = clientFor(manifestWith([{ name: 'unversioned', version: '3.0.0' }]))
    const { result } = renderHook(() => useManifest(), {
      wrapper: withProviders(client, [{ name: 'unversioned' }]),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(warn).not.toHaveBeenCalled()
  })
})
