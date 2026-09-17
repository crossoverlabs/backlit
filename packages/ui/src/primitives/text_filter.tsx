/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Icon, InputGroup, InputGroupAddon, InputGroupInput } from '@backlit/shadcn-design-system'
import type { TextFilter } from '@backlit/contract'

import type { FilterControlProps } from '../types.ts'

/**
 * Edits a `text` filter. Typed text is final when the person says so, which
 * is what `onCommit` is for: the bar wires it to write on Enter and on blur,
 * while every keystroke reports through `onValueChange`.
 *
 * The filter's label is the placeholder and the accessible name, and a mark
 * beside it says what the box does. A bar with one filter draws on one line,
 * so the control has to carry its own name rather than take a line above for
 * it.
 */
export function TextFilterControl({
  filter,
  value,
  onValueChange,
  onCommit,
}: FilterControlProps<TextFilter>): React.ReactElement {
  return (
    <InputGroup>
      <InputGroupAddon>
        <Icon name="search" className="text-muted-foreground" />
      </InputGroupAddon>
      <InputGroupInput
        type="text"
        aria-label={filter.label}
        placeholder={filter.label}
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
    </InputGroup>
  )
}
