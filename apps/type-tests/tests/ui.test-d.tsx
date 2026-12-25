import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type {
  BooleanField,
  EmbedNode,
  TextField,
  ViewAddress,
  ZoneAddress,
} from '@usebacklit/protocol'
import {
  BacklitProvider,
  builtinBlocks,
  builtinFields,
  DefaultShell,
  FieldInput,
  FieldValue,
  Slot,
  useCurrentZone,
  useIsBacklitBusy,
  useNavigation,
  useRefresh,
  useUrlState,
  type BlockProps,
  type BlockRegistry,
  type CurrentZone,
  type FieldInputProps,
  type FieldRegistry,
  type FieldValueProps,
  type NavigationEntry,
  type RawStateRecord,
  type RawStateValue,
  type RefreshTarget,
  type RouterAdapterContract,
  type ShellNavigationEntry,
  type UrlStateOptions,
  type UrlStateResult,
  type UrlStateWriteOptions,
} from '@usebacklit/ui'
import { createMemoryRouter } from '@usebacklit/ui/memory-router'

import { fields } from '../src/components.tsx'
import type { RatingField } from '../src/protocol.ts'

test('adds a key for the merged kind and for the merged role', () => {
  expectTypeOf<NonNullable<FieldRegistry['ratingSummary']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<RatingField, { role: 'summary' }>>>
  >()
  expectTypeOf<NonNullable<FieldRegistry['ratingInput']>>().toEqualTypeOf<
    React.ComponentType<FieldInputProps<Extract<RatingField, { role: 'input' }>>>
  >()
  expectTypeOf<NonNullable<FieldRegistry['booleanPrint']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<BooleanField, { role: 'print' }>>>
  >()
  expectTypeOf<NonNullable<FieldRegistry['textPrint']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<TextField, { role: 'print' }>>>
  >()
})

test('BacklitProvider accepts the app’s field registry', () => {
  const element = (
    <BacklitProvider router={createMemoryRouter('/')} endpoint="/backlit" fields={fields}>
      {null}
    </BacklitProvider>
  )

  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('includes dot, check and badge in the props of the built-in boolean summary component', () => {
  expectTypeOf(builtinFields.booleanSummary)
    .parameter(0)
    .toEqualTypeOf<FieldValueProps<Extract<BooleanField, { role: 'summary' }>>>()
  expectTypeOf<
    FieldValueProps<Extract<BooleanField, { role: 'summary' }>>['field']['variant']
  >().toEqualTypeOf<'check' | 'badge' | 'dot'>()
})

test('refuses a component of the merged kind under the key of another role', () => {
  function RatingInput(_props: FieldInputProps<Extract<RatingField, { role: 'input' }>>) {
    return null
  }

  const registry: FieldRegistry = {
    // @ts-expect-error an input component edits a value, and a summary component shows it
    ratingSummary: RatingInput,
  }
  expectTypeOf(registry).toEqualTypeOf<FieldRegistry>()
})

test('checks which rating and print nodes FieldValue and FieldInput accept', () => {
  const summary = {} as Extract<RatingField, { role: 'summary' }>
  const input = {} as Extract<RatingField, { role: 'input' }>
  const printed = {} as Extract<BooleanField, { role: 'print' }>

  expectTypeOf(<FieldValue field={summary} value={4} />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(<FieldValue field={printed} value />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(<FieldInput field={input} name="rating" />).toEqualTypeOf<React.JSX.Element>()
  // @ts-expect-error a node in the input role edits a value, so FieldInput renders it
  expectTypeOf(<FieldValue field={input} value={4} />).toEqualTypeOf<React.JSX.Element>()
  // @ts-expect-error a node in the print role shows a value, so FieldValue renders it
  expectTypeOf(<FieldInput field={printed} name="isPaid" />).toEqualTypeOf<React.JSX.Element>()
})

test('a text badge accepts the custom brand tone', () => {
  const node: Extract<TextField, { role: 'summary' }> = {
    kind: 'text',
    name: 'plan',
    label: 'Plan',
    role: 'summary',
    variant: 'badge',
    tone: 'brand',
  }

  expectTypeOf(<FieldValue field={node} value="Pro" />).toEqualTypeOf<React.JSX.Element>()
})

test('renders DefaultShell and its navigation and busy state hooks from the built ui package', () => {
  function AppShell({ children }: { children: React.ReactNode }) {
    const entries = useNavigation((items) => [...items, { label: 'Reports', to: '/reports' }])
    const isBusy = useIsBacklitBusy()

    expectTypeOf(entries).toEqualTypeOf<ShellNavigationEntry[]>()
    expectTypeOf(isBusy).toEqualTypeOf<boolean>()

    return (
      <DefaultShell
        transformNavigation={(items: NavigationEntry[]) => [
          ...items,
          { label: 'Reports', to: '/reports' },
        ]}
        sidebarOpen
        onSidebarOpenChange={(_open: boolean) => {}}
      >
        {children}
      </DefaultShell>
    )
  }

  const element = (
    <BacklitProvider router={createMemoryRouter('/')} endpoint="/backlit" fields={fields}>
      <AppShell>{null}</AppShell>
    </BacklitProvider>
  )

  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('exposes useCurrentZone and scoped useRefresh targets from the built ui package', () => {
  function ZoneActions() {
    const currentZone = useCurrentZone()
    const refresh = useRefresh()

    expectTypeOf(currentZone).toEqualTypeOf<CurrentZone | null>()
    expectTypeOf<CurrentZone>().toEqualTypeOf<{ id: string; address: ZoneAddress }>()
    expectTypeOf<RefreshTarget>().toEqualTypeOf<
      ViewAddress | { zoneId: string } | { zones: ZoneAddress[] }
    >()

    if (currentZone !== null) {
      expectTypeOf(refresh({ zoneId: currentZone.id })).toEqualTypeOf<Promise<void>>()
      expectTypeOf(refresh({ zones: [currentZone.address] })).toEqualTypeOf<Promise<void>>()
    }

    // @ts-expect-error -- zones accepts ZoneAddress values, not string IDs
    void refresh({ zones: ['invoices.totals:42'] })

    return null
  }

  expectTypeOf(<ZoneActions />).toEqualTypeOf<React.JSX.Element>()
})

test('renders EmbedNode in Slot and exposes builtinBlocks.embed from the built ui package', () => {
  const embed: EmbedNode = {
    kind: 'embed',
    id: 'totals',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'callout', title: 'Paid' }] },
    },
  }

  expectTypeOf(<Slot nodes={[embed]} />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf<keyof typeof builtinBlocks>().toEqualTypeOf<'callout' | 'embed'>()
  expectTypeOf<NonNullable<BlockRegistry['embed']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<EmbedNode>>
  >()
  expectTypeOf(builtinBlocks.embed).parameter(0).toEqualTypeOf<BlockProps<EmbedNode>>()
  expectTypeOf(builtinBlocks.embed).returns.toEqualTypeOf<React.ReactElement>()

  function CustomEmbed(props: BlockProps<EmbedNode>) {
    return (
      <section data-embed-id={props.node.id}>
        <builtinBlocks.embed {...props} />
      </section>
    )
  }

  const providerElement = (
    <BacklitProvider
      router={createMemoryRouter('/')}
      endpoint="/backlit"
      blocks={{ embed: CustomEmbed }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(providerElement).toEqualTypeOf<React.JSX.Element>()

  function CalloutOnly(_props: BlockProps<{ kind: 'callout'; title: string }>) {
    return null
  }
  const invalidProvider = (
    <BacklitProvider
      router={createMemoryRouter('/')}
      endpoint="/backlit"
      blocks={{
        // @ts-expect-error -- a callout component cannot draw an embed block
        embed: CalloutOnly,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(invalidProvider).toEqualTypeOf<React.JSX.Element>()
})

test('exposes useUrlState and raw-search RouterAdapterContract from the built ui package', () => {
  function FilterBlock() {
    const status = useUrlState('status', { definesResult: true })
    const pagination = useUrlState('page', { dependsOnResult: true })

    expectTypeOf(status).toEqualTypeOf<UrlStateResult>()
    expectTypeOf(status.value).toEqualTypeOf<RawStateValue | undefined>()
    expectTypeOf<RawStateRecord>().toEqualTypeOf<{ [key: string]: RawStateValue }>()
    expectTypeOf<UrlStateOptions>().toEqualTypeOf<{
      definesResult?: boolean
      dependsOnResult?: boolean
    }>()
    expectTypeOf<UrlStateWriteOptions>().toEqualTypeOf<{ replace?: boolean }>()
    expectTypeOf<ReturnType<RouterAdapterContract['useLocation']>>().toEqualTypeOf<{
      pathname: string
      search: string
    }>()
    expectTypeOf<ReturnType<RouterAdapterContract['useNavigate']>>().toEqualTypeOf<
      (to: string, options?: { replace?: boolean; scroll?: boolean }) => void
    >()

    status.set(['paid', 'open'])
    pagination.clear({ replace: true })

    // @ts-expect-error -- raw URL state values cannot be numbers
    status.set(42)

    return null
  }

  expectTypeOf(<FilterBlock />).toEqualTypeOf<React.JSX.Element>()
})
