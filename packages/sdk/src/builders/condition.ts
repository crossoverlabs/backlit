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
import type { RequestContext } from '../request_context.ts'
import { FIELD_FOR, FIELD_NAME, TO_NODE, VALUE_FOR } from '../symbols.ts'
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

class StoredConditionBuilder<Scope> extends ConditionBuilder<Scope> {
  #condition: Condition

  constructor(condition: Condition) {
    super()
    this.#condition = condition
  }

  override [TO_NODE](): Condition {
    return this.#condition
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
  #path: string
  #fieldPath: string
  #onDefect: DefectReporter

  constructor(form: FormBuilder<any>, path: string, fieldPath: string, onDefect: DefectReporter) {
    this.#form = form
    this.#path = path
    this.#fieldPath = fieldPath
    this.#onDefect = onDefect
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
      this.#onDefect({ field: this.#fieldPath, kind: node.kind, value, reason })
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
      if (right instanceof Ref) {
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

      if (!op.startsWith('length-')) {
        const field = this.#form[FIELD_FOR](this.#fieldPath)
        if (field !== undefined) {
          node.right = { value: this.#literalFor(field, op, right, ctx) }
        }
      }

      return node
    })
  }

  #state(op: StateOperation): ConditionBuilder<Scope> {
    return new StoredConditionBuilder({ kind: 'condition-predicate', path: this.#path, op })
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

  #quantifier<Row extends object>(
    op: 'some' | 'every',
    condition: (row: ConditionComposer<Row>) => ConditionBuilder<Row>
  ) {
    const row = new ConditionComposer<Row>(this.#form, this.#onDefect, `${this.#fieldPath}.0`)
    const child = condition(row)

    return new DeferredConditionBuilder<Scope>((ctx) => ({
      kind: 'condition-quantifier',
      path: this.#path,
      op,
      condition: child[TO_NODE](ctx),
    }))
  }
}

/** Implements the condition authoring surface shared by forms and repeater rows. */
export class ConditionComposer<Scope extends object> {
  #form: FormBuilder<any>
  #onDefect: DefectReporter
  #fieldPath: string | undefined

  constructor(form: FormBuilder<any>, onDefect: DefectReporter, fieldPath?: string) {
    this.#form = form
    this.#onDefect = onDefect
    this.#fieldPath = fieldPath
  }

  when<const Path extends DataPath<Scope>>(
    path: Path
  ): PredicateFor<Scope, GetValueAtPath<Scope, Path>> {
    const fieldPath = this.#fieldPath === undefined ? path : `${this.#fieldPath}.${path}`
    return new PredicateBuilder<Scope>(this.#form, path, fieldPath, this.#onDefect) as PredicateFor<
      Scope,
      GetValueAtPath<Scope, Path>
    >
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
