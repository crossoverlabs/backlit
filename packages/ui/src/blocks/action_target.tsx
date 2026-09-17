/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useCallback, useRef, useState } from 'react'
import type React from 'react'
import type {
  ActionDialog,
  ActionTarget,
  ActionTargetDefinition,
  ActionTargetValue,
  FormNode,
  ValidationError,
  TableRow,
} from '@backlit/contract'
import {
  Button,
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@backlit/shadcn-design-system'

import { DialogCloseContext, SurfaceContext, useBacklit } from '../context.ts'
import { buttonVariantFor } from '../action_intent.ts'
import { useActionSubmission } from '../hooks.ts'
import { ValidationAlert } from '../elements/form_alert.tsx'
import { FormRoot } from './form_block.tsx'

export type DialogActionTarget = ActionTarget & {
  dialog: ActionDialog
  form: NonNullable<ActionTarget['form']>
}

/** Whether an action form has controls that need RHF and a DOM form. */
export function actionFormHasFields(form: FormNode): boolean {
  return form.slots.content.length > 0
}

/**
 * The variant for the confirm control of an action dialog ([[0183]]).
 *
 * The control inherits the intent of the action that opened the dialog, so a
 * destructive action is declared destructive once and the confirmation is red
 * without the author repeating it. It is also primary by default, because the
 * confirm control is the action the dialog exists for. The form's own `submit`
 * overrides either one.
 */
function submitVariantFor(target: DialogActionTarget) {
  const intent = target.form.submit?.intent ?? target.intent

  return buttonVariantFor({
    ...(intent !== undefined && { intent }),
    primary: target.form.submit?.primary ?? true,
  })
}

type FieldlessActionState = {
  errors: ValidationError[]
  isSubmitting: boolean
  submit: (target: FormNode['target']) => Promise<ValidationError[]>
}

/** Runs an action whose payload is always empty, without RHF or a DOM form. */
export function useFieldlessAction(): FieldlessActionState {
  const runAction = useActionSubmission()
  const submittingRef = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<ValidationError[]>([])

  const submit = useCallback(
    async (target: FormNode['target']): Promise<ValidationError[]> => {
      if (submittingRef.current) {
        return []
      }

      submittingRef.current = true
      setIsSubmitting(true)
      setErrors([])

      try {
        const response = await runAction(target, {})
        const responseErrors = response.kind === 'error' ? (response.errors ?? []) : []
        setErrors(responseErrors)
        return responseErrors
      } finally {
        submittingRef.current = false
        setIsSubmitting(false)
      }
    },
    [runAction]
  )

  return { errors, isSubmitting, submit }
}

/** Combines a stable table action with its row members and current row data. */
export function actionTargetForRow(
  definition: ActionTargetDefinition,
  value: ActionTargetValue & { disabled?: false },
  row: TableRow
): ActionTarget & { form: NonNullable<ActionTarget['form']> } {
  const { form: formValue, ...presentation } = value
  const initial = { ...row, ...formValue?.initial }
  delete initial.$actions
  delete initial.$click

  return {
    ...definition,
    ...presentation,
    form: {
      kind: 'form',
      target: {
        ...definition.form.target,
        ...formValue?.target,
      },
      initial,
      ...(definition.form.submit !== undefined && { submit: definition.form.submit }),
      ...(definition.form.clear !== undefined && { clear: definition.form.clear }),
      slots: definition.form.slots,
      ...(formValue?.submit !== undefined && { submit: formValue.submit }),
    },
  }
}

function ActionLabel({ target }: { target: ActionTarget }): React.ReactNode {
  const { icons } = useBacklit()
  const Icon = target.icon === undefined ? undefined : icons[target.icon]

  return (
    <>
      {Icon === undefined ? null : <Icon className="size-4" />}
      {target.text}
    </>
  )
}

/** Draws the title and description shared by both dialog action forms. */
function ActionDialogHeading({ target }: { target: DialogActionTarget }): React.ReactElement {
  return (
    <DialogHeader>
      <DialogTitle>{target.dialog.title}</DialogTitle>
      {target.dialog.description !== undefined ? (
        <DialogDescription>{target.dialog.description}</DialogDescription>
      ) : null}
    </DialogHeader>
  )
}

/** Draws a fieldless confirmation and submits it without RHF or a DOM form. */
function FieldlessActionDialog({ target }: { target: DialogActionTarget }): React.ReactElement {
  const { errors, isSubmitting, submit } = useFieldlessAction()

  return (
    <>
      <ValidationAlert messages={errors.map((error) => error.message)} />
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button
          variant={submitVariantFor(target)}
          loading={isSubmitting}
          onClick={() => void submit(target.form.target)}
        >
          {target.form.submit?.label ?? 'Submit'}
        </Button>
      </DialogFooter>
    </>
  )
}

/** Draws the contents shared by controlled and trigger-owned action dialogs. */
function ActionDialogContent({
  target,
  onClose,
}: {
  target: DialogActionTarget
  onClose: () => void
}): React.ReactElement {
  return (
    <div className="contents" onClick={(event) => event.stopPropagation()}>
      <SurfaceContext value="modal">
        <DialogCloseContext value={onClose}>
          <DialogContent>
            <ActionDialogHeading target={target} />
            {actionFormHasFields(target.form) ? (
              <FormRoot node={target.form} className="flex min-h-0 flex-col">
                {({ alert, content, isSubmitting }) => (
                  <>
                    <div className="flex flex-col gap-4">
                      {alert}
                      {content}
                    </div>
                    <DialogFooter>
                      <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
                      <Button
                        variant={submitVariantFor(target)}
                        loading={isSubmitting}
                        type="submit"
                      >
                        {target.form.submit?.label ?? 'Submit'}
                      </Button>
                    </DialogFooter>
                  </>
                )}
              </FormRoot>
            ) : (
              <FieldlessActionDialog target={target} />
            )}
          </DialogContent>
        </DialogCloseContext>
      </SurfaceContext>
    </div>
  )
}

/** Draws a controlled action dialog for a table row. */
export function ActionTargetDialog({
  target,
  open,
  onOpenChange,
  restoreFocus,
}: {
  target: DialogActionTarget
  open: boolean
  onOpenChange: (open: boolean) => void
  restoreFocus?: () => void
}): React.ReactElement {
  const close = () => {
    onOpenChange(false)
    restoreFocus?.()
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <ActionDialogContent target={target} onClose={close} />
    </Dialog>
  )
}

/** Draws one direct fieldless action control. */
function FieldlessActionButton({
  target,
}: {
  target: ActionTarget & { form: FormNode }
}): React.ReactElement {
  const { errors, isSubmitting, submit } = useFieldlessAction()
  const label = target.text ?? target.tooltip ?? 'Action'

  return (
    <div className="inline-flex flex-col gap-2">
      <ValidationAlert messages={errors.map((error) => error.message)} />
      <Button
        variant={buttonVariantFor(target)}
        size="sm"
        loading={isSubmitting}
        aria-label={label}
        {...(target.tooltip !== undefined && { title: target.tooltip })}
        onClick={() => void submit(target.form.target)}
      >
        <ActionLabel target={target} />
      </Button>
    </div>
  )
}

/** Draws one complete action target in a block action bar. */
export function ActionTargetButton({ target }: { target: ActionTarget }): React.ReactElement {
  const [open, setOpen] = useState(false)
  const label = target.text ?? target.tooltip ?? 'Action'

  if (target.disabled === true) {
    return (
      <Button
        variant={buttonVariantFor(target)}
        size="sm"
        disabled
        aria-label={label}
        {...(target.tooltip !== undefined && { title: target.tooltip })}
      >
        <ActionLabel target={target} />
      </Button>
    )
  }

  if (target.dialog !== undefined) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={
            <Button
              variant={buttonVariantFor(target)}
              size="sm"
              aria-label={label}
              {...(target.tooltip !== undefined && { title: target.tooltip })}
            />
          }
        >
          <ActionLabel target={target} />
        </DialogTrigger>
        <ActionDialogContent
          target={{ ...target, dialog: target.dialog, form: target.form }}
          onClose={() => setOpen(false)}
        />
      </Dialog>
    )
  }

  if (actionFormHasFields(target.form)) {
    throw new Error('An action with fields must open a dialog.')
  }

  return <FieldlessActionButton target={{ ...target, form: target.form }} />
}
