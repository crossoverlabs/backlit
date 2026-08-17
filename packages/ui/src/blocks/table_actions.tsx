/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { EllipsisIcon } from 'lucide-react'
import type { TableNode, TargetValue } from '@backlit/contract'
import { Button, Menu, MenuItem, MenuPopup, MenuTrigger } from '@backlit/design-system'

import { useBacklit } from '../context.ts'

/**
 * Renders one row's targets as a menu behind a trigger at the row's end.
 *
 * Each entry is a row value merged with the registry member it references
 * ([[0129]]) — the merge is the whole assembly, and it happens here, at
 * render. Only link targets draw for now: a value referencing another
 * target kind is left out until that kind renders.
 *
 * The trigger and the items are controls inside the row, so the row click
 * guard already keeps a click on them from opening the row.
 */
export function TableRowActions({
  targets,
  values,
}: {
  targets: NonNullable<TableNode['targets']>
  values: ({ target: number } & TargetValue)[]
}): React.ReactNode {
  const { navigate, icons } = useBacklit()

  const entries = values.flatMap((value) => {
    const node = targets[value.target]
    return node === undefined || node.kind !== 'link' ? [] : [{ ...node, ...value }]
  })

  if (entries.length === 0) {
    return null
  }

  return (
    <Menu>
      <MenuTrigger render={<Button variant="ghost" size="sm" aria-label="Row actions" />}>
        <EllipsisIcon className="size-4" />
      </MenuTrigger>
      <MenuPopup align="end">
        {entries.map((entry, index) => {
          const Icon = entry.icon === undefined ? undefined : icons[entry.icon]
          const args = ('args' in entry && entry.args !== undefined ? entry.args : []).map(String)

          return (
            <MenuItem
              // The entries are fixed per response and two may share their
              // text, so the index is the stable key here.
              // eslint-disable-next-line @eslint-react/no-array-index-key
              key={index}
              {...(entry.tooltip !== undefined && { title: entry.tooltip })}
              onClick={() =>
                navigate({
                  resource: entry.resource,
                  view: entry.view,
                  ...(args.length > 0 && { args }),
                  ...(entry.mode !== undefined && { mode: entry.mode }),
                })
              }
            >
              {Icon === undefined ? null : <Icon />}
              {entry.text}
            </MenuItem>
          )
        })}
      </MenuPopup>
    </Menu>
  )
}
