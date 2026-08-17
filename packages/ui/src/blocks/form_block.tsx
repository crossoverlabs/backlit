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
import type { FormNode, ValidationError } from '@backlit/contract'

import { BacklitNode } from '../node.tsx'
import { isSelectedOption } from '../utils.ts'
import { useActionResponse } from '../hooks.ts'
import { FormAlert } from '../elements/form_alert.tsx'
import { FormInitialContext, useBacklit, useSurface } from '../context.ts'

/**
 * The form state the controls open with: the node's initial values with
 * every selected option collapsed to its value half — one, or each member
 * of an array of them. The label half is display material and never enters
 * form state; the control that owns it reads it back through
 * `FormInitialContext`. It is the split a native select has always made:
 * value into the form, text onto the control — done here, before the form
 * exists, because that is the one moment react-hook-form takes values
 * without a fight.
 */
function toDefaultValues(initial: Record<string, unknown>): Record<string, unknown> {
  const values: Record<string, unknown> = { ...initial }

  for (const [name, value] of Object.entries(values)) {
    if (isSelectedOption(value)) {
      values[name] = value.value
      continue
    }

    if (Array.isArray(value) && value.length > 0 && value.every(isSelectedOption)) {
      values[name] = value.map((member) => member.value)
    }
  }

  return values
}

/**
 * Renders a form node: the block a payload is scoped to ([[0080]]).
 *
 * The form's state is the DOM's. Controls are uncontrolled — `initial` seeds
 * them through the form's default values and the browser owns them after that
 * — with react-hook-form holding the refs and the bookkeeping on top. Its
 * provider is what every input primitive registers against, and
 * `shouldUnregister` is on so a control that leaves the document takes its
 * value with it, which is what zone invalidation will lean on ([[0082]]).
 *
 * Submitting sends the payload to the target action and processes its response.
 * A validation error path is the control name. This lets the renderer place the
 * message without a map. An error without a path applies to the full payload
 * and appears at the start of the form.
 *
 * A success response is drawn the same way: whatever the action said is
 * shown, and the one thing its kind asks of the screen — go somewhere, fetch
 * again — is done ([[0092]]). A success response with no instruction keeps the
 * current view.
 *
 * The submit and clear controls are the renderer's to draw ([[0059]]): the
 * node only carries their wording. Clearing puts the controls back to the
 * initial values on the client; nothing travels.
 */
export function FormBlock({ node }: { node: FormNode }): React.ReactElement {
  const { client } = useBacklit()
  const mode = useSurface()
  const applyResponse = useActionResponse()
  const form = useForm({
    shouldUnregister: true,
    ...(node.initial !== undefined && { defaultValues: toDefaultValues(node.initial) }),
  })

  const { errors, isSubmitting } = form.formState

  /**
   * Places validation errors. A path names a control and the message is
   * set against it; the rest are the form's own, kept under the root RHF
   * reserves for exactly this and numbered so several survive rather than
   * overwrite one another. Nothing is cleared here — RHF drops both on the
   * next submit.
   */
  function place(errors_: ValidationError[]): void {
    let unplaced = 0

    for (const error of errors_) {
      if (error.path === undefined) {
        form.setError(`root.${unplaced}`, { type: 'server', message: error.message })
        unplaced += 1
        continue
      }

      form.setError(error.path, { type: 'server', message: error.message })
    }

    // Whatever the person fixes first should be what the screen was already
    // showing them, so the earliest control carrying a message takes focus.
    const [first] = errors_.filter((error) => error.path !== undefined)
    if (first?.path !== undefined) {
      form.setFocus(first.path)
    }
  }

  return (
    <FormProvider {...form}>
      <FormInitialContext value={node.initial}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handleSubmit(async (payload) => {
            // The payload is what the controls hold; the args the action is
            // addressed with are not among them, so they travel in the address
            // rather than the body ([[0094]]).
            const response =
              mode === 'page'
                ? await client.runAction(
                    node.target.resource,
                    node.target.action,
                    payload,
                    node.target.args
                  )
                : await client.runAction(
                    node.target.resource,
                    node.target.action,
                    payload,
                    node.target.args,
                    { mode }
                  )

            if (response.kind === 'error') {
              place(response.errors ?? [])
              return
            }

            applyResponse(response)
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
      </FormInitialContext>
    </FormProvider>
  )
}
