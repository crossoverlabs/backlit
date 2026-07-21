/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TableNode } from '@backlit/contract'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { BacklitProvider } from '../provider.tsx'
import { TableBlock } from './table_block.tsx'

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
}

export const Empty: Story = {
  args: {
    node: { ...users, data: [] },
  },
}

/**
 * A host override: `BacklitProvider` replaces the built-in enum display
 * primitive, so the role column renders as plain uppercase text instead of the
 * default badge — without touching the block or the protocol.
 */
export const OverriddenRole: Story = {
  args: { node: users },
  decorators: [
    (Story) => (
      <BacklitProvider
        primitives={{
          enumDisplay: ({ value }) => (
            <span className="font-mono text-xs tracking-wide uppercase">{String(value)}</span>
          ),
        }}
      >
        <Story />
      </BacklitProvider>
    ),
  ],
}
