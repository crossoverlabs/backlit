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
 * Provide a defect reporter to descendant components. The application can
 * log defects, collect them or throw an error.
 */
export function DefectsProvider({
  reporter: onDefect,
  children,
}: {
  reporter: DefectReporter
  children: React.ReactNode
}): React.ReactElement {
  return <DefectsContext value={onDefect}>{children}</DefectsContext>
}

/**
 * After render, report the message through the nearest `DefectsProvider`
 * if it differs from the last message this hook reported. Changing the
 * reporter or passing `undefined` does not reset the last message.
 *
 * Throws `E_MISSING_DEFECTS_PROVIDER` during render outside a provider.
 */
export function useReportDefect(message: string | undefined): void {
  const reporter = use(DefectsContext)
  const lastReportedMessageRef = useRef<string | undefined>(undefined)
  if (!reporter) {
    throw new E_MISSING_DEFECTS_PROVIDER()
  }

  useEffect(() => {
    if (message !== undefined && message !== lastReportedMessageRef.current) {
      lastReportedMessageRef.current = message
      reporter({ message })
    }
  }, [message, reporter])
}
