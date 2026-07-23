/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TableNode } from '@backlit/contract'
import type { Decorator, Meta, StoryObj } from '@storybook/react-vite'

import { BacklitProvider } from '../src/provider.tsx'
import { TableBlock } from '../src/blocks/table_block.tsx'
import type { BacklitClient, FieldPrimitiveRegistry } from '../src/types.ts'

/*
 * A table renders from the node's embedded data, so it never calls the client —
 * but every consumer reads the one full context, so a story assembles a proper
 * one. This stub stands in for the transport the block does not touch.
 */
const stubClient: BacklitClient = {
  getManifest: () => Promise.reject(new Error('no backend in this story')),
  getView: () => Promise.reject(new Error('no backend in this story')),
}

/** Wraps a story in a proper Backlit context, with optional primitive overrides. */
function withBacklit(primitives?: FieldPrimitiveRegistry): Decorator {
  return (Story) => (
    <BacklitProvider client={stubClient} {...(primitives && { primitives })}>
      <Story />
    </BacklitProvider>
  )
}

const users: TableNode = {
  kind: 'table',
  meta: {
    title: 'Users',
    columns: [
      { key: 'name', label: 'Full name', kind: 'text' },
      { key: 'email', label: 'Email', kind: 'text', format: 'email' },
      {
        key: 'role',
        label: 'Role',
        kind: 'enum',
        displayHint: 'badge',
        options: [
          { value: 'admin', label: 'Admin' },
          { value: 'member', label: 'Member' },
        ],
      },
      { key: 'createdAt', label: 'Created', kind: 'date', format: 'date' },
    ],
  },
  data: [
    { name: 'Ada Lovelace', email: 'ada@backlit.dev', role: 'admin', createdAt: '2026-01-04' },
    { name: 'Alan Turing', email: 'alan@backlit.dev', role: 'member', createdAt: '2026-02-19' },
    { name: 'Grace Hopper', email: 'grace@backlit.dev', role: 'member', createdAt: '2026-03-27' },
  ],
}

const meta: Meta<typeof TableBlock> = {
  title: 'Blocks/TableBlock',
  component: TableBlock,
}

export default meta

type Story = StoryObj<typeof TableBlock>

export const Users: Story = {
  args: { node: users },
  decorators: [withBacklit()],
}

export const Empty: Story = {
  args: {
    node: { ...users, data: [] },
  },
  decorators: [withBacklit()],
}

/**
 * A host override: `BacklitProvider` replaces the built-in enum display
 * primitive, so the role column renders as plain uppercase text instead of the
 * default badge — without touching the block or the protocol.
 */
export const OverriddenRole: Story = {
  args: { node: users },
  decorators: [
    withBacklit({
      enumDisplay: ({ value }) => (
        <span className="font-mono text-xs tracking-wide uppercase">{String(value)}</span>
      ),
    }),
  ],
}
