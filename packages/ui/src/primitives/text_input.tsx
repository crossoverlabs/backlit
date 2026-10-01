/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useController, useFormContext, useWatch } from 'react-hook-form'
import type { TextField, TextFormat } from '@backlit/contract'
import { Input, Textarea } from '@backlit/shadcn-design-system'
import { MarkdownEditor as MarkdownEditorControl } from '@backlit/shadcn-design-system/markdown'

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
  secret: 'password',
}

/** The input type for a field's format; an absent or unlisted format edits as plain text. */
function inputTypeOf(field: TextField): string {
  return (field.format !== undefined && INPUT_TYPES[field.format]) || 'text'
}

/**
 * The editor of a `markdown` field ([[0165]]): the markdown editor of the
 * design system, and beside it a preview of what it holds right now. The
 * preview subscribes to the path the way a condition does ([[0145]]) and
 * draws through the blocks registry's markdown preview ([[0171]]). A host's
 * preview renders inside the form, so it can read the other fields and draw
 * its chrome around the source.
 */
function MarkdownEditor({
  field,
  name,
  disabled,
}: Pick<FieldInputProps<TextField>, 'field' | 'name' | 'disabled'>): React.ReactElement {
  const { control } = useFormContext()
  const { blocks } = useBacklit()
  const Preview = blocks['markdown-preview']
  const source = useWatch({ control, name }) as unknown

  /*
   * This one control is controlled, where every other one on this page
   * registers its path and leaves the value to the DOM. The editor of the
   * design system draws a textarea over a preview of the same text, so it has
   * to be told the text to colour it; there is no element to read it back off.
   */
  const { field: bound } = useController({ control, name, disabled })

  return (
    <div className="@container w-full" data-slot="markdown-editor">
      <div className="grid gap-3 @2xl:grid-cols-2">
        {/*
          Every entry of `textareaProps` is written with `setAttribute`, which
          turns any value into a string. So only what belongs on the element as
          an attribute goes here, and `disabled` goes only when it is true: the
          word "undefined" is an attribute like any other, and it would disable
          the control.
        */}
        <MarkdownEditorControl
          aria-label={field.label}
          minHeight="16rem"
          value={typeof bound.value === 'string' ? bound.value : ''}
          onValueChange={bound.onChange}
          textareaProps={{ name: bound.name, ...(disabled && { disabled: '' }) }}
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
 * value out of the payload ([[0152]]). The markdown editor is the exception,
 * because it colours the text it is given and cannot be read back off an
 * element.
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
    return <MarkdownEditor field={field} name={name} disabled={disabled} />
  }

  // An identifier edits in the mono font it displays in ([[0199]]).
  const className = field.format === 'identifier' ? 'font-mono' : undefined

  return <Input type={inputTypeOf(field)} className={className} {...register(name, { disabled })} />
}
