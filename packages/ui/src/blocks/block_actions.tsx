/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Target, VisitTarget } from '@backlit/contract'
import { buttonVariants, cn } from '@backlit/shadcn-design-system'

import { useBacklit } from '../context.ts'
import { buttonVariantFor } from '../action_intent.ts'
import { ActionTargetButton } from './action_target.tsx'

/**
 * Renders a block's action bar: the panel's or section's `actions`, each one
 * a complete visit or action target ([[0156]], [[0157]]). The
 * entries arrive resolved — address and presentation together — so nothing
 * is assembled here.
 *
 * A visit draws as a link, because it has an address: the host's link
 * component renders the anchor and the button supplies the look. That is what
 * gives it the middle press, the new tab and the address the pointer reads.
 * An action draws as a button, because it posts.
 */
export function BlockActions({ actions }: { actions: Target[] }): React.ReactNode {
  const { link: Link, icons } = useBacklit()

  return (
    <div className="flex items-center gap-2">
      {actions.map((entry, index) => {
        if (entry.kind === 'action') {
          return (
            // The entries are fixed per response and can share their text.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <ActionTargetButton key={index} target={entry} />
          )
        }

        if (entry.kind !== 'visit') {
          return null
        }

        const visit: VisitTarget = entry
        const Icon = visit.icon === undefined ? undefined : icons[visit.icon]
        const args = (visit.args ?? []).map(String)

        return (
          // The link is drawn directly and takes the button's look through
          // `buttonVariants`. Rendering it inside `Button` would give the
          // anchor `role="button"`, which is what `nativeButton={false}` is
          // for — a control that is not a link. This one is a link.
          <Link
            // The entries are fixed per response and two may share their
            // text, so the index is the stable key here.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={index}
            // `buttonVariants` gives no theme class, so the link has its own.
            className={cn(
              'bl-action',
              buttonVariants({ variant: buttonVariantFor(visit), size: 'sm' })
            )}
            resource={visit.resource}
            view={visit.view}
            {...(args.length > 0 && { args })}
            {...(visit.mode !== undefined && { mode: visit.mode })}
            {...(visit.search !== undefined && { search: visit.search })}
          >
            {Icon === undefined ? null : <Icon className="size-4" />}
            {visit.text}
          </Link>
        )
      })}
    </div>
  )
}
