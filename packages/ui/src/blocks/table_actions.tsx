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
import { EllipsisIcon } from 'lucide-react'
import type {
  ActionTarget,
  ActionTargetValue,
  FormNode,
  TableNode,
  TableRow,
  VisitTarget,
} from '@backlit/contract'
import {
  Button,
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger,
  useToastManager,
} from '@backlit/design-system'

import { useBacklit } from '../context.ts'
import {
  ActionTargetDialog,
  actionFormHasFields,
  actionTargetForRow,
  useFieldlessAction,
} from './action_target.tsx'
import type { DialogActionTarget } from './action_target.tsx'

type RowActionEntry = ActionTarget | VisitTarget

/**
 * Renders one row's targets as a menu behind a trigger at the row's end.
 *
 * Each enabled entry is a row value merged with the registry member it
 * references ([[0129]]). Visit targets navigate. Enabled action targets
 * submit directly or open a dialog that contains their complete form. A
 * disabled action uses only its presentation and does not build either.
 *
 * The trigger and the items are controls inside the row, so the row click
 * guard already keeps a click on them from opening the row.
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
  const { navigate, icons } = useBacklit()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [dialog, setDialog] = useState<DialogActionTarget | undefined>()
  const { isSubmitting, submit } = useFieldlessAction()
  const toast = useToastManager()

  const entries = values.reduce<RowActionEntry[]>((resolved, indexed) => {
    if ('disabled' in indexed && indexed.disabled === true) {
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
      resolved.push(
        actionTargetForRow(node, value as ActionTargetValue & { disabled?: false }, row)
      )
      return resolved
    }

    if (node.kind === 'visit') {
      resolved.push({ ...node, ...value } as VisitTarget)
    }
    return resolved
  }, [])

  if (entries.length === 0) {
    return null
  }

  const submitDirect = async (entry: ActionTarget & { form: FormNode }): Promise<void> => {
    const errors = await submit(entry.form.target)
    for (const error of errors) {
      toast.add({ description: error.message, type: 'danger' })
    }
  }

  return (
    <>
      <Menu>
        <MenuTrigger
          render={<Button ref={triggerRef} variant="ghost" size="sm" aria-label="Row actions" />}
        >
          <EllipsisIcon className="size-4" />
        </MenuTrigger>
        <MenuPopup align="end">
          {entries.map((entry, index) => {
            const Icon = entry.icon === undefined ? undefined : icons[entry.icon]
            const label = entry.text ?? entry.tooltip ?? 'Action'

            if (entry.kind === 'action') {
              if (entry.disabled === true) {
                return (
                  <MenuItem
                    // The entries are fixed per response and can share their text.
                    // eslint-disable-next-line @eslint-react/no-array-index-key
                    key={index}
                    disabled
                    aria-label={label}
                    {...(entry.tooltip !== undefined && { title: entry.tooltip })}
                  >
                    {Icon === undefined ? null : <Icon />}
                    {entry.text}
                  </MenuItem>
                )
              }

              if (entry.form === undefined) {
                throw new Error('An enabled action target must contain a form.')
              }

              if (entry.dialog === undefined && actionFormHasFields(entry.form)) {
                throw new Error('An action with fields must open a dialog.')
              }

              const activeEntry = { ...entry, form: entry.form }

              return (
                <MenuItem
                  // The entries are fixed per response and can share their text.
                  // eslint-disable-next-line @eslint-react/no-array-index-key
                  key={index}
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
                  {Icon === undefined ? null : <Icon />}
                  {entry.text}
                </MenuItem>
              )
            }

            const args = (entry.args ?? []).map(String)
            return (
              <MenuItem
                // The entries are fixed per response and can share their text.
                // eslint-disable-next-line @eslint-react/no-array-index-key
                key={index}
                aria-label={label}
                {...(entry.tooltip !== undefined && { title: entry.tooltip })}
                onClick={(event) => {
                  event.stopPropagation()
                  navigate({
                    resource: entry.resource,
                    view: entry.view,
                    ...(args.length > 0 && { args }),
                    ...(entry.mode !== undefined && { mode: entry.mode }),
                  })
                }}
              >
                {Icon === undefined ? null : <Icon />}
                {entry.text}
              </MenuItem>
            )
          })}
        </MenuPopup>
      </Menu>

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
