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
import type { Condition, Field as FieldNode, FieldRole } from '@backlit/contract'
import { Field, FieldDescription, FieldError, FieldLabel } from '@backlit/design-system'

import { useCondition } from '../hooks.ts'
import { FieldInput } from './field_input.tsx'
import { Revealed } from '../elements/revealed.tsx'

/**
 * The control of a field that carries an enable condition: it evaluates the
 * condition and passes the result to the control as `disabled` ([[0152]]).
 * A control already disabled from above — a member of a disabled group —
 * stays disabled whatever its own condition says. It is its own component so
 * the subscription exists only for a field that has the condition.
 */
function ConditionallyEnabledInput({
  field,
  name,
  role,
  condition,
  disabled,
}: {
  field: FieldNode
  name: string
  role: FieldRole
  condition: Condition
  disabled: boolean
}): React.ReactElement {
  const enabled = useCondition(condition)

  return <FieldInput field={field} name={name} role={role} disabled={disabled || !enabled} />
}

/**
 * The label, the control, and the line under it. The wrapper is the design
 * system's field, whose context associates the label with whatever control
 * the registry renders — no ids are minted here.
 *
 * The message is read from the form's own error state under the control's
 * name, which is what the control registered with and the path an error
 * carries, so nothing translates between the two. Marking the wrapper invalid
 * puts the control in its error state and tells assistive technology, so
 * both follow from one fact.
 *
 * A field with a message shows it in place of its supporting line: the two say
 * different things about the same control and stacking them buries the one
 * that has to be acted on.
 */
function LabelledControl({
  field,
  name,
  role,
  disabled,
}: {
  field: FieldNode
  name: string
  role: FieldRole
  disabled: boolean
}): React.ReactElement {
  const { errors } = useFormState({ name })
  const error = get(errors, name) as FieldErrorState | undefined
  const message = typeof error?.message === 'string' ? error.message : undefined

  return (
    <Field className="w-full gap-1.5" invalid={message !== undefined}>
      {field.label !== '' && <FieldLabel>{field.label}</FieldLabel>}
      {field.enable !== undefined ? (
        <ConditionallyEnabledInput
          field={field}
          name={name}
          role={role}
          condition={field.enable}
          disabled={disabled}
        />
      ) : (
        <FieldInput field={field} name={name} role={role} disabled={disabled} />
      )}
      {message !== undefined && <FieldError match>{message}</FieldError>}
      {message === undefined && field.description !== undefined && (
        <FieldDescription>{field.description}</FieldDescription>
      )}
    </Field>
  )
}

/**
 * One labelled control, the way every field-bearing block draws a field that
 * a person edits. The field's own conditions are applied here and nowhere
 * else ([[0152]]): a reveal condition shows or hides the whole labelled
 * control, and an enable condition disables the control.
 *
 * `name` is the path the control registers with — the field's name at the
 * top of a form, a dotted path inside a group. The role defaults to the input
 * role, which is what a group's members always use. `disabled` is what a
 * parent imposes — a disabled group on its members — and combines with the
 * field's own enable condition.
 */
export function LabelledInput({
  field,
  name,
  role = 'input',
  disabled = false,
}: {
  field: FieldNode
  name: string
  role?: FieldRole
  disabled?: boolean
}): React.ReactElement {
  const control = <LabelledControl field={field} name={name} role={role} disabled={disabled} />

  if (field.reveal === undefined) {
    return control
  }

  return <Revealed condition={field.reveal}>{control}</Revealed>
}
