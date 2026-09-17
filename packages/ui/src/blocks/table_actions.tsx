/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useRef, useState } from 'react'
import type React from 'react'
import type {
  ActionTarget,
  FormNode,
  TableNode,
  TableRow,
  Target,
  VisitTarget,
} from '@backlit/contract'
import {
  Button,
  DropdownMenu,
  DropdownMenuItem,
  Icon,
  DropdownMenuContent,
  DropdownMenuTrigger,
  useToastManager,
} from '@backlit/shadcn-design-system'

import { useBacklit } from '../context.ts'
import { menuItemVariantFor } from '../action_intent.ts'
import {
  ActionTargetDialog,
  actionFormHasFields,
  actionTargetForRow,
  useFieldlessAction,
} from './action_target.tsx'
import type { DialogActionTarget } from './action_target.tsx'

/** A target the row menu draws. An href never reaches the menu. */
type RowActionEntry = ActionTarget | VisitTarget

/**
 * Joins one row's target values with the registry members they reference
 * ([[0129]]), so each entry is a complete target. A disabled action uses
 * only its presentation and never reads its member. An action's row half
 * folds into its form node with the row as initial data.
 */
export function rowActionsOf(
  targets: NonNullable<TableNode['targets']>,
  values: NonNullable<TableRow['$actions']>,
  row: TableRow
): RowActionEntry[] {
  return values.reduce<RowActionEntry[]>((resolved, indexed) => {
    if ('disabled' in indexed && indexed.disabled) {
      resolved.push({
        kind: 'action',
        ...(indexed.text !== undefined && { text: indexed.text }),
        ...(indexed.icon !== undefined && { icon: indexed.icon }),
        ...(indexed.tooltip !== undefined && { tooltip: indexed.tooltip }),
        disabled: true,
      })
      return resolved
    }

    if (!('target' in indexed)) {
      throw new Error('An enabled row action must reference a target.')
    }

    const node = targets[indexed.target]
    if (node === undefined) {
      throw new Error('A row action references a target that does not exist.')
    }

    if (node.kind === 'link') {
      throw new Error('A row action cannot reference a link target.')
    }

    if (node.kind === 'href') {
      return resolved
    }

    const value = { ...indexed }
    delete (value as { target?: number }).target
    if (node.kind === 'action') {
      resolved.push(actionTargetForRow(node, value, row))
      return resolved
    }

    resolved.push({ ...node, ...value })
    return resolved
  }, [])
}

/**
 * Renders one row's targets as a menu behind a trigger at the row's end.
 * A record row's targets are joined first ([[0129]]); an item's arrive
 * complete ([[0161]]). Both draw here.
 */
export function TableRowActions({
  targets,
  values,
  row,
}: {
  targets: NonNullable<TableNode['targets']>
  values: NonNullable<TableRow['$actions']>
  row: TableRow
}): React.ReactNode {
  return <RowActions targets={rowActionsOf(targets, values, row)} />
}

/**
 * Renders complete targets as a menu behind a trigger at the row's end.
 *
 * Visit targets navigate. Enabled action targets submit directly or open a
 * dialog that contains their complete form. A disabled action draws its
 * presentation only. An href is not drawn.
 *
 * The trigger and the items are controls inside the row, so the row click
 * guard already keeps a click on them from opening the row.
 */
export function RowActions({ targets }: { targets: Target[] }): React.ReactNode {
  const { link: Link, icons } = useBacklit()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [dialog, setDialog] = useState<DialogActionTarget | undefined>()
  const { isSubmitting, submit } = useFieldlessAction()
  const toast = useToastManager()

  const entries = targets.filter((target): target is RowActionEntry => target.kind !== 'href')
  if (entries.length === 0) {
    return null
  }

  const submitDirect = async (entry: ActionTarget & { form: FormNode }): Promise<void> => {
    const errors = await submit(entry.form.target)
    for (const error of errors) {
      toast.add({ description: error.message, type: 'error' })
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button ref={triggerRef} variant="ghost" size="sm" aria-label="Row actions" />}
        >
          <Icon name="more" className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {entries.map((entry, index) => {
            const EntryIcon = entry.icon === undefined ? undefined : icons[entry.icon]
            const label = entry.text ?? entry.tooltip ?? 'Action'

            if (entry.kind === 'action') {
              if (entry.disabled === true) {
                return (
                  <DropdownMenuItem
                    // The entries are fixed per response and can share their text.
                    // eslint-disable-next-line @eslint-react/no-array-index-key
                    key={index}
                    variant={menuItemVariantFor(entry)}
                    disabled
                    aria-label={label}
                    {...(entry.tooltip !== undefined && { title: entry.tooltip })}
                  >
                    {EntryIcon === undefined ? null : <EntryIcon />}
                    {entry.text}
                  </DropdownMenuItem>
                )
              }

              if (entry.dialog === undefined && actionFormHasFields(entry.form)) {
                throw new Error('An action with fields must open a dialog.')
              }

              const activeEntry = { ...entry, form: entry.form }

              return (
                <DropdownMenuItem
                  // The entries are fixed per response and can share their text.
                  // eslint-disable-next-line @eslint-react/no-array-index-key
                  key={index}
                  variant={menuItemVariantFor(entry)}
                  aria-label={label}
                  disabled={isSubmitting}
                  {...(entry.tooltip !== undefined && { title: entry.tooltip })}
                  onClick={(event) => {
                    event.stopPropagation()
                    if (activeEntry.dialog !== undefined) {
                      setDialog(activeEntry as DialogActionTarget)
                    } else {
                      void submitDirect(activeEntry)
                    }
                  }}
                >
                  {EntryIcon === undefined ? null : <EntryIcon />}
                  {entry.text}
                </DropdownMenuItem>
              )
            }

            const args = (entry.args ?? []).map(String)
            return (
              <DropdownMenuItem
                // The entries are fixed per response and can share their text.
                // eslint-disable-next-line @eslint-react/no-array-index-key
                key={index}
                aria-label={label}
                // A visit has an address, so the item draws as a link and the
                // host builds the URL ([[0179]]). The menu still attaches what
                // it needs to that element — the handlers, the ref, the role —
                // and the host passes those on.
                render={
                  <Link
                    resource={entry.resource}
                    view={entry.view}
                    {...(args.length > 0 && { args })}
                    {...(entry.mode !== undefined && { mode: entry.mode })}
                    {...(entry.search !== undefined && { search: entry.search })}
                  />
                }
                // The row under the menu opens on click, so the press stops
                // here; the address is followed by the link itself.
                onClick={(event) => event.stopPropagation()}
              >
                {EntryIcon === undefined ? null : <EntryIcon />}
                {entry.text}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {dialog === undefined ? null : (
        <ActionTargetDialog
          target={dialog}
          open
          onOpenChange={(open) => {
            if (!open) {
              setDialog(undefined)
            }
          }}
          restoreFocus={() => triggerRef.current?.focus()}
        />
      )}
    </>
  )
}
