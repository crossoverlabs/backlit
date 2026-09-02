/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, ConditionPredicate } from '@backlit/contract'

import type { FormBuilder } from './form.ts'
import { HasFieldBuilder } from './fields/has.ts'
import type { RequestContext } from '../request_context.ts'
import { E_CONDITION_PATH_WITHOUT_FIELD } from '../errors.ts'
import { FIELD_FOR, FIELD_NAME, REPEATER_FOR, TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { DefectReporter, FieldBuilderContract, ReportDefect } from '../types.ts'
import type { DataPath, GetValueAtPath, PredicateFor } from '../types/conditions.ts'

type ConditionFactory = (ctx?: RequestContext) => Condition
type RightOperation = Extract<ConditionPredicate, { right: unknown }>['op']
type StateOperation = Exclude<ConditionPredicate, { right: unknown }>['op']

/** An immutable SDK authoring value for one protocol condition. */
export abstract class ConditionBuilder<Scope> {
  declare private readonly __scope: (scope: Scope) => Scope

  protected constructor() {}

  abstract [TO_NODE](ctx?: RequestContext): Condition
}

class DeferredConditionBuilder<Scope> extends ConditionBuilder<Scope> {
  #factory: ConditionFactory

  constructor(factory: ConditionFactory) {
    super()
    this.#factory = factory
  }

  override [TO_NODE](ctx?: RequestContext): Condition {
    return this.#factory(ctx)
  }
}

/** A branded right-side current-data path. */
export class Ref<Scope, Value> {
  readonly path: string

  declare private readonly __scope: (scope: Scope) => Scope
  declare private readonly __value: Value

  constructor(path: string) {
    this.path = path
  }
}

class PredicateBuilder<Scope> {
  #form: FormBuilder<any>

  /** The left path as the protocol carries it: relative to the row inside a quantifier. */
  #path: string

  /** The form path of the row this predicate reads against, inside a quantifier. */
  #scope: string | undefined

  #onDefect: DefectReporter

  constructor(
    form: FormBuilder<any>,
    path: string,
    scope: string | undefined,
    onDefect: DefectReporter
  ) {
    this.#form = form
    this.#path = path
    this.#scope = scope
    this.#onDefect = onDefect
  }

  /** The complete form path of a path written in this predicate's scope. */
  #formPath(path: string): string {
    return this.#scope === undefined ? path : `${this.#scope}.${path}`
  }

  /**
   * The field builder a condition path reads through, or an error when there
   * is none ([[0152]]): a condition reads the form's store, and only a
   * control writes there, so a path with no field, or with a `has` field,
   * which draws no control, is one the condition could never read. The check
   * runs when the condition converts, which is at resolve, once every block
   * has registered its fields. Inside a quantifier the path is a row path,
   * which the form resolves through the repeater's row template.
   */
  #fieldFor(path: string): FieldBuilderContract<string, unknown, never> {
    const field = this.#form[FIELD_FOR](path)
    if (field === undefined) {
      throw new E_CONDITION_PATH_WITHOUT_FIELD([path, 'has no field in the form'])
    }
    if (field instanceof HasFieldBuilder) {
      throw new E_CONDITION_PATH_WITHOUT_FIELD([path, 'is a has field, which draws no control'])
    }

    return field
  }

  #valueFor(
    builder: FieldBuilderContract<string, unknown, never>,
    value: unknown,
    ctx?: RequestContext
  ): unknown {
    const node = builder[TO_NODE](ctx as RequestContext)
    const record = { [builder[FIELD_NAME]]: value }
    let failed = false

    const report: ReportDefect = (reason) => {
      failed = true
      this.#onDefect({ field: this.#formPath(this.#path), kind: node.kind, value, reason })
      return undefined
    }

    const remapped = builder[VALUE_FOR](record as never, node, report, {
      role: 'input',
    } as never)

    return failed || remapped === undefined ? value : remapped
  }

  #literalFor(
    builder: FieldBuilderContract<string, unknown, never>,
    op: RightOperation,
    value: unknown,
    ctx?: RequestContext
  ): unknown {
    if ((op === 'in' || op === 'not-in') && Array.isArray(value)) {
      return value.map((member) => this.#valueFor(builder, member, ctx))
    }

    if (op === 'array-contains') {
      const remapped = this.#valueFor(builder, [value], ctx)
      return Array.isArray(remapped) ? remapped[0] : value
    }

    return this.#valueFor(builder, value, ctx)
  }

  #right(op: RightOperation, right: unknown): ConditionBuilder<Scope> {
    return new DeferredConditionBuilder((ctx) => {
      const field = this.#fieldFor(this.#formPath(this.#path))

      if (right instanceof Ref) {
        this.#fieldFor(this.#formPath(right.path))
        return {
          kind: 'condition-predicate',
          path: this.#path,
          op,
          right: { path: right.path },
        }
      }

      const node: Extract<ConditionPredicate, { right: unknown }> = {
        kind: 'condition-predicate',
        path: this.#path,
        op,
        right: { value: right },
      }

      // A length operand is a canonical number and never goes through the
      // left field's remapper.
      if (!op.startsWith('length-')) {
        node.right = { value: this.#literalFor(field, op, right, ctx) }
      }

      return node
    })
  }

  #state(op: StateOperation): ConditionBuilder<Scope> {
    return new DeferredConditionBuilder(() => {
      this.#fieldFor(this.#formPath(this.#path))
      return { kind: 'condition-predicate', path: this.#path, op }
    })
  }

  equals(right: unknown) {
    return this.#right('eq', right)
  }

  doesNotEqual(right: unknown) {
    return this.#right('neq', right)
  }

  isGreaterThan(right: unknown) {
    return this.#right('gt', right)
  }

  isAtLeast(right: unknown) {
    return this.#right('gte', right)
  }

  isLessThan(right: unknown) {
    return this.#right('lt', right)
  }

  isAtMost(right: unknown) {
    return this.#right('lte', right)
  }

  isBetween(lower: unknown, upper: unknown) {
    const lowerCondition = this.#right('gte', lower)
    const upperCondition = this.#right('lte', upper)

    return new DeferredConditionBuilder<Scope>((ctx) => ({
      kind: 'condition-group',
      op: 'all',
      conditions: [lowerCondition[TO_NODE](ctx), upperCondition[TO_NODE](ctx)],
    }))
  }

  isOneOf(right: unknown) {
    return this.#right('in', right)
  }

  isNoneOf(right: unknown) {
    return this.#right('not-in', right)
  }

  containsText(right: unknown) {
    return this.#right('text-contains', right)
  }

  startsWith(right: unknown) {
    return this.#right('text-starts-with', right)
  }

  endsWith(right: unknown) {
    return this.#right('text-ends-with', right)
  }

  contains(right: unknown) {
    return this.#right('array-contains', right)
  }

  containsAny(right: unknown) {
    return this.#right('array-overlaps', right)
  }

  containsAll(right: unknown) {
    return this.#right('array-contains-all', right)
  }

  lengthEquals(right: unknown) {
    return this.#right('length-eq', right)
  }

  lengthIsGreaterThan(right: unknown) {
    return this.#right('length-gt', right)
  }

  lengthIsAtLeast(right: unknown) {
    return this.#right('length-gte', right)
  }

  lengthIsLessThan(right: unknown) {
    return this.#right('length-lt', right)
  }

  lengthIsAtMost(right: unknown) {
    return this.#right('length-lte', right)
  }

  isMissing() {
    return this.#state('missing')
  }

  isPresent() {
    return this.#state('present')
  }

  isNull() {
    return this.#state('null')
  }

  isNotNull() {
    return this.#state('not-null')
  }

  isEmpty() {
    return this.#state('empty')
  }

  isNotEmpty() {
    return this.#state('not-empty')
  }

  isFilled() {
    return this.#state('filled')
  }

  isUnfilled() {
    return this.#state('unfilled')
  }

  some<Row extends object>(condition: (row: ConditionComposer<Row>) => ConditionBuilder<Row>) {
    return this.#quantifier('some', condition)
  }

  every<Row extends object>(condition: (row: ConditionComposer<Row>) => ConditionBuilder<Row>) {
    return this.#quantifier('every', condition)
  }

  none<Row extends object>(condition: (row: ConditionComposer<Row>) => ConditionBuilder<Row>) {
    const some = this.#quantifier('some', condition)
    return new DeferredConditionBuilder<Scope>((ctx) => ({
      kind: 'condition-group',
      op: 'none',
      conditions: [some[TO_NODE](ctx)],
    }))
  }

  /**
   * A quantifier reads the rows of a repeater ([[0147]]), so its array path
   * must be a repeater key of the form, and the child condition's paths are
   * checked against that repeater's row template. Both checks run at resolve,
   * like a predicate's.
   */
  #quantifier<Row extends object>(
    op: 'some' | 'every',
    condition: (row: ConditionComposer<Row>) => ConditionBuilder<Row>
  ) {
    const arrayPath = this.#formPath(this.#path)
    const row = new ConditionComposer<Row>(this.#form, this.#onDefect, `${arrayPath}.0`)
    const child = condition(row)

    return new DeferredConditionBuilder<Scope>((ctx) => {
      if (this.#form[REPEATER_FOR](arrayPath) === undefined) {
        throw new E_CONDITION_PATH_WITHOUT_FIELD([arrayPath, 'has no repeater in the form'])
      }

      return {
        kind: 'condition-quantifier',
        path: this.#path,
        op,
        condition: child[TO_NODE](ctx),
      }
    })
  }
}

/** Implements the condition authoring surface shared by forms and repeater rows. */
export class ConditionComposer<Scope extends object> {
  #form: FormBuilder<any>
  #onDefect: DefectReporter

  /** The form path of the row this composer authors against, inside a quantifier. */
  #scope: string | undefined

  constructor(form: FormBuilder<any>, onDefect: DefectReporter, scope?: string) {
    this.#form = form
    this.#onDefect = onDefect
    this.#scope = scope
  }

  when<const Path extends DataPath<Scope>>(
    path: Path
  ): PredicateFor<Scope, GetValueAtPath<Scope, Path>> {
    return new PredicateBuilder<Scope>(
      this.#form,
      path,
      this.#scope,
      this.#onDefect
    ) as PredicateFor<Scope, GetValueAtPath<Scope, Path>>
  }

  ref<const Path extends DataPath<Scope>>(
    path: Path
  ): Ref<Scope, NonNullable<GetValueAtPath<Scope, Path>>> {
    return new Ref(path)
  }

  all(first: ConditionBuilder<Scope>, ...rest: ConditionBuilder<Scope>[]): ConditionBuilder<Scope> {
    return this.#group('all', first, rest)
  }

  any(first: ConditionBuilder<Scope>, ...rest: ConditionBuilder<Scope>[]): ConditionBuilder<Scope> {
    return this.#group('any', first, rest)
  }

  none(
    first: ConditionBuilder<Scope>,
    ...rest: ConditionBuilder<Scope>[]
  ): ConditionBuilder<Scope> {
    return this.#group('none', first, rest)
  }

  #group(
    op: 'all' | 'any' | 'none',
    first: ConditionBuilder<Scope>,
    rest: ConditionBuilder<Scope>[]
  ) {
    const conditions = [first, ...rest]
    return new DeferredConditionBuilder<Scope>((ctx) => ({
      kind: 'condition-group',
      op,
      conditions: conditions.map((condition) => condition[TO_NODE](ctx)) as [
        Condition,
        ...Condition[],
      ],
    }))
  }
}
