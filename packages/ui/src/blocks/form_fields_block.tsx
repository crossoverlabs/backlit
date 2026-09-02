/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Field as FieldNode, FormFieldsNode } from '@backlit/contract'

import { LabelledInput } from '../primitives/labelled_input.tsx'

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
 * Renders fields that submit flat ([[0080]]): one labelled control per field,
 * in the order they arrived, with declared peers sharing a line when there is
 * room. Each field's own conditions are applied by the labelled input.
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
            <LabelledInput
              key={only.name}
              field={only}
              name={only.name}
              role={node.roles?.[only.name] ?? 'input'}
            />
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
                name={field.name}
                role={node.roles?.[field.name] ?? 'input'}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}
