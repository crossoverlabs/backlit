/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { TextField, TextFormat } from '@backlit/contract'
import { Input, Textarea } from '@backlit/shadcn-design-system'

import { useBacklit } from '../context.ts'
import type { FieldInputProps } from '../types.ts'

/**
 * The input type each text format edits with ([[0165]]). The format is a
 * statement about the value; this is only which keyboard and browser
 * affordances fit it. An unlisted format edits as plain text.
 */
const INPUT_TYPES: Partial<Record<TextFormat, string>> = {
  email: 'email',
  url: 'url',
  phone: 'tel',
}

/** The input type for a field's format; an absent or unlisted format edits as plain text. */
function inputTypeOf(field: TextField): string {
  return (field.format !== undefined && INPUT_TYPES[field.format]) || 'text'
}

/**
 * The editor of a `markdown` field ([[0165]]): the textarea that owns the
 * value, and beside it a preview of what the textarea holds right now. The
 * preview subscribes to the path the way a condition does ([[0145]]) and
 * draws through the blocks registry's markdown preview ([[0171]]). A host's
 * preview renders inside the form, so it can read the other fields and draw
 * its chrome around the source.
 */
function MarkdownEditor({
  name,
  disabled,
}: Pick<FieldInputProps<TextField>, 'name' | 'disabled'>): React.ReactElement {
  const { register, control } = useFormContext()
  const { blocks } = useBacklit()
  const Preview = blocks['markdown-preview']
  const source = useWatch({ control, name }) as unknown

  return (
    <div className="@container w-full" data-slot="markdown-editor">
      <div className="grid gap-3 @2xl:grid-cols-2">
        <Textarea
          className="[&_textarea]:min-h-64 [&_textarea]:font-mono"
          {...register(name, { disabled })}
        />
        <div
          className="min-h-64 overflow-auto rounded-lg border border-input px-3 py-2"
          data-slot="markdown-preview"
        >
          {Preview && <Preview source={typeof source === 'string' ? source : ''} />}
        </div>
      </div>
    </div>
  )
}

/**
 * Edits a `text` field. The control derives from the format ([[0165]]): a
 * `markdown` field opens the editor with its preview, and every other format
 * picks the input type of a single line, so an email field gets the email
 * keyboard on a phone. The `inputVariant` refines it — `textarea` edits any
 * format, a markdown one included, as raw lines with no preview.
 *
 * The controls are uncontrolled: they register their path with the form, the
 * form's initial values seed them, and the DOM owns them from then on.
 * `disabled` goes to the form with the registration, so the form leaves the
 * value out of the payload ([[0152]]).
 */
export function TextInput({
  field,
  name,
  disabled,
}: FieldInputProps<TextField>): React.ReactElement {
  const { register } = useFormContext()

  if (field.inputVariant === 'textarea') {
    return <Textarea {...register(name, { disabled })} />
  }

  if (field.format === 'markdown') {
    return <MarkdownEditor name={name} disabled={disabled} />
  }

  return <Input type={inputTypeOf(field)} {...register(name, { disabled })} />
}
