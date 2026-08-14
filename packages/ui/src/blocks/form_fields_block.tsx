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
import type { Field as FieldNode, FieldRole, FormFieldsNode } from '@backlit/contract'
import { Field, FieldDescription, FieldError, FieldLabel } from '@backlit/design-system'

import { FieldInput } from '../primitives/field_input.tsx'

/**
 * Groups the fields into the lines they are drawn in: every set of peers named
 * by the node becomes one, kept in the position of whichever member comes
 * first; every other field stands alone.
 *
 * The same statement a datalist's peers make, read the same way — a name in a
 * set matching no field is ignored, so a stale name leaves a shorter set
 * rather than an empty column.
 */
function toPeerSets(fields: FieldNode[], sets: string[][]): FieldNode[][] {
  const grouped: FieldNode[][] = []
  const drawn = new Set<string>()

  for (const field of fields) {
    if (drawn.has(field.name)) {
      continue
    }

    const peers = sets.find((set) => set.includes(field.name))

    if (!peers) {
      grouped.push([field])
      drawn.add(field.name)
      continue
    }

    const run = peers
      .map((name) => fields.find((candidate) => candidate.name === name))
      .filter((candidate): candidate is FieldNode => candidate !== undefined)

    for (const member of run) {
      drawn.add(member.name)
    }
    grouped.push(run)
  }

  return grouped
}

/**
 * One labelled control: the label above it, the description under it, and
 * whatever a failure said about it. The wrapper is the design
 * system's field, whose context is what associates the label with whatever
 * control the registry renders — no ids are minted here.
 *
 * The message is read from the form's own error state under the field's name,
 * which is what the control registered with and the path an error carries,
 * so nothing translates between the two. Marking the wrapper invalid is what
 * puts the control in its error state and tells assistive technology, so both
 * follow from one fact rather than being set twice.
 *
 * A field with a message shows it in place of its supporting line: the two say
 * different things about the same control and stacking them buries the one
 * that has to be acted on.
 */
function LabelledInput({ field, role }: { field: FieldNode; role: FieldRole }): React.ReactElement {
  const { errors } = useFormState({ name: field.name })
  const error = get(errors, field.name) as FieldErrorState | undefined
  const message = typeof error?.message === 'string' ? error.message : undefined

  return (
    <Field className="w-full gap-1.5" invalid={message !== undefined}>
      {field.label !== '' && <FieldLabel>{field.label}</FieldLabel>}
      <FieldInput field={field} name={field.name} role={role} />
      {message !== undefined && <FieldError match>{message}</FieldError>}
      {message === undefined && field.description !== undefined && (
        <FieldDescription>{field.description}</FieldDescription>
      )}
    </Field>
  )
}

/**
 * Renders fields that submit flat ([[0080]]): one labelled control per field,
 * in the order they arrived, with declared peers sharing a line when there is
 * room.
 *
 * How it is bounded and titled is the panel's business — fields that want
 * either are put in one, the same as anything else.
 */
export function FormFieldsBlock({ node }: { node: FormFieldsNode }): React.ReactElement {
  const sets = toPeerSets(node.fields, node.peers ?? [])

  return (
    <div className="@container flex flex-col gap-4 px-5 py-4">
      {sets.map((run, index) => {
        const [only] = run

        if (run.length === 1 && only !== undefined) {
          return (
            <LabelledInput key={only.name} field={only} role={node.roles?.[only.name] ?? 'input'} />
          )
        }

        // A peer set is fixed per response and carries no name, so the index is
        // a stable key here.
        return (
          <div
            className="grid gap-x-6 gap-y-4 [grid-template-columns:repeat(auto-fit,minmax(min(12rem,100%),1fr))]"
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={index}
          >
            {run.map((field) => (
              <LabelledInput
                key={field.name}
                field={field}
                role={node.roles?.[field.name] ?? 'input'}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}
