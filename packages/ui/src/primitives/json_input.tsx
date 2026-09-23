/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useFormContext } from 'react-hook-form'
import { Textarea } from '@backlit/shadcn-design-system'

import type { FieldInputProps } from '../types.ts'

/**
 * Edits a JSON field as its text, in the mono font ([[0201]]). The initial
 * value arrives pretty-printed. The control is uncontrolled: it registers its
 * path, the DOM owns the text, and the form submits the text as it is. The
 * action schema parses it, so a typing mistake is a validation error of the
 * action and not of the control.
 */
export function JsonInput({ name, disabled }: FieldInputProps): React.ReactElement {
  const { register } = useFormContext()

  return (
    <Textarea className="font-mono text-xs" spellCheck={false} {...register(name, { disabled })} />
  )
}
