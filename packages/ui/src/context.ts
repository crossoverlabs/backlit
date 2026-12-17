/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createContext, use } from 'react'

import { E_MISSING_BACKLIT_PROVIDER } from './errors.ts'
import type { BacklitContextValue } from './types.ts'

export const BacklitContext = createContext<BacklitContextValue | null>(null)

/** The `basePath` passed to `BacklitProvider`, used internally to build links to views. */
export const BasePathContext = createContext('')

/** Return the nearest Backlit context. Throw if no provider wraps the component. */
export function useBacklit(): BacklitContextValue {
  const value = use(BacklitContext)
  if (!value) {
    throw new E_MISSING_BACKLIT_PROVIDER()
  }
  return value
}
