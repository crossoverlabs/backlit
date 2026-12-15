/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { createContext, use, useEffect, useRef } from 'react'

import type { DefectReporter } from './defect_reporters.ts'
import { E_MISSING_DEFECTS_PROVIDER } from '../errors.ts'

const DefectsContext = createContext<DefectReporter | null>(null)

/**
 * Gives the components below it the reporter of defects. The app chooses
 * the reporter: warn, collect the defects, or throw an error.
 */
export function DefectsProvider({
  reporter,
  children,
}: {
  reporter: DefectReporter
  children: React.ReactNode
}): React.ReactElement {
  return <DefectsContext value={reporter}>{children}</DefectsContext>
}

/**
 * Reports a defect through the reporter of the nearest `DefectsProvider`, once
 * for each message. A render with the same message reports nothing again, and
 * a new message reports again. A new reporter, such as an inline function of
 * the app, does not report the same message again. `undefined` reports
 * nothing, so a component passes a message only when it found a defect.
 * Outside a provider, it throws `E_MISSING_DEFECTS_PROVIDER`.
 */
export function useDefect(message: string | undefined): void {
  const reporter = use(DefectsContext)
  const reportedRef = useRef<string | undefined>(undefined)
  if (!reporter) {
    throw new E_MISSING_DEFECTS_PROVIDER()
  }

  useEffect(() => {
    if (message !== undefined && message !== reportedRef.current) {
      reportedRef.current = message
      reporter({ message })
    }
  }, [message, reporter])
}
