/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { get, useFormState } from 'react-hook-form'
import type { FieldError as FieldErrorState } from 'react-hook-form'
import type { GroupField } from '@backlit/contract'
import { Field, FieldDescription, FieldError, FieldLabel } from '@backlit/design-system'

import { FieldInput } from './field_input.tsx'
import type { FieldInputProps } from '../types.ts'

/** Edits each member of a group under the group's nested form path. */
export function GroupInput({ field, name }: FieldInputProps<GroupField>): React.ReactElement {
  const { errors } = useFormState({ name })

  return (
    <div className="grid w-full gap-4">
      {field.fields.map((member) => {
        const path = `${name}.${member.name}`
        const error = get(errors, path) as FieldErrorState | undefined
        const message = typeof error?.message === 'string' ? error.message : undefined

        return (
          <Field key={member.name} className="w-full gap-1.5" invalid={message !== undefined}>
            {member.label !== '' && <FieldLabel>{member.label}</FieldLabel>}
            <FieldInput field={member} name={path} />
            {message !== undefined && <FieldError match>{message}</FieldError>}
            {message === undefined && member.description !== undefined && (
              <FieldDescription>{member.description}</FieldDescription>
            )}
          </Field>
        )
      })}
    </div>
  )
}
