/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Switch } from '@usebacklit/design-system'

import { FormControl } from '../form_control.tsx'

/** Edits a boolean with a switch. */
export function BooleanToggleInput({
  name,
  disabled,
}: {
  name: string
  disabled: boolean
}): React.ReactElement {
  return (
    <FormControl
      name={name}
      disabled={disabled}
      render={(state) => (
        <Switch
          checked={Boolean(state.value)}
          disabled={state.disabled}
          inputRef={state.ref}
          name={state.name}
          onBlur={state.onBlur}
          onCheckedChange={state.onChange}
        />
      )}
    />
  )
}
