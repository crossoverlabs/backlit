/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Condition } from '@backlit/contract'

import { useCondition } from '../hooks.ts'

/**
 * Shows its children while a reveal condition holds and nothing while it does
 * not ([[0152]]). The children unmount: their controls leave the form's
 * store and the payload, and a zone among them does not fetch. When the
 * condition holds again, the controls seed from the form's initial values
 * as they did the first time.
 *
 * It must render inside a form. The condition reads the nearest form's
 * store, and a block that carries one outside a form is a protocol defect.
 * Inside a repeater row, `row` is the row's form path and the condition
 * evaluates against that row ([[0147]]).
 */
export function Revealed({
  condition,
  row,
  children,
}: {
  condition: Condition
  row?: string
  children: React.ReactNode
}): React.ReactNode {
  const revealed = useCondition(condition, row)

  return revealed ? children : null
}
