/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, EnumField, EnumOption } from '@backlit/contract'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/**
 * Builds an enum field: a value drawn from a fixed set of options.
 *
 * The options are a type parameter, captured as literals by the factory. That
 * is what lets `getOptionValues()` return a tuple a validator accepts —
 * `z.enum(status.getOptionValues())` — so the set an action validates against
 * is the set the field declares, stated once.
 */
export class EnumFieldBuilder<
  Name extends string = string,
  Options extends readonly EnumOption[] = readonly EnumOption[],
>
  implements Nodeable<EnumField>, FieldBuilderContract<Name, Options[number]['value']>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /*
   * Puts the kind's wire value on the instance type, so whatever reads this
   * field's value — a lookup pick, a form binding, a renderer — reads the
   * union of the declared option values. Never assigned, never read.
   */
  declare readonly [FIELD_VALUE]?: Options[number]['value']

  /** The options the value may take, each with its own label and meaning. */
  #options: Options

  /** The label this field is titled with. */
  #label: string | undefined

  /** The description shown with the label. */
  #description: string | undefined

  /** How to show the value — as a badge, plain text, and so on. */
  #displayHint: NonNullable<EnumField['displayHint']> | undefined

  /** Which control to edit this field with. */
  #inputHint: NonNullable<EnumField['inputHint']> | undefined

  /** Whether one option may be chosen, or several. */
  #cardinality: Cardinality | undefined

  /**
   * Takes the field's name and the options it may take.
   */
  constructor(name: Name, options: Options) {
    this.#name = name
    this.#options = options
  }

  /**
   * The field's name, exposed under a symbol so a resource can find this field
   * by name without that name colliding with anything on the node.
   */
  get [FIELD_NAME](): Name {
    return this.#name
  }

  /**
   * Sets the label this field is titled with.
   */
  setLabel(text: string) {
    this.#label = text
    return this
  }

  /**
   * Sets the description shown with the label.
   */
  setDescription(text: string) {
    this.#description = text
    return this
  }

  /**
   * Sets how the value is shown.
   */
  setDisplayHint(hint: NonNullable<EnumField['displayHint']>) {
    this.#displayHint = hint
    return this
  }

  /**
   * Sets which control edits this field.
   */
  setInputHint(hint: NonNullable<EnumField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  /**
   * Sets whether one option may be chosen, or several.
   */
  setCardinality(cardinality: Cardinality) {
    this.#cardinality = cardinality
    return this
  }

  /**
   * The values the options allow, in the order they were declared. Written for
   * handing to a validator — options declared inline arrive as a tuple of
   * literals, which is what `z.enum(status.getOptionValues())` needs — so the
   * set an action accepts is the set the field declares.
   */
  getOptionValues(): { [Index in keyof Options]: Options[Index]['value'] } {
    return this.#options.map((option) => option.value) as {
      [Index in keyof Options]: Options[Index]['value']
    }
  }

  /**
   * The labels of the options, in the order they were declared — the wording a
   * message reaches for when it names the choices.
   */
  getOptionLabels(): { [Index in keyof Options]: Options[Index]['label'] } {
    return this.#options.map((option) => option.label) as {
      [Index in keyof Options]: Options[Index]['label']
    }
  }

  /**
   * Returns a copy carrying the same settings. The options are copied too, so
   * changing either field's options leaves the other alone.
   */
  clone(): EnumFieldBuilder<Name, Options> {
    // A spread of the options is the same tuple element for element, which the
    // compiler cannot see through a generic — hence the assertion via unknown.
    const cloned = new EnumFieldBuilder<Name, Options>(this.#name, [
      ...this.#options,
    ] as unknown as Options)
    cloned.#label = this.#label
    cloned.#description = this.#description
    cloned.#displayHint = this.#displayHint
    cloned.#inputHint = this.#inputHint
    cloned.#cardinality = this.#cardinality
    return cloned
  }

  /**
   * Builds the field node. A field with no label gets an empty one, and anything
   * optional is left off entirely when it was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'enum',
      name: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      options: [...this.#options],
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies EnumField
  }
}
