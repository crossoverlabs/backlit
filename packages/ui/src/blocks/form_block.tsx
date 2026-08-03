/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Button } from '@backlit/design-system'
import { FormProvider, useForm } from 'react-hook-form'
import type { ActionIssue, FormNode } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { BacklitNode } from '../node.tsx'
import { useActionResult } from '../hooks.ts'
import { FormAlert } from '../elements/form_alert.tsx'

/**
 * Renders a form node: the boundary submission is scoped to ([[0080]]).
 *
 * The form's state is the DOM's. Controls are uncontrolled — `initial` seeds
 * them through the form's default values and the browser owns them after that
 * — with react-hook-form holding the refs and the bookkeeping on top. Its
 * provider is what every input primitive registers against, and
 * `shouldUnregister` is on so a control that leaves the document takes its
 * value with it, which is what zone invalidation will lean on ([[0082]]).
 *
 * Submitting sends the draft to the action the node names and draws whatever
 * comes back. A refusal is an ordinary answer — the payload was judged, not
 * lost — and its issues are placed by their paths: a path is the name the
 * control registered under, so the message reaches its field without anything
 * being mapped. An issue that names no path is about the submission itself and
 * goes to the form's head, which is the only place a cross-field refinement or
 * a declined card can be read.
 *
 * A success is drawn the same way: whatever the action said is shown, and the
 * one thing it asked the screen to do — go somewhere, fetch again — is done
 * ([[0092]]). A form that submits to an action which answers with neither
 * simply stays where it is.
 *
 * The submit and clear controls are the renderer's chrome ([[0059]]): the node
 * only carries their wording. Clearing puts the draft back to the initial
 * values on the client; nothing travels.
 */
export function FormBlock({ node }: { node: FormNode }): React.ReactElement {
  const { client } = useBacklit()
  const applyResult = useActionResult()
  const form = useForm({
    shouldUnregister: true,
    ...(node.initial !== undefined && { defaultValues: node.initial }),
  })

  const { errors, isSubmitting } = form.formState

  /**
   * Places one refusal's issues. A path names a control and the message is set
   * against it; the rest are the form's own, kept under the root RHF reserves
   * for exactly this and numbered so several survive rather than overwrite one
   * another. Nothing is cleared here — RHF drops both on the next submit.
   */
  function place(issues: ActionIssue[]): void {
    let unplaced = 0

    for (const issue of issues) {
      if (issue.path === undefined) {
        form.setError(`root.${unplaced}`, { type: 'server', message: issue.message })
        unplaced += 1
        continue
      }

      form.setError(issue.path, { type: 'server', message: issue.message })
    }

    // Whatever the person fixes first should be what the screen was already
    // showing them, so the earliest control carrying a message takes focus.
    const [first] = issues.filter((issue) => issue.path !== undefined)
    if (first?.path !== undefined) {
      form.setFocus(first.path)
    }
  }

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={form.handleSubmit(async (draft) => {
          // The draft is what the controls hold; the row this form edits is not
          // one of them, so it travels beside the payload rather than in it
          // ([[0093]]).
          const result = await client.runAction(node.resource, node.action, draft, node.rowId)

          if (!result.ok) {
            place(result.issues)
            return
          }

          applyResult(result)
        })}
      >
        <FormAlert errors={errors.root} />

        {node.slots.content.map((child, index) => {
          // A form's content is fixed per response and blocks carry no id, so
          // the index is a stable key here.
          // eslint-disable-next-line @eslint-react/no-array-index-key
          return <BacklitNode key={index} node={child} />
        })}

        <div className="flex items-center justify-end gap-2">
          {node.clear !== undefined && (
            <Button type="button" variant="outline" onClick={() => form.reset()}>
              {node.clear.label}
            </Button>
          )}
          <Button disabled={isSubmitting} type="submit">
            {node.submit?.label ?? 'Submit'}
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
