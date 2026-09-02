/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Field, FieldRole, FormNode, ZoneNode } from '@backlit/contract'

import { FIELD_FOR, FIELD_NAME, RESOLVE, RESOLVE_FOR, VALUE_FOR } from '../symbols.ts'
import { FormFieldsBuilder } from './form_fields.ts'
import { ConditionComposer, type ConditionBuilder, type Ref } from './condition.ts'
import { GroupFieldBuilder } from './fields/group.ts'
import type { RequestContext } from '../request_context.ts'
import type { ActionDefinition } from '../action_definition.ts'
import { toNodes, toZoneNode } from '../utils.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import type { DataPath, GetValueAtPath, PredicateFor } from '../types/conditions.ts'
import type {
  DefectReporter,
  ParamNames,
  FormInitialData,
  FieldBuilderContract,
  Producer,
  ReportDefect,
  Resolvable,
  GetFieldBuildersFor,
} from '../types.ts'

/**
 * Builds the form node: the block a payload is scoped to ([[0080]]).
 *
 * It is a container in [[0055]]'s sense — a block with an authored slot — so
 * the author composes its inside from the same vocabulary as a page: runs of
 * fields from `fields()`, panels around them, read-only blocks beside them.
 * The form itself only knows which action it submits to.
 *
 * `SchemaInput` is the action's input, carried from `form()` ([[0083]]).
 * It is what `fields()` checks names against and what `withInitialData()` checks
 * keys against, which is the whole of the binding: the schema owns the names,
 * the form references them, and a reference the schema cannot vouch for does
 * not compile.
 *
 * Like every builder holding request data, an instance serves one resolve at
 * a time — it is created inside a view resolver, which runs per request.
 */
export class FormBuilder<
  SchemaInput extends Record<string, unknown>,
> implements Resolvable<FormNode> {
  /** The resource the action this form submits to belongs to. */
  #resource: string

  /** The id of the action this form submits to, unique within that resource. */
  #action: string

  /** What the form holds, in the order it renders. */
  #content: Producer[] = []

  /** The values the form opens with, raw until resolve. */
  #initialData: Record<string, unknown> | undefined

  /** The working copy of the initial data during one resolve. */
  #initialDataBeingRemapped: Record<string, unknown> | undefined

  /** The field builders registered through this form. */
  #fields: Map<string, FieldBuilderContract<string, unknown, never>> = new Map()

  /** What the submit control says. */
  #submit: FormNode['submit']

  /** What the clear control says, when the form offers one. */
  #clear: FormNode['clear']

  /** Where an initial value that could not be converted gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Authors conditions against the action input carried by this form. */
  #conditionsComposer: ConditionComposer<SchemaInput>

  /** Remaps initial data through the fields that reached the form. */
  #remapInitialData = (
    fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
    roles: Partial<Record<string, FieldRole>>
  ) => {
    const input = this.#initialDataBeingRemapped
    if (input === undefined) {
      return
    }

    for (const { builder, node } of fields) {
      if (!Object.hasOwn(input, node.name)) {
        continue
      }

      const raw = input[node.name]
      const report: ReportDefect = (reason) => {
        this.#onDefect({ field: node.name, kind: node.kind, value: raw, reason })
        return undefined
      }

      const value = builder[VALUE_FOR](input as never, node, report, {
        role: roles[node.name] ?? 'input',
      } as never)

      if (value === undefined) {
        delete input[node.name]
      } else {
        input[node.name] = value
      }
    }
  }

  /**
   * Takes the resource and id of the action this form submits to. Use
   * `form()` rather than constructing directly — the factory is
   * what carries the action's input into `SchemaInput`.
   */
  constructor(resource: string, action: string) {
    this.#resource = resource
    this.#action = action
    this.#conditionsComposer = new ConditionComposer<SchemaInput>(this, (defect) =>
      this.#onDefect(defect)
    )
  }

  /** Gives a condition the field builder at its selected path when available. */
  [FIELD_FOR](path: string): FieldBuilderContract<string, unknown, never> | undefined {
    const [name, ...rest] = path.split('.')
    let field = this.#fields.get(name!)

    if (field !== undefined && rest.length > 0) {
      field = field instanceof GroupFieldBuilder ? field[FIELD_FOR](rest.join('.')) : undefined
    }

    return field
  }

  /**
   * Defines a run of fields that submit flat, returning the block to place
   * anywhere in the form's content — directly, inside a panel, wherever the
   * screen wants it. That is why it is its own call rather than a chain: the
   * author places what it returns.
   *
   * Only field names the action's input has will compile ([[0083]]). The
   * check is `fields ⊆ input`, so an input key with no field — a default,
   * something the server injects — is fine. A field that declares its output
   * value — every plain kind does, and a ref does through its lookup's pick
   * ([[0099]]) — must declare the one the input holds at its name; a field
   * that declares none is checked by name alone.
   */
  fields<const Fields extends readonly GetFieldBuildersFor<SchemaInput>[]>(
    ...picked: Fields
  ): FormFieldsBuilder<Fields> {
    for (const field of picked) {
      this.#fields.set(field[FIELD_NAME], field)
    }

    return new FormFieldsBuilder<Fields>([...picked], this.#remapInitialData)
  }

  /** Starts a predicate with one typed current-form-data path. */
  when<const Path extends DataPath<SchemaInput>>(
    path: Path
  ): PredicateFor<SchemaInput, GetValueAtPath<SchemaInput, Path>> {
    return this.#conditionsComposer.when(path)
  }

  /** Creates a typed right-side current-form-data path operand. */
  ref<const Path extends DataPath<SchemaInput>>(
    path: Path
  ): Ref<SchemaInput, NonNullable<GetValueAtPath<SchemaInput, Path>>> {
    return this.#conditionsComposer.ref(path)
  }

  /** Creates a recursive all group with at least one condition. */
  all(
    first: ConditionBuilder<SchemaInput>,
    ...rest: ConditionBuilder<SchemaInput>[]
  ): ConditionBuilder<SchemaInput> {
    return this.#conditionsComposer.all(first, ...rest)
  }

  /** Creates a recursive any group with at least one condition. */
  any(
    first: ConditionBuilder<SchemaInput>,
    ...rest: ConditionBuilder<SchemaInput>[]
  ): ConditionBuilder<SchemaInput> {
    return this.#conditionsComposer.any(first, ...rest)
  }

  /** Creates a recursive none group with at least one condition. */
  none(
    first: ConditionBuilder<SchemaInput>,
    ...rest: ConditionBuilder<SchemaInput>[]
  ): ConditionBuilder<SchemaInput> {
    return this.#conditionsComposer.none(first, ...rest)
  }

  /**
   * Sets what the form holds, in the order given. This replaces the content,
   * so calling it twice keeps only the second list.
   */
  setContent(content: Producer[]) {
    this.#content = content
    return this
  }

  /**
   * Sets the values the form opens with. An edit form seeds the record here;
   * a create form seeds its defaults, or nothing.
   *
   * The keys are checked against the action's input; the values are not —
   * they arrive raw from whatever fetched them and are remapped to each
   * field's wire shape during resolve, through the same remapping every
   * data-carrying block runs ([[0084]]).
   */
  withInitialData(values: FormInitialData<SchemaInput>) {
    this.#initialData = values
    return this
  }

  /**
   * Sets what the submit control says. The control itself is the renderer's
   * ([[0059]]) — this is only its wording, and a form that never calls this
   * gets the renderer's own.
   */
  setSubmitAction(options: { label: string }) {
    this.#submit = options
    return this
  }

  /**
   * Offers a clear control and sets what it says. Clearing puts the draft
   * back to the form's initial values on the client; nothing travels. A form
   * that never calls this shows no clear control, which is most forms.
   */
  setClearAction(options: { label: string }) {
    this.#clear = options
    return this
  }

  /**
   * Sets what happens to an initial value that could not be converted. The
   * default warns on the console; a reporter may throw instead to fail loudly
   * in development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Builds the form node. Resolving the content is what remaps the initial
   * values: each field block reports its fields as it emits, and the slice of
   * the initial values those fields cover converts right there. Anything
   * never set is left off the node entirely.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<FormNode> {
    this.#initialDataBeingRemapped =
      this.#initialData === undefined ? undefined : { ...this.#initialData }

    const content = await toNodes(this.#content, ctx)

    const initial = this.#initialDataBeingRemapped
    this.#initialDataBeingRemapped = undefined

    return {
      kind: 'form',
      // The args a form's action is addressed with are the args its page
      // was addressed with, so they are taken from the request rather than
      // set by the author ([[0094]]). A form in a view without params carries
      // none, and its action is invoked without any.
      target: {
        resource: this.#resource,
        action: this.#action,
        ...(ctx.args.length > 0 && { args: ctx.args }),
      },
      ...(initial !== undefined && { initial }),
      ...(this.#submit !== undefined && { submit: this.#submit }),
      ...(this.#clear !== undefined && { clear: this.#clear }),
      slots: {
        content,
      },
    } satisfies FormNode
  }

  /**
   * Finds one zone among the form's content and returns it. The form node
   * itself is never built on this path.
   */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zone: string
  ): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zone)
  }
}

/**
 * Creates a form from the action it submits to, which is the only way one is
 * created ([[0083]]). The action's schema types the returned builder, so the
 * form's field names and initial keys are checked against what the action
 * accepts — nothing is generated from the schema, and nothing is restated.
 */
export function form<Schema extends StandardSchemaV1<Record<string, unknown>, unknown>>(
  action: ActionDefinition<string, string, Schema, ParamNames>
): FormBuilder<StandardSchemaV1.InferInput<Schema>> {
  return new FormBuilder(action.resource, action.name)
}
