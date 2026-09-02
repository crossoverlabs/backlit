/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ConditionBuilder, ConditionComposer, Ref } from '../builders/condition.ts'
import type {
  ArrayElement,
  Get,
  IsAny,
  IsNever,
  LiteralToPrimitive,
  Paths,
} from '@backlit/types-helpers'

type Scalar = string | number | boolean

type OrderedValue = string | number

type DataPathOptions = { maxSegments: 8; separator: '.' }

type WidenScalar<Value> = Extract<LiteralToPrimitive<Value>, Scalar>

type Operand<Scope, Value extends Scalar> = Value | Ref<Scope, WidenScalar<Value>>

type ManyOperand<Scope, Value extends Scalar> =
  readonly Value[] | Ref<Scope, readonly WidenScalar<Value>[]>

/** Every dotted path that can be read from one current-form-data scope ([[0150]]). */
export type DataPath<Scope> = Paths<Scope, DataPathOptions>

/** The value one dotted current-data path resolves to. */
export type GetValueAtPath<Value, Path extends string> = Get<Value, Path, DataPathOptions>

interface StatePredicate<Scope> {
  isMissing(): ConditionBuilder<Scope>
  isPresent(): ConditionBuilder<Scope>
  isNull(): ConditionBuilder<Scope>
  isNotNull(): ConditionBuilder<Scope>
  isEmpty(): ConditionBuilder<Scope>
  isNotEmpty(): ConditionBuilder<Scope>
  isFilled(): ConditionBuilder<Scope>
  isUnfilled(): ConditionBuilder<Scope>
}

interface EqualityPredicate<Scope, Value extends Scalar> {
  equals(right: Operand<Scope, Value>): ConditionBuilder<Scope>
  doesNotEqual(right: Operand<Scope, Value>): ConditionBuilder<Scope>
}

interface OrderedPredicate<Scope, Value extends OrderedValue> {
  isGreaterThan(right: Operand<Scope, Value>): ConditionBuilder<Scope>
  isAtLeast(right: Operand<Scope, Value>): ConditionBuilder<Scope>
  isLessThan(right: Operand<Scope, Value>): ConditionBuilder<Scope>
  isAtMost(right: Operand<Scope, Value>): ConditionBuilder<Scope>
  isBetween(lower: Operand<Scope, Value>, upper: Operand<Scope, Value>): ConditionBuilder<Scope>
}

interface MembershipPredicate<Scope, Value extends Scalar> {
  isOneOf(right: ManyOperand<Scope, Value>): ConditionBuilder<Scope>
  isNoneOf(right: ManyOperand<Scope, Value>): ConditionBuilder<Scope>
}

interface TextPredicate<Scope> {
  containsText(right: Operand<Scope, string>): ConditionBuilder<Scope>
  startsWith(right: Operand<Scope, string>): ConditionBuilder<Scope>
  endsWith(right: Operand<Scope, string>): ConditionBuilder<Scope>
}

interface LengthPredicate<Scope> {
  lengthEquals(right: Operand<Scope, number>): ConditionBuilder<Scope>
  lengthIsGreaterThan(right: Operand<Scope, number>): ConditionBuilder<Scope>
  lengthIsAtLeast(right: Operand<Scope, number>): ConditionBuilder<Scope>
  lengthIsLessThan(right: Operand<Scope, number>): ConditionBuilder<Scope>
  lengthIsAtMost(right: Operand<Scope, number>): ConditionBuilder<Scope>
}

interface ArrayPredicate<Scope> extends StatePredicate<Scope>, LengthPredicate<Scope> {}

interface ArrayOperations<Scope, Member extends Scalar> {
  contains(right: Operand<Scope, Member>): ConditionBuilder<Scope>
  containsAny(right: ManyOperand<Scope, Member>): ConditionBuilder<Scope>
  containsAll(right: ManyOperand<Scope, Member>): ConditionBuilder<Scope>
}

interface QuantifierPredicate<Scope, Row extends object> {
  some(condition: (row: ConditionComposer<Row>) => ConditionBuilder<Row>): ConditionBuilder<Scope>
  every(condition: (row: ConditionComposer<Row>) => ConditionBuilder<Row>): ConditionBuilder<Scope>
  none(condition: (row: ConditionComposer<Row>) => ConditionBuilder<Row>): ConditionBuilder<Scope>
}

interface ScalarPredicate<Scope, Value extends Scalar>
  extends
    StatePredicate<Scope>,
    EqualityPredicate<Scope, Value>,
    MembershipPredicate<Scope, Value> {}

interface StringPredicate<Scope, Value extends string>
  extends
    ScalarPredicate<Scope, Value>,
    OrderedPredicate<Scope, Value>,
    TextPredicate<Scope>,
    LengthPredicate<Scope> {}

interface NumberPredicate<Scope, Value extends number>
  extends ScalarPredicate<Scope, Value>, OrderedPredicate<Scope, Value> {}

interface ScalarArrayPredicate<Scope, Member extends Scalar>
  extends ArrayPredicate<Scope>, ArrayOperations<Scope, Member> {}

interface ObjectArrayPredicate<Scope, Row extends object>
  extends ArrayPredicate<Scope>, QuantifierPredicate<Scope, Row> {}

type ArrayMember<Value> = NonNullable<ArrayElement<NonNullable<Value>>>

type PredicateForArray<Scope, Value> =
  IsAny<ArrayMember<Value>> extends true
    ? ArrayPredicate<Scope>
    : IsNever<ArrayMember<Value>> extends true
      ? ArrayPredicate<Scope>
      : [ArrayMember<Value>] extends [Scalar]
        ? ScalarArrayPredicate<Scope, Extract<ArrayMember<Value>, Scalar>>
        : [ArrayMember<Value>] extends [object]
          ? ObjectArrayPredicate<Scope, Extract<ArrayMember<Value>, object>>
          : ArrayPredicate<Scope>

/** The predicate API available for one selected current-data value. */
export type PredicateFor<Scope, Value> =
  IsAny<Value> extends true
    ? StatePredicate<Scope>
    : IsNever<NonNullable<Value>> extends true
      ? StatePredicate<Scope>
      : [NonNullable<Value>] extends [string]
        ? StringPredicate<Scope, Extract<NonNullable<Value>, string>>
        : [NonNullable<Value>] extends [number]
          ? NumberPredicate<Scope, Extract<NonNullable<Value>, number>>
          : [NonNullable<Value>] extends [boolean]
            ? ScalarPredicate<Scope, Extract<NonNullable<Value>, boolean>>
            : [NonNullable<Value>] extends [readonly unknown[]]
              ? PredicateForArray<Scope, Value>
              : [NonNullable<Value>] extends [Scalar]
                ? ScalarPredicate<Scope, Extract<NonNullable<Value>, Scalar>>
                : StatePredicate<Scope>
