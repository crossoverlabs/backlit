/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { EnumField, EnumOption } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/** The configuration accepted by an enum field. */
export type EnumFieldOptions = Prettify<Partial<Omit<EnumField, 'kind' | 'name' | 'options'>>>

/** Builds an enum field: a value drawn from a fixed set of options. */
export class EnumFieldBuilder<
  Name extends string = string,
  Choices extends readonly EnumOption[] = readonly EnumOption[],
>
  implements Nodeable<EnumField>, FieldBuilderContract<Name, Choices[number]['value']>
{
  #name: Name
  #choices: Choices
  #options: EnumFieldOptions

  declare readonly [FIELD_VALUE]?: Choices[number]['value']

  constructor(name: Name, choices: Choices, options: EnumFieldOptions = {}) {
    this.#name = name
    this.#choices = choices
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure(options: EnumFieldOptions): EnumFieldBuilder<Name, Choices> {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned
  }

  /** Returns the declared option values in their original order. */
  getOptionValues(): { [Index in keyof Choices]: Choices[Index]['value'] } {
    return this.#choices.map((option) => option.value) as {
      [Index in keyof Choices]: Choices[Index]['value']
    }
  }

  /** Returns the declared option labels in their original order. */
  getOptionLabels(): { [Index in keyof Choices]: Choices[Index]['label'] } {
    return this.#choices.map((option) => option.label) as {
      [Index in keyof Choices]: Choices[Index]['label']
    }
  }

  /** Returns an independent copy with the same options and configuration. */
  clone(): EnumFieldBuilder<Name, Choices> {
    return new EnumFieldBuilder<Name, Choices>(
      this.#name,
      [...this.#choices] as unknown as Choices,
      { ...this.#options }
    )
  }

  [TO_NODE]() {
    return {
      kind: 'enum',
      name: this.#name,
      ...this.#options,
      label: this.#options.label ?? '',
      options: [...this.#choices],
    } satisfies EnumField
  }
}
