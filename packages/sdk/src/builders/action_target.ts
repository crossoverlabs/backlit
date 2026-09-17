/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type {
  ActionDialog,
  ActionPresentation,
  ActionTargetDefinition,
  ActionTargetValue,
  TargetPresentation,
} from '@backlit/contract'

import type { ActionDefinition } from '../action_definition.ts'
import type { RequestContext } from '../request_context.ts'
import { E_ACTION_TARGET_ARGS_MISMATCH } from '../errors.ts'
import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import type {
  FieldBuilderContract,
  DefectReporter,
  FormInitialData,
  GetArgsFor,
  GetFieldBuildersFor,
  ParamNames,
  ReportDefect,
  TargetBuilderContract,
} from '../types.ts'
import { assertTargetArgsAreDefined } from './target_args.ts'
import { FormBuilder } from './form.ts'
import type { FormFieldsBuilder } from './form_fields.ts'

/** The dialog options at the authoring layer. */
export type ActionDialogOptions = ActionDialog & {
  submitLabel?: string
}

/**
 * What an author says about one action placement: the wording the target
 * carries, what the action does to the data ([[0183]]), and the two members
 * that never travel. `skip` leaves the action out for this record, and
 * `disabled` draws it without an address.
 */
export type ActionTargetPresentation = TargetPresentation &
  ActionPresentation & {
    skip?: boolean
    disabled?: boolean
  }

/** The presentation for one placement, or the one it resolves to per record. */
export type ActionTargetPresentationFor<Row> =
  ActionTargetPresentation | ((record: Row) => ActionTargetPresentation)

/**
 * Builds one small action form. The form is always complete and owns its
 * action address. A table hoists its stable form and resolves the other
 * members against each row ([[0155]], [[0156]]).
 */
export class ActionTargetBuilder<
  Input extends Record<string, unknown>,
  Params extends ParamNames,
  Row = unknown,
  HasDialog extends boolean = false,
> implements TargetBuilderContract<Row> {
  #action: { resource: string; name: string; params: Params }
  #form: FormBuilder<Input>
  #args: GetArgsFor<Params> | ((record: Row) => GetArgsFor<Params>) | undefined
  #presentation: ActionTargetPresentationFor<Row> | undefined
  #dialog: ActionDialogOptions | ((record: Row) => ActionDialogOptions) | undefined
  #fields: FormFieldsBuilder | undefined
  #initialData: FormInitialData<Input> | undefined

  /** Adds fixed dialog fields. The method is available only after `setDialog`. */
  readonly setFields: HasDialog extends true
    ? <
        FieldRow = Row,
        const Fields extends readonly GetFieldBuildersFor<Input, FieldRow>[] =
          readonly GetFieldBuildersFor<Input, FieldRow>[],
      >(
        fields: Fields
      ) => ActionTargetBuilder<Input, Params, Row & FieldRow, HasDialog>
    : never

  constructor(
    action: { resource: string; name: string; params: Params },
    args?: GetArgsFor<Params> | ((record: Row) => GetArgsFor<Params>),
    presentation?: ActionTargetPresentationFor<Row>
  ) {
    this.#action = action
    this.#form = new FormBuilder<Input>(action.resource, action.name)
    this.#args = args
    this.#presentation = presentation
    this.setFields = ((fields: readonly FieldBuilderContract<string, unknown, never>[]) => {
      const accepted = fields as unknown as GetFieldBuildersFor<Input>[]
      this.#fields = fields.length === 0 ? undefined : this.#form.fields(...accepted)
      return this
    }) as unknown as ActionTargetBuilder<Input, Params, Row, HasDialog>['setFields']
  }

  /** Sets explicit initial data for a non-row action placement. */
  withInitialData(values: FormInitialData<Input>) {
    this.#initialData = values
    return this
  }

  /** Opens the action form in a client dialog. */
  setDialog<DialogRow = Row>(
    options: ActionDialogOptions | ((record: DialogRow) => ActionDialogOptions)
  ): ActionTargetBuilder<Input, Params, Row & DialogRow, true> {
    this.#dialog = options as ActionDialogOptions | ((record: Row) => ActionDialogOptions)
    return this as unknown as ActionTargetBuilder<Input, Params, Row & DialogRow, true>
  }

  /** Builds the stable action target definition. */
  [TO_NODE](ctx: RequestContext): ActionTargetDefinition {
    const form = this.#form.serialize(
      ctx,
      this.#fields === undefined ? [] : [this.#fields],
      undefined
    )

    return {
      kind: 'action',
      form: {
        kind: 'form',
        target: {
          resource: form.target.resource,
          action: form.target.action,
        },
        slots: { content: form.fields },
      },
    }
  }

  /** Builds the members for one placement or table row. */
  [VALUE_FOR](
    record: Row,
    report: ReportDefect,
    options: {
      ctx: RequestContext
      onDefect: DefectReporter
      requireLabel?: boolean
      repeated?: boolean
    }
  ): ActionTargetValue | undefined {
    const configuredPresentation =
      typeof this.#presentation === 'function' ? this.#presentation(record) : this.#presentation
    const { skip, disabled, ...presentation } = configuredPresentation ?? {}
    if (skip === true) {
      return undefined
    }

    const hasMissingLabel =
      options.requireLabel === true &&
      presentation?.text === undefined &&
      presentation?.icon === undefined

    if (disabled === true) {
      if (hasMissingLabel) {
        return report('the disabled action resolved with no text and no icon to show')
      }
      return { ...presentation, disabled: true }
    }

    const action = this.#action
    const args = typeof this.#args === 'function' ? this.#args(record) : this.#args
    const received = args?.length ?? 0
    if (received !== action.params.length) {
      throw new E_ACTION_TARGET_ARGS_MISMATCH([
        action.resource,
        action.name,
        action.params.length,
        received,
      ])
    }
    assertTargetArgsAreDefined(action.resource, action.name, args)

    if (hasMissingLabel) {
      return report('the action resolved with no text and no icon to show')
    }

    const configuredDialog =
      typeof this.#dialog === 'function' ? this.#dialog(record) : this.#dialog
    const dialog =
      configuredDialog === undefined
        ? undefined
        : {
            title: configuredDialog.title,
            ...(configuredDialog.description !== undefined && {
              description: configuredDialog.description,
            }),
          }

    const target = args === undefined || args.length === 0 ? undefined : { args: args.map(String) }
    const initialData =
      options.repeated === true ? (record as Record<string, unknown>) : this.#initialData
    const initial =
      initialData === undefined
        ? undefined
        : this.#initialFor(initialData, options.ctx, options.onDefect)
    const submit =
      configuredDialog?.submitLabel === undefined
        ? undefined
        : { label: configuredDialog.submitLabel }
    const form =
      target === undefined && initial === undefined && submit === undefined
        ? undefined
        : {
            ...(target !== undefined && { target }),
            ...(initial !== undefined && { initial }),
            ...(submit !== undefined && { submit }),
          }

    return {
      ...presentation,
      ...(dialog !== undefined && { dialog }),
      ...(form !== undefined && { form }),
    }
  }

  /** Gives the form initial data and keeps only values owned by its fields. */
  #initialFor(
    values: Record<string, unknown>,
    ctx: RequestContext,
    onDefect: DefectReporter
  ): Record<string, unknown> | undefined {
    this.#form.onDefect(onDefect)
    const serialized = this.#form.serialize(
      ctx,
      this.#fields === undefined ? [] : [this.#fields],
      values
    )
    const resolved = serialized.initial
    if (resolved === undefined) {
      return undefined
    }

    const initial: Record<string, unknown> = {}
    for (const block of serialized.fields) {
      for (const field of block.fields) {
        const name = field.name
        if (Object.hasOwn(resolved, name)) {
          initial[name] = resolved[name]
        }
      }
    }

    return Object.keys(initial).length === 0 ? undefined : initial
  }
}

/** Creates a small action form target. */
export function submitTo<
  Schema extends StandardSchemaV1<Record<string, unknown>, unknown>,
  Params extends ParamNames,
  Row = unknown,
>(
  action: ActionDefinition<string, string, Schema, Params>,
  ...rest: Params extends readonly []
    ? [
        args?: GetArgsFor<Params> | ((record: Row) => GetArgsFor<Params>),
        presentation?: ActionTargetPresentationFor<Row>,
      ]
    : [
        args: GetArgsFor<Params> | ((record: Row) => GetArgsFor<Params>),
        presentation?: ActionTargetPresentationFor<Row>,
      ]
): ActionTargetBuilder<StandardSchemaV1.InferInput<Schema>, Params, Row> {
  return new ActionTargetBuilder<StandardSchemaV1.InferInput<Schema>, Params, Row>(
    action,
    rest[0] as GetArgsFor<Params> | ((record: Row) => GetArgsFor<Params>) | undefined,
    rest[1]
  )
}
