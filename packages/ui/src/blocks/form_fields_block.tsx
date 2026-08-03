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
import type { Field as FieldNode, FormFieldsNode } from '@backlit/contract'
import { Field, FieldDescription, FieldError, FieldLabel } from '@backlit/design-system'

import { FieldInput } from '../primitives/field_input.tsx'

/**
 * Groups the fields into the runs they are drawn in: every set of peers named
 * by the node's rows becomes one run, kept in the position of whichever member
 * comes first; every other field is a run of one.
 *
 * The same statement a datalist's rows make, read the same way — a name in a
 * set matching no field is ignored, so a stale name leaves a shorter row
 * rather than an empty column.
 */
function toRuns(fields: FieldNode[], sets: string[][]): FieldNode[][] {
  const runs: FieldNode[][] = []
  const drawn = new Set<string>()

  for (const field of fields) {
    if (drawn.has(field.key)) {
      continue
    }

    const peers = sets.find((set) => set.includes(field.key))

    if (!peers) {
      runs.push([field])
      drawn.add(field.key)
      continue
    }

    const run = peers
      .map((key) => fields.find((candidate) => candidate.key === key))
      .filter((candidate): candidate is FieldNode => candidate !== undefined)

    for (const member of run) {
      drawn.add(member.key)
    }
    runs.push(run)
  }

  return runs
}

/**
 * One field with its chrome: the label above the control, the supporting line
 * under it, and whatever a refusal said about it. The wrapper is the design
 * system's field, whose context is what associates the label with whatever
 * control the registry renders — no ids are minted here.
 *
 * The message is read from the form's own error state under the field's key,
 * which is the name the control registered with and the path an issue carries,
 * so nothing translates between the two. Marking the wrapper invalid is what
 * puts the control in its error state and tells assistive technology, so both
 * follow from one fact rather than being set twice.
 *
 * A field with a message shows it in place of its supporting line: the two say
 * different things about the same control and stacking them buries the one
 * that has to be acted on.
 */
function LabelledInput({ field }: { field: FieldNode }): React.ReactElement {
  const { errors } = useFormState({ name: field.key })
  const error = get(errors, field.key) as FieldErrorState | undefined
  const message = typeof error?.message === 'string' ? error.message : undefined

  return (
    <Field className="w-full gap-1.5" invalid={message !== undefined}>
      {field.label !== '' && <FieldLabel>{field.label}</FieldLabel>}
      <FieldInput field={field} name={field.key} />
      {message !== undefined && <FieldError match>{message}</FieldError>}
      {message === undefined && field.description !== undefined && (
        <FieldDescription>{field.description}</FieldDescription>
      )}
    </Field>
  )
}

/**
 * Renders a run of fields that submit flat ([[0080]]): one labelled control
 * per field, in the order they arrived, with peers named by `rows` sharing a
 * line when there is room.
 *
 * It draws no surface and no heading of its own — a run of fields that wants
 * either is put in a panel, the same as anything else.
 */
export function FormFieldsBlock({ node }: { node: FormFieldsNode }): React.ReactElement {
  const runs = toRuns(node.fields, node.rows ?? [])

  return (
    <div className="@container flex flex-col gap-4 px-5 py-4">
      {runs.map((run, index) => {
        const [only] = run

        // Runs are fixed per response and carry no id, so the index is a
        // stable key here.
        if (run.length === 1 && only !== undefined) {
          // eslint-disable-next-line @eslint-react/no-array-index-key
          return <LabelledInput key={index} field={only} />
        }

        return (
          <div
            className="grid gap-x-6 gap-y-4 [grid-template-columns:repeat(auto-fit,minmax(min(12rem,100%),1fr))]"
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={index}
          >
            {run.map((field) => (
              <LabelledInput key={field.key} field={field} />
            ))}
          </div>
        )
      })}
    </div>
  )
}
