/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { DatalistNode, Field, FieldRole } from '@backlit/contract'

import { isEmptyValue } from '../primitives/helpers.ts'
import { FieldValue } from '../primitives/field_value.tsx'

/**
 * Groups the fields into the lines they are drawn as. A field named in one of
 * the node's peer sets is drawn with the rest of that set, at the position of
 * whichever member comes first; every other field stands alone.
 *
 * A name in a set matching no field is ignored, so a stale name leaves a
 * shorter set rather than an empty column.
 */
function toPeerSets(node: DatalistNode): Field[][] {
  const sets = node.peers ?? []
  const peerSets: Field[][] = []
  const drawn = new Set<string>()

  for (const field of node.fields) {
    if (drawn.has(field.name)) {
      continue
    }

    const peers = sets.find((set) => set.includes(field.name))

    if (!peers) {
      peerSets.push([field])
      drawn.add(field.name)
      continue
    }

    const run = peers
      .map((name) => node.fields.find((candidate) => candidate.name === name))
      .filter((candidate): candidate is Field => candidate !== undefined)

    for (const member of run) {
      drawn.add(member.name)
    }
    peerSets.push(run)
  }

  return peerSets
}

/**
 * Draws a field's name, with the supporting line under it when it has one.
 */
function Label({ field }: { field: Field }): React.ReactElement {
  return (
    // The name keeps its width in a row. The value is what gives way, so a long
    // value wraps inside the list instead of pushing past its edge.
    <dt className="text-muted-foreground @md:shrink-0">
      {field.label}
      {field.description ? (
        <span className="block text-xs opacity-80">{field.description}</span>
      ) : null}
    </dt>
  )
}

/**
 * Draws a field's value, or a dash when there is nothing to show.
 *
 * An empty field keeps its place rather than vanishing, so an empty property
 * reads as empty. In a table an empty cell is explained by the grid around it;
 * here there is nothing to explain it.
 */
function Value({
  field,
  value,
  role,
}: {
  field: Field
  value: unknown
  role: FieldRole
}): React.ReactElement {
  return isEmptyValue(value) ? (
    <span className="text-muted-foreground">&mdash;</span>
  ) : (
    <FieldValue field={field} role={role} value={value} />
  )
}

/** Tells if the value of a field is long text, which needs the full width of the list. */
function isLongText(field: Field): boolean {
  return field.kind === 'text' && field.format === 'markdown'
}

/**
 * Renders a `datalist` node: one record shown through the fields chosen for it.
 *
 * A field on its own is a row reading left to right — its name on one side, its
 * value on the other — which is how a record's details are scanned. Fields the
 * node says are peers share a row instead, and stack their name over their value
 * so the row divides evenly.
 *
 * A Markdown field on its own is long text, and long text does not fit the
 * value side of a row: it would be aligned to the end and would not shrink. It
 * stacks its name over its value at each width, and the value takes the full
 * width from the start edge. The renderer infers this from the format, so the
 * node does not declare it ([[0002]]).
 *
 * Both layouts answer to the width of the list rather than the width of the
 * window, because the same list is a wide band on one page and a narrow column
 * beside another. Given too little room a left-to-right row stacks, which is
 * what stops a long address being wrung out down the right-hand edge.
 *
 * How many peers sit on a line is decided here and never sent. They share the
 * row's width and drop to one column when the space runs out.
 *
 * It draws no surface. A panel is what bounds it, and the panel is where its
 * heading goes.
 *
 * Each value is drawn by looking up its field's selected role and kind.
 */
export function DatalistBlock({ node }: { node: DatalistNode }): React.ReactElement {
  return (
    <dl className="@container flex flex-col divide-y divide-border/60 text-sm">
      {toPeerSets(node).map((run) => {
        const [alone] = run

        if (alone !== undefined && run.length === 1 && isLongText(alone)) {
          return (
            <div className="flex flex-col gap-1 py-3" data-layout="stacked" key={alone.name}>
              <Label field={alone} />
              <dd className="min-w-0 text-foreground">
                <Value
                  field={alone}
                  role={node.roles?.[alone.name] ?? 'display'}
                  value={node.data[alone.name]}
                />
              </dd>
            </div>
          )
        }

        return alone !== undefined && run.length === 1 ? (
          <div
            className="flex flex-col gap-1 py-3 @md:flex-row @md:items-baseline @md:justify-between @md:gap-6"
            data-layout="row"
            key={alone.name}
          >
            <Label field={alone} />
            <dd className="min-w-0 text-foreground @md:text-end">
              <Value
                field={alone}
                role={node.roles?.[alone.name] ?? 'display'}
                value={node.data[alone.name]}
              />
            </dd>
          </div>
        ) : (
          <div
            className="grid gap-x-6 gap-y-3 py-3 [grid-template-columns:repeat(auto-fit,minmax(min(10rem,100%),1fr))]"
            key={run.map((field) => field.name).join('|')}
          >
            {run.map((field) => (
              <div className="flex min-w-0 flex-col gap-1" key={field.name}>
                <Label field={field} />
                <dd className="text-foreground">
                  <Value
                    field={field}
                    role={node.roles?.[field.name] ?? 'display'}
                    value={node.data[field.name]}
                  />
                </dd>
              </div>
            ))}
          </div>
        )
      })}
    </dl>
  )
}
