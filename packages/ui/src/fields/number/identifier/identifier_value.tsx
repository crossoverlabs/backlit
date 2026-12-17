/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { CopyChip, NumberValue } from '@usebacklit/design-system'

/**
 * Display an ID without grouping separators. The chip includes the prefix, as in
 * "#104213", but copies the value without the prefix.
 */
export function IdentifierValue({
  value,
  prefix,
}: {
  value: unknown
  prefix?: string | undefined
}): React.ReactNode {
  if (typeof value !== 'number') {
    return <NumberValue value={null} />
  }

  return <CopyChip value={String(value)} prefix={prefix} />
}
