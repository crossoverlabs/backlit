/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createContext, use } from 'react'

import { E_MISSING_BACKLIT_PROVIDER } from './errors.ts'
import type { BacklitContextValue } from './types.ts'

/**
 * The single Backlit context — the client and registries every consumer reads.
 * There is no working default: without a provider there is no client and no
 * blocks, so `useBacklit` throws rather than render against a degraded context.
 * Kept in its own module so a block can read the context without importing the
 * provider (which imports the blocks).
 */
export const BacklitContext = createContext<BacklitContextValue | null>(null)

export function useBacklit(): BacklitContextValue {
  const value = use(BacklitContext)
  if (!value) {
    throw new E_MISSING_BACKLIT_PROVIDER()
  }
  return value
}
