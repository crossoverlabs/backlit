/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useEffect } from 'react'
import { PlusIcon, Trash2Icon } from 'lucide-react'
import { get, useFieldArray, useFormContext, useFormState } from 'react-hook-form'
import type { FieldError as FieldErrorState } from 'react-hook-form'
import type { FormRepeaterNode } from '@backlit/contract'
import { Button, Card, CardPanel, Field, FieldError } from '@backlit/design-system'

import { FormFieldsLayout } from './form_fields_block.tsx'

/** Empty rows to append: each control reads its own empty value on mount. */
function blankRows(count: number): Record<string, never>[] {
  return Array.from({ length: count }, () => ({}))
}

/**
 * One row: the template drawn under the row's form path — `lines.2` — with
 * the row's title and its remove control above. The path is what each
 * control registers under and what the row's conditions evaluate against
 * ([[0147]]).
 */
function RepeaterRow({
  node,
  index,
  canRemove,
  onRemove,
}: {
  node: FormRepeaterNode
  index: number
  canRemove: boolean
  onRemove: () => void
}): React.ReactElement {
  const row = `${node.name}.${index}`
  const title = `${node.rowTitle ?? 'Row'} ${index + 1}`

  return (
    <Card>
      <CardPanel className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-muted-foreground text-sm">{title}</span>
          <Button
            aria-label={`${node.remove?.label ?? 'Remove'} ${title}`}
            disabled={!canRemove}
            size="sm"
            type="button"
            variant="ghost"
            onClick={onRemove}
          >
            <Trash2Icon className="size-4" />
            {node.remove?.label ?? 'Remove'}
          </Button>
        </div>
        <FormFieldsLayout
          fields={node.fields}
          {...(node.peers !== undefined && { peers: node.peers })}
          {...(node.roles !== undefined && { roles: node.roles })}
          row={row}
        />
      </CardPanel>
    </Card>
  )
}

/**
 * Renders a `form-repeater` node ([[0147]]): the row template once per row,
 * with controls to add and remove rows. Rows are the form's own data —
 * react-hook-form's field array keys them and re-indexes on removal, so a
 * removed row takes its values with it and the rows after it close the gap.
 * Nothing travels when a row is added or removed.
 *
 * The rows the form opens with come from its initial values. When those hold
 * fewer than `limits.min`, empty rows are appended up to it, and again after a
 * clear puts the initial rows back. The add control stops at `limits.max`
 * and the remove control at `limits.min`; the action's schema is what
 * validates the count, so an error it places at the key shows under the rows.
 */
export function FormRepeaterBlock({ node }: { node: FormRepeaterNode }): React.ReactElement {
  const { control } = useFormContext()
  const { fields: rows, append, remove } = useFieldArray({ control, name: node.name })
  const { errors } = useFormState({ name: node.name })
  const error = get(errors, node.name) as FieldErrorState | undefined
  const message = typeof error?.message === 'string' ? error.message : undefined

  const min = node.limits?.min ?? 0
  const max = node.limits?.max

  useEffect(() => {
    if (rows.length < min) {
      append(blankRows(min - rows.length))
    }
  }, [rows.length, min, append])

  return (
    <div className="flex flex-col gap-4 px-5 py-4">
      {rows.map((row, index) => (
        <RepeaterRow
          key={row.id}
          node={node}
          index={index}
          canRemove={rows.length > min}
          onRemove={() => remove(index)}
        />
      ))}
      {message !== undefined && (
        // An error at the key belongs to the rows as a whole, so it sits in a
        // field of its own rather than on any one control.
        <Field invalid>
          <FieldError match>{message}</FieldError>
        </Field>
      )}
      <div>
        <Button
          disabled={max !== undefined && rows.length >= max}
          size="sm"
          type="button"
          variant="outline"
          onClick={() => append(blankRows(1))}
        >
          <PlusIcon className="size-4" />
          {node.add?.label ?? 'Add'}
        </Button>
      </div>
    </div>
  )
}
