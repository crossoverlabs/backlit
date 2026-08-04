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
import { Toaster, ToastProvider } from '@backlit/design-system'

import type {
  LinkComponent,
  NavigateFunction,
  BacklitContextValue,
  BacklitClientContract,
  BacklitClientExtension,
} from './types.ts'
import { BacklitContext } from './context.ts'
import { builtinIcons } from './icons/registry.ts'
import { builtinBlocks } from './blocks/registry.ts'
import { builtinDisplayPrimitives, builtinInputPrimitives } from './primitives/registry.ts'

/**
 * Merges registries in the order they win, each one layered over the last.
 *
 * Entries arrive built-ins first, then whatever the extensions contribute in the
 * order they were installed, then the host's own — so an extension
 * replaces a built-in and the host replaces anything. An entry that was
 * never supplied is skipped rather than merged as an empty object.
 */
function layer<Registry extends object>(
  builtin: Registry,
  contributed: (Registry | undefined)[]
): Registry {
  return contributed.reduce<Registry>(
    (merged, next) => (next ? { ...merged, ...next } : merged),
    builtin
  )
}

/**
 * Makes everything the renderer needs available to the components below it: the
 * client, the link, and the components used to render fields, nodes and icons.
 *
 * `extensions`, `primitives`, `blocks` and `icons` are all optional. An
 * extension brings registries of its own, and the three registry props are the
 * host's, layered over the built-ins and over every extension — so an
 * application always has the last word on what draws what.
 *
 * `client` and `link` are required and have no defaults. There is no sensible
 * guess for where to fetch from, and a link that did not navigate the
 * host's router would be worse than no link at all.
 */
export function BacklitProvider({
  client,
  link,
  navigate,
  extensions,
  primitives,
  blocks,
  icons,
  children,
}: Partial<BacklitContextValue> & {
  client: BacklitClientContract
  link: LinkComponent
  navigate: NavigateFunction
  children: React.ReactNode
}): React.ReactElement {
  const value = useMemo<BacklitContextValue>(() => {
    const installed: BacklitClientExtension[] = extensions ?? []

    return {
      client,
      link,
      navigate,
      extensions: installed,
      primitives: layer({ ...builtinDisplayPrimitives, ...builtinInputPrimitives }, [
        ...installed.map((e) => e.primitives),
        primitives,
      ]),
      blocks: layer(builtinBlocks, [...installed.map((e) => e.blocks), blocks]),
      icons: layer(builtinIcons, [...installed.map((e) => e.icons), icons]),
    }
  }, [client, link, navigate, extensions, primitives, blocks, icons])

  // The notification queue sits outside the tree that raises them, so one survives
  // whatever raised it going away — a form that redirects still leaves its
  // "Customer created" on the screen it landed on ([[0092]]).
  return (
    <ToastProvider>
      <BacklitContext value={value}>
        {children}
        <Toaster />
      </BacklitContext>
    </ToastProvider>
  )
}
