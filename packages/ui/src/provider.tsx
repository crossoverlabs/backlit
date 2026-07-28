/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'

import { BacklitContext } from './context.ts'
import { defaultIcons } from './icons/registry.ts'
import { builtinBlocks } from './blocks/registry.ts'
import { displayPrimitives } from './primitives/registry.ts'
import type { BacklitClientContract, BacklitContextValue } from './types.ts'

/**
 * Provides the one Backlit context: the transport, plus the registries a renderer
 * resolves against. A host passes the client and partial `primitives`/`blocks`
 * maps; each map is merged over the built-in defaults, so an override names only
 * what it replaces.
 */
export function BacklitProvider({
  client,
  primitives,
  blocks,
  icons,
  children,
}: Partial<BacklitContextValue> & {
  client: BacklitClientContract
  children: React.ReactNode
}): React.ReactElement {
  const value = useMemo<BacklitContextValue>(
    () => ({
      client,
      primitives: { ...displayPrimitives, ...primitives },
      blocks: { ...builtinBlocks, ...blocks },
      icons: { ...defaultIcons, ...icons },
    }),
    [client, primitives, blocks, icons]
  )

  return <BacklitContext value={value}>{children}</BacklitContext>
}
