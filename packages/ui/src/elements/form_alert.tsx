/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { FieldErrors } from 'react-hook-form'
import { Alert, AlertDescription } from '@backlit/design-system'

/**
 * What a refusal said about the submission rather than about any one field —
 * a refinement across two fields, a declined card, anything the server refused
 * for a reason no control owns.
 *
 * It reads whatever sits under react-hook-form's root, which is where the form
 * block puts them and where RHF clears them from on the next submit, so this
 * draws the current answer and holds nothing of its own. Several are drawn as
 * several: a submission can be refused for more than one reason and dropping
 * all but the first would hide work the person still has to do.
 *
 * Nothing is drawn when there is nothing to say, so the form has no reserved
 * gap above it waiting for a failure that may never come.
 */
export function FormAlert({ errors }: { errors: FieldErrors['root'] }): React.ReactElement | null {
  const messages = Object.values(errors ?? {})
    .map((error) => (typeof error === 'object' && error !== null ? error.message : undefined))
    .filter((message): message is string => typeof message === 'string' && message !== '')

  if (messages.length === 0) {
    return null
  }

  return (
    <div className="px-5 pt-4">
      <Alert variant="error">
        <AlertDescription>
          {messages.map((message) => (
            <span key={message}>{message}</span>
          ))}
        </AlertDescription>
      </Alert>
    </div>
  )
}
