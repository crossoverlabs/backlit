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
 * A number that names a record. It draws as a chip that shows and copies the
 * raw value, such as "104213", with no group separators.
 */
export function IdentifierValue({ value }: { value: unknown }): React.ReactNode {
  if (typeof value !== 'number') {
    return <NumberValue value={null} />
  }

  return <CopyChip value={String(value)} />
}
