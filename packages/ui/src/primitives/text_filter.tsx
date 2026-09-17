/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Input } from '@backlit/shadcn-design-system'
import type { TextFilter } from '@backlit/contract'

import type { FilterControlProps } from '../types.ts'

/**
 * Edits a `text` filter. Typed text is final when the person says so, which
 * is what `onCommit` is for: the bar wires it to write on Enter and on blur,
 * while every keystroke reports through `onValueChange`.
 */
export function TextFilterControl({
  value,
  onValueChange,
  onCommit,
}: FilterControlProps<TextFilter>): React.ReactElement {
  return (
    <Input
      type="text"
      className="w-full"
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => onValueChange(event.target.value)}
      {...(onCommit !== undefined && {
        onBlur: () => onCommit(),
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.key === 'Enter') {
            onCommit()
          }
        },
      })}
    />
  )
}
