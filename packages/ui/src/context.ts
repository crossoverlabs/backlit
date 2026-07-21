/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createContext, use } from 'react'

import { displayPrimitives } from './primitives/display.tsx'
import type { BacklitRegistry } from './types.ts'

/**
 * The registry in effect with no provider: the built-in display primitives and
 * nothing else. A `BacklitProvider` layers a host's overrides — and the built-in
 * blocks — on top. Kept in its own module so a block can read the registry
 * without importing the provider (which imports the blocks).
 */
export const defaultRegistry: BacklitRegistry = {
  primitives: { ...displayPrimitives },
  blocks: {},
}

export const BacklitContext = createContext<BacklitRegistry>(defaultRegistry)

export function useBacklit(): BacklitRegistry {
  return use(BacklitContext)
}
