/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useEffect, useRef } from 'react'
import { Button } from '@backlit/shadcn-design-system'
import { FormProvider, useForm } from 'react-hook-form'
import type { FormNode, ValidationError } from '@backlit/contract'

import { BacklitNode } from '../node.tsx'
import { isCurrencyFormatValue, isProgressFormatValue, isSelectedOption } from '../utils.ts'
import { useActionSubmission } from '../hooks.ts'
import { FormAlert } from '../elements/form_alert.tsx'
import { FormInitialContext } from '../context.ts'

/**
 * The form state the controls open with: the node's initial values with each
 * display wrapper collapsed to its input value. This includes a selected
 * option, an array of selected options, and a number with a per-record
 * currency or total. Display data stays in `FormInitialContext`; only the input value
 * enters form state. This happens before the form exists because that is when
 * react-hook-form accepts default values.
 */
function toDefaultValues(initial: Record<string, unknown>): Record<string, unknown> {
  const values: Record<string, unknown> = { ...initial }

  for (const [name, value] of Object.entries(values)) {
    if (isCurrencyFormatValue(value) || isProgressFormatValue(value)) {
      values[name] = value.value
      continue
    }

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
type FormRootState = {
  alert: React.ReactNode
  content: React.ReactNode
  isSubmitting: boolean
  reset: () => void
}

/** Runs one protocol form and lets its placement draw the form content and controls. */
export function FormRoot({
  node,
  className,
  children,
}: {
  node: FormNode
  className?: string
  children: (state: FormRootState) => React.ReactNode
}): React.ReactElement {
  const submit = useActionSubmission()
  const form = useForm({
    shouldUnregister: true,
    ...(node.initial !== undefined && { defaultValues: toDefaultValues(node.initial) }),
  })

  /*
   * The form library copies the defaults into its store on the first render
   * only. A refresh of the page or the zone brings a new node with new initial
   * values to this same instance, so the store is reset to them. A value the
   * person is editing is kept: a refetch that the person did not ask for, such
   * as one on window focus, must not take their typing away.
   */
  const lastInitialRef = useRef(node.initial)
  useEffect(() => {
    if (lastInitialRef.current === node.initial) {
      return
    }

    lastInitialRef.current = node.initial
    form.reset(node.initial === undefined ? {} : toDefaultValues(node.initial), {
      keepDirtyValues: true,
    })
  }, [form, node.initial])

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
          className={className}
          noValidate
          // The submit handler of the form library answers with a promise, and
          // the attribute wants nothing back. The promise is dropped here, and
          // the library reports a failure through the form state.
          onSubmit={(event) =>
            void form.handleSubmit(async (payload) => {
              // The payload is what the controls hold; the args the action is
              // addressed with are not among them, so they travel in the
              // address rather than the body ([[0094]]).
              const response = await submit(node.target, payload)

              if (response.kind === 'error') {
                place(response.errors ?? [])
                return
              }

              // The server holds these values now, so no control is dirty
              // against it. A refresh that follows can then put the saved
              // record, as the server normalised it, into every control.
              form.reset(undefined, { keepValues: true })
            })(event)
          }
        >
          {children({
            alert: <FormAlert errors={errors.root} />,
            content: node.slots.content.map((child, index) => {
              // A form's content is fixed per response and blocks carry no id, so
              // the index is a stable key here.
              // eslint-disable-next-line @eslint-react/no-array-index-key
              return <BacklitNode key={index} node={child} />
            }),
            isSubmitting,
            reset: form.reset,
          })}
        </form>
      </FormInitialContext>
    </FormProvider>
  )
}

/** Renders a form block with the standard page layout and controls. */
export function FormBlock({ node }: { node: FormNode }): React.ReactElement {
  return (
    <FormRoot node={node} className="flex flex-col gap-4">
      {({ alert, content, isSubmitting, reset }) => (
        <>
          {alert}
          {content}
          <div className="flex items-center justify-end gap-2">
            {node.clear !== undefined && (
              <Button type="button" variant="outline" onClick={() => reset()}>
                {node.clear.label}
              </Button>
            )}
            <Button loading={isSubmitting} type="submit">
              {node.submit?.label ?? 'Submit'}
            </Button>
          </div>
        </>
      )}
    </FormRoot>
  )
}
