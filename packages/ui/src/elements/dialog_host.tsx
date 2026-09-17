/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogContent,
  DialogTitle,
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetContent,
  SheetTitle,
} from '@backlit/shadcn-design-system'

import { useView } from '../hooks.ts'
import { BacklitViewPage } from '../pages/view_page.tsx'
import { DialogCloseContext, DialogIndexContext, SurfaceContext } from '../context.ts'
import type { DialogRequest } from '../types.ts'

/**
 * The open surface itself: the view fetched and drawn inside the sheet or
 * the dialog its target asked for. The heading is the view's own title and
 * description — the chrome the shell draws for a page is drawn here for
 * the dialog.
 *
 * The view body renders through `BacklitViewPage`, the same component a
 * page uses; the fetch here and the one inside it share a cache entry,
 * since both run under the same surface.
 */
function OpenDialog({
  target,
  onClose,
  children,
}: {
  target: DialogRequest
  onClose: () => void
  /**
   * The next member of the stack, rendered inside this popup so the
   * primitive knows its depth: the parent's `--nested-dialogs` rises, its
   * surface steps back, and escape and backdrop reach the top-most dialog
   * alone.
   */
  children?: React.ReactNode
}): React.ReactElement {
  const query = useView(target.resource, target.view, target.args)
  const node = query.data?.kind === 'success' ? query.data.node : undefined

  const body = (
    <BacklitViewPage
      resource={target.resource}
      view={target.view}
      {...(target.args !== undefined && { args: target.args })}
    />
  )

  const close = (open: boolean) => {
    if (!open) {
      onClose()
    }
  }

  if (target.mode === 'drawer') {
    return (
      <Sheet open onOpenChange={close}>
        <SheetContent className="sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>{node?.title ?? ''}</SheetTitle>
            {node?.description !== undefined ? (
              <SheetDescription>{node.description}</SheetDescription>
            ) : null}
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{body}</div>
          {children}
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open onOpenChange={close}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{node?.title ?? ''}</DialogTitle>
          {node?.description !== undefined ? (
            <DialogDescription>{node.description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {body}
        {children}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Draws one view over the current page ([[0128]]). The host mounts it
 * inside its own router tree, fed from the dialog request its navigation
 * carried in history state — a masked navigation that stayed on the
 * current location, so the page underneath never unmounted and the URL
 * shows the dialog view's own address. `onClose` is the host's way back,
 * ordinarily one step of history.
 *
 * Everything below runs under the dialog's surface: every request from
 * inside carries the mode header, so the server answers for the surface,
 * and an action's success closes the dialog through the same seam.
 */
export function BacklitViewDialog({
  target,
  index = 0,
  onClose,
  children,
}: {
  target: DialogRequest
  /** The dialog's position in the host's stack; the search adapter reads it. */
  index?: number
  onClose: () => void
  children?: React.ReactNode
}): React.ReactElement {
  return (
    <SurfaceContext value={target.mode}>
      <DialogIndexContext value={index}>
        <DialogCloseContext value={onClose}>
          <OpenDialog
            key={`${target.mode}/${target.resource}/${target.view}/${(target.args ?? []).join('/')}`}
            target={target}
            onClose={onClose}
          >
            {children}
          </OpenDialog>
        </DialogCloseContext>
      </DialogIndexContext>
    </SurfaceContext>
  )
}

/**
 * Draws a stack of views open over the current page, each one nested
 * inside the one below it — which is how the primitive learns the depth:
 * a lower drawer steps aside under the one above, and closing intents
 * reach the top-most dialog alone. The host renders this from the stack
 * its navigation carries in history state; `onClose` is one step of
 * history back, which pops the top of the stack, whichever member fired
 * it.
 */
export function BacklitViewDialogs({
  targets,
  onClose,
}: {
  targets: DialogRequest[]
  onClose: () => void
}): React.ReactNode {
  return targets.reduceRight<React.ReactNode>(
    (nested, target, index) => (
      <BacklitViewDialog
        // The stack only grows and shrinks at its end, so the index is a
        // stable key for every member below the top.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        key={index}
        target={target}
        index={index}
        onClose={onClose}
      >
        {nested}
      </BacklitViewDialog>
    ),
    null
  )
}
