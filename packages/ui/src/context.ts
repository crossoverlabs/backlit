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
 * Holds the client, the link and the component registries for everything
 * rendered below the provider.
 *
 * It defaults to `null` rather than to a usable value. Without a provider there
 * is no client to fetch through and no components to render with, so reading it
 * throws instead of quietly rendering a broken page.
 *
 * It lives in its own module so that a component can read the context without
 * importing the provider, which imports every component in turn.
 */
export const BacklitContext = createContext<BacklitContextValue | null>(null)

/**
 * Reads the Backlit context. Throws if called outside a provider, which is
 * always a mistake in how the app is assembled rather than a state to handle.
 */
export function useBacklit(): BacklitContextValue {
  const value = use(BacklitContext)
  if (!value) {
    throw new E_MISSING_BACKLIT_PROVIDER()
  }
  return value
}
