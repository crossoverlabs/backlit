/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { GroupField } from '@backlit/contract'

import { LabelledInput } from './labelled_input.tsx'
import type { FieldInputProps } from '../types.ts'

/**
 * Edits each member of a group under the group's nested form path. Each
 * member is drawn by the labelled input, which applies the member's own
 * conditions. A disabled group disables every member: the group has no
 * control of its own, so its `disabled` reaches the form through theirs.
 */
export function GroupInput({
  field,
  name,
  disabled,
}: FieldInputProps<GroupField>): React.ReactElement {
  return (
    <div className="grid w-full gap-4">
      {field.fields.map((member) => (
        <LabelledInput
          key={member.name}
          field={member}
          name={`${name}.${member.name}`}
          disabled={disabled}
        />
      ))}
    </div>
  )
}
