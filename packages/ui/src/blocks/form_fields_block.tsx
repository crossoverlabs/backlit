/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Field as FieldNode, FieldRole, FormFieldsNode } from '@backlit/contract'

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

/*
 * The empty defaults are held here rather than written in the parameter list.
 * A default written there is a new value on each render, which a member that
 * compares by identity would read as a change.
 */
const NO_PEERS: string[][] = []
const NO_ROLES: Partial<Record<string, FieldRole>> = {}

/**
 * Draws a run of fields: one labelled control per field, in the order they
 * arrived, with declared peers sharing a line when there is room. It is the
 * layout a field block and a repeater row share. In a row, `row` is the row's
 * form path: each control registers under it, and each field's conditions
 * evaluate against the row ([[0147]]).
 */
export function FormFieldsLayout({
  fields,
  peers = NO_PEERS,
  roles = NO_ROLES,
  row,
}: {
  fields: FieldNode[]
  peers?: string[][]
  roles?: Partial<Record<string, FieldRole>>
  row?: string
}): React.ReactElement {
  const sets = toPeerSets(fields, peers)
  const nameOf = (field: FieldNode) => (row === undefined ? field.name : `${row}.${field.name}`)

  return (
    <>
      {sets.map((run, index) => {
        const [only] = run

        if (run.length === 1 && only !== undefined) {
          return (
            <LabelledInput
              key={only.name}
              field={only}
              name={nameOf(only)}
              role={roles[only.name] ?? 'input'}
              {...(row !== undefined && { row })}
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
                name={nameOf(field)}
                role={roles[field.name] ?? 'input'}
                {...(row !== undefined && { row })}
              />
            ))}
          </div>
        )
      })}
    </>
  )
}

/**
 * Renders fields that submit flat ([[0080]]): each control registers under the
 * field's own name. Each field's own conditions are applied by the labelled
 * input.
 *
 * How it is bounded and titled is the panel's business — fields that want
 * either are put in one, the same as anything else.
 */
export function FormFieldsBlock({ node }: { node: FormFieldsNode }): React.ReactElement {
  return (
    <div className="@container flex flex-col gap-4">
      <FormFieldsLayout
        fields={node.fields}
        {...(node.peers !== undefined && { peers: node.peers })}
        {...(node.roles !== undefined && { roles: node.roles })}
      />
    </div>
  )
}
