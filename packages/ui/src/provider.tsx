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
import type { BacklitClientContract, BacklitContextValue, LinkComponent } from './types.ts'

/**
 * Makes everything the renderer needs available to the components below it: the
 * client, the link, and the components used to render fields, nodes and icons.
 *
 * `primitives`, `blocks` and `icons` are optional and partial. Whatever is
 * passed is layered on top of the built-in defaults, so an application lists
 * only the entries it wants to replace.
 *
 * `client` and `link` are required and have no defaults. There is no sensible
 * guess for where to fetch from, and a link that did not navigate the
 * application's router would be worse than no link at all.
 */
export function BacklitProvider({
  client,
  link,
  primitives,
  blocks,
  icons,
  children,
}: Partial<BacklitContextValue> & {
  client: BacklitClientContract
  link: LinkComponent
  children: React.ReactNode
}): React.ReactElement {
  const value = useMemo<BacklitContextValue>(
    () => ({
      client,
      link,
      primitives: { ...displayPrimitives, ...primitives },
      blocks: { ...builtinBlocks, ...blocks },
      icons: { ...defaultIcons, ...icons },
    }),
    [client, link, primitives, blocks, icons]
  )

  return <BacklitContext value={value}>{children}</BacklitContext>
}
