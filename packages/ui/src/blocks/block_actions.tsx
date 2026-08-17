/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { LinkTarget } from '@backlit/contract'
import { Button } from '@backlit/design-system'

import { useBacklit } from '../context.ts'

/**
 * Renders a block's action bar: the panel's or section's `actions`, each one
 * a complete link target ([[0128]]) drawn as a button that navigates. The
 * entries arrive resolved — address and presentation together — so nothing
 * is assembled here.
 */
export function BlockActions({ actions }: { actions: LinkTarget[] }): React.ReactNode {
  const { navigate, icons } = useBacklit()

  return (
    <div className="flex items-center gap-2">
      {actions.map((entry, index) => {
        const Icon = entry.icon === undefined ? undefined : icons[entry.icon]
        const args = (entry.args ?? []).map(String)

        return (
          <Button
            // The entries are fixed per response and two may share their
            // text, so the index is the stable key here.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={index}
            variant="outline"
            size="sm"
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
            {Icon === undefined ? null : <Icon className="size-4" />}
            {entry.text}
          </Button>
        )
      })}
    </div>
  )
}
