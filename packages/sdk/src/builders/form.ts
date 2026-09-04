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
  Block,
  Field,
  FieldRole,
  FormFieldsNode,
  FormNode,
  FormRepeaterNode,
  ZoneNode,
} from '@backlit/contract'

import {
  FIELD_FOR,
  FIELD_NAME,
  REPEATER_FOR,
  RESOLVE,
  RESOLVE_FOR,
  TO_NODE,
  VALUE_FOR,
} from '../symbols.ts'
import { FormFieldsBuilder } from './form_fields.ts'
import { FormRepeaterBuilder } from './form_repeater.ts'
import { ConditionComposer, type ConditionBuilder, type Ref } from './condition.ts'
import { GroupFieldBuilder } from './fields/group.ts'
import type { RequestContext } from '../request_context.ts'
import type { ActionDefinition } from '../action_definition.ts'
import { assertLookupArgs, toNodes, toZoneNode } from '../utils.ts'
import { E_NESTED_FORM } from '../errors.ts'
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
  ExtractRepeaterKeys,
  ExtractRepeaterRow,
} from '../types.ts'

type ResolvedFields = {
  fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[]
  roles: Partial<Record<string, FieldRole>>
}

type ResolvedRepeater = ResolvedFields & { name: string }

/** Refuses a form tree that contains another regular form. */
function assertNoNestedForms(nodes: (Block | ZoneNode)[]): void {
  for (const node of nodes) {
    if (node.kind === 'form') {
      throw new E_NESTED_FORM()
    }

    if (
      node.kind === 'zone' ||
      node.kind === 'panel' ||
      node.kind === 'section' ||
      node.kind === 'group'
    ) {
      assertNoNestedForms(node.slots.content)
    }

    if (node.kind === 'section' && node.slots.aside !== undefined) {
      assertNoNestedForms(node.slots.aside)
    }

    if (node.kind === 'widget-group') {
      for (const child of node.slots.content) {
        if (child.kind === 'zone') {
          assertNoNestedForms(child.slots.content)
        }
      }
    }
  }
}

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

  /** The mounted field blocks collected during one content resolution. */
  #fieldBlocksBeingCollected: ResolvedFields[] | undefined

  /** The mounted repeaters collected during one content resolution. */
  #repeatersBeingCollected: ResolvedRepeater[] | undefined

  /** The field builders registered through this form. */
  #fields: Map<string, FieldBuilderContract<string, unknown, never>> = new Map()

  /** The repeaters registered through this form, by the key their rows submit under. */
  #repeaters: Map<string, FormRepeaterBuilder> = new Map()

  /** What the submit control says. */
  #submit: FormNode['submit']

  /** What the clear control says, when the form offers one. */
  #clear: FormNode['clear']

  /** Where an initial value that could not be converted gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Authors conditions against the action input carried by this form. */
  #conditionsComposer: ConditionComposer<SchemaInput>

  /**
   * Remaps one record in place through the fields that read it: each field's
   * key converts to the field's wire shape, and a key that cannot convert is
   * reported and left off. `at` names the key in a defect — the key itself
   * at the top of the form, `lines.2.quantity` inside a repeater row.
   */
  #remapRecord(
    record: Record<string, unknown>,
    fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
    roles: Partial<Record<string, FieldRole>>,
    at: (name: string) => string
  ): void {
    for (const { builder, node } of fields) {
      if (!Object.hasOwn(record, node.name)) {
        continue
      }

      const raw = record[node.name]
      const report: ReportDefect = (reason) => {
        this.#onDefect({ field: at(node.name), kind: node.kind, value: raw, reason })
        return undefined
      }

      const value = builder[VALUE_FOR](record as never, node, report, {
        role: roles[node.name] ?? 'input',
      } as never)

      if (value === undefined) {
        delete record[node.name]
      } else {
        record[node.name] = value
      }
    }
  }

  /**
   * Collects one mounted field block during form content resolution.
   */
  #onFields = (fields: ResolvedFields['fields'], roles: ResolvedFields['roles']) => {
    this.#fieldBlocksBeingCollected?.push({ fields, roles })
  }

  /**
   * Remaps the initial rows of one repeater: each row is a record the row
   * fields read, converted the way a top-level record is. A value at the key
   * that is not an array cannot seed rows, so it is reported and left off.
   */
  #remapInitialRows(input: Record<string, unknown>, repeater: ResolvedRepeater): void {
    if (!Object.hasOwn(input, repeater.name)) {
      return
    }

    const raw = input[repeater.name]
    if (!Array.isArray(raw)) {
      this.#onDefect({
        field: repeater.name,
        value: raw,
        reason: 'the initial value of a repeater must be an array of rows',
      })
      delete input[repeater.name]
      return
    }

    input[repeater.name] = raw.map((row, index) => {
      const record = { ...(row as Record<string, unknown>) }
      this.#remapRecord(
        record,
        repeater.fields,
        repeater.roles,
        (field) => `${repeater.name}.${index}.${field}`
      )
      return record
    })
  }

  /** Collects one mounted repeater for form serialization. */
  #onRows = (
    name: string,
    fields: ResolvedRepeater['fields'],
    roles: ResolvedRepeater['roles']
  ) => {
    this.#repeatersBeingCollected?.push({ name, fields, roles })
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

  /**
   * Gives a condition the field builder at its selected path when available.
   * A path into a repeater — `lines.0.quantity` — resolves through the row
   * template; the index is any row, since every row is the same template.
   */
  [FIELD_FOR](path: string): FieldBuilderContract<string, unknown, never> | undefined {
    const [name, ...rest] = path.split('.')

    const repeater = this.#repeaters.get(name!)
    if (repeater !== undefined) {
      const [index, ...inner] = rest
      return index !== undefined && /^\d+$/.test(index) && inner.length > 0
        ? repeater[FIELD_FOR](inner.join('.'))
        : undefined
    }

    let field = this.#fields.get(name!)

    if (field !== undefined && rest.length > 0) {
      field = field instanceof GroupFieldBuilder ? field[FIELD_FOR](rest.join('.')) : undefined
    }

    return field
  }

  /** Gives a condition the repeater registered at a form key when there is one. */
  [REPEATER_FOR](name: string): FormRepeaterBuilder | undefined {
    return this.#repeaters.get(name)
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

    return new FormFieldsBuilder<Fields>([...picked], this.#onFields)
  }

  /**
   * Defines a run of fields repeated once per row, submitting as an array of
   * objects at `name` ([[0147]]), and returns the block to place anywhere in
   * the form's content.
   *
   * Only a key holding an array of objects compiles, and the row fields are
   * checked against that array's element type the way `fields()` checks
   * against the input. The fields arrive with the key because a row is one
   * run of fields and nothing else. The callback form hands over the row's
   * condition composer, whose paths are relative to the row, so a field in
   * the row can read the row it is in:
   *
   * ```ts
   * form.repeater('lines', (row) => [
   *   fields.number('quantity'),
   *   fields.boolean('isGift'),
   *   fields.text('giftNote').revealWhen(row.when('isGift').equals(true)),
   * ])
   * ```
   */
  repeater<
    const Key extends ExtractRepeaterKeys<SchemaInput>,
    const Fields extends readonly GetFieldBuildersFor<ExtractRepeaterRow<SchemaInput, Key>>[],
  >(
    name: Key,
    fields: Fields | ((row: ConditionComposer<ExtractRepeaterRow<SchemaInput, Key>>) => Fields)
  ): FormRepeaterBuilder<Fields> {
    const row = new ConditionComposer<ExtractRepeaterRow<SchemaInput, Key>>(
      this,
      (defect) => this.#onDefect(defect),
      `${name}.0`
    )
    const picked = typeof fields === 'function' ? fields(row) : fields
    const repeater = new FormRepeaterBuilder<Fields>(name, [...picked], this.#onRows)

    this.#repeaters.set(name, repeater)
    return repeater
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

  /** Serializes a form target and initial data through the given field blocks. */
  serialize(
    ctx: RequestContext,
    blocks: readonly FormFieldsBuilder[],
    initialData: Record<string, unknown> | undefined
  ): {
    target: FormNode['target']
    fields: FormFieldsNode[]
    initial?: Record<string, unknown>
  } {
    const resolved: ResolvedFields[] = []
    this.#fieldBlocksBeingCollected = resolved

    let fields: FormFieldsNode[]
    try {
      fields = blocks.map((block) => block[TO_NODE](ctx))
    } finally {
      this.#fieldBlocksBeingCollected = undefined
    }

    return this.#serialize(ctx, fields, resolved, [], initialData)
  }

  /** Applies the form target and initial-value rules to resolved field data. */
  #serialize<Fields extends (FormFieldsNode | FormRepeaterNode)[]>(
    ctx: RequestContext,
    fields: Fields,
    fieldBlocks: ResolvedFields[],
    repeaters: ResolvedRepeater[],
    initialData: Record<string, unknown> | undefined
  ): {
    target: FormNode['target']
    fields: Fields
    initial?: Record<string, unknown>
  } {
    const initial = initialData === undefined ? undefined : { ...initialData }

    for (const block of fieldBlocks) {
      assertLookupArgs(
        block.fields.map(({ node }) => node),
        (name) => this.#fields.has(name)
      )
      if (initial !== undefined) {
        this.#remapRecord(initial, block.fields, block.roles, (name) => name)
      }
    }

    if (initial !== undefined) {
      for (const repeater of repeaters) {
        this.#remapInitialRows(initial, repeater)
      }
    }

    return {
      target: {
        resource: this.#resource,
        action: this.#action,
        ...(ctx.args.length > 0 && { args: ctx.args }),
      },
      fields,
      ...(initial !== undefined && { initial }),
    }
  }

  /**
   * Builds the form node. Content resolution collects all mounted field
   * blocks. The form serializer then validates them and remaps initial data.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<FormNode> {
    const fieldBlocks: ResolvedFields[] = []
    const repeaters: ResolvedRepeater[] = []
    this.#fieldBlocksBeingCollected = fieldBlocks
    this.#repeatersBeingCollected = repeaters

    let content: FormNode['slots']['content']
    try {
      content = await toNodes(this.#content, ctx)
    } finally {
      this.#fieldBlocksBeingCollected = undefined
      this.#repeatersBeingCollected = undefined
    }
    assertNoNestedForms(content)

    const serialized = this.#serialize(ctx, [], fieldBlocks, repeaters, this.#initialData)
    return {
      kind: 'form',
      target: serialized.target,
      ...(serialized.initial !== undefined && { initial: serialized.initial }),
      ...(this.#submit !== undefined && { submit: this.#submit }),
      ...(this.#clear !== undefined && { clear: this.#clear }),
      slots: { content },
    }
  }

  /**
   * Finds one zone among the form's content and returns it. The form node
   * itself is never built on this path.
   */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zone: string
  ): Promise<ZoneNode | undefined> {
    const node = await toZoneNode(this.#content, ctx, zone)
    if (node !== undefined) {
      assertNoNestedForms(node.slots.content)
    }
    return node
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
