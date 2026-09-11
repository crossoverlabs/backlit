/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TargetMode, VisitTargetAddress, VisitTargetValue } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { RequestContext } from '../request_context.ts'
import type {
  DefectReporter,
  GetArgsFor,
  Linkable,
  ReportDefect,
  TargetBuilderContract,
  VisitPresentation,
} from '../types.ts'
import { ViewTargetReference } from './view_target_reference.ts'

/** Builds one standalone control that visits a Backlit view. */
export class VisitTarget<
  View extends Linkable = Linkable,
  Row = unknown,
> implements TargetBuilderContract<Row> {
  #reference: ViewTargetReference<View, Row>
  #presentation: VisitPresentation<View> | ((record: Row) => VisitPresentation<View>) | undefined

  constructor(
    reference: ViewTargetReference<View, Row>,
    presentation?: VisitPresentation<View> | ((record: Row) => VisitPresentation<View>)
  ) {
    this.#reference = reference
    this.#presentation = presentation
  }

  [TO_NODE](): VisitTargetAddress {
    return { kind: 'visit', ...this.#reference.address() }
  }

  [VALUE_FOR](
    record: Row,
    report: ReportDefect,
    options: { ctx: RequestContext; onDefect: DefectReporter; requireLabel?: boolean }
  ): VisitTargetValue | undefined {
    const configuredPresentation =
      typeof this.#presentation === 'function' ? this.#presentation(record) : this.#presentation
    const { skip, filters, ...presentation } = configuredPresentation ?? {}
    if (skip === true) {
      return undefined
    }

    const value = this.#reference.valueFor(record, filters)

    if (
      options.requireLabel === true &&
      presentation.text === undefined &&
      presentation.icon === undefined
    ) {
      return report('the visit resolved with no text and no icon to show')
    }

    return {
      ...value,
      ...presentation,
    }
  }
}

/**
 * Creates one standalone control that visits a Backlit view. A static
 * presentation may carry the stable `mode`, which moves to the address
 * ([[0138]]). Either form may carry `filters`, the state the view opens
 * with ([[0169]]).
 *
 * ```ts
 * visitTo(subscriberList, [], { text: 'Bounced', filters: { status: 'bounced' } })
 * ```
 */
export function visitTo<View extends Linkable, Row = unknown>(
  view: View,
  ...rest: View['params'] extends readonly []
    ? [
        args?: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>),
        presentation?:
          | (VisitPresentation<View> & { mode?: TargetMode })
          | ((record: Row) => VisitPresentation<View>),
      ]
    : [
        args: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>),
        presentation?:
          | (VisitPresentation<View> & { mode?: TargetMode })
          | ((record: Row) => VisitPresentation<View>),
      ]
): VisitTarget<View, Row> {
  const presentation = rest[1]

  if (typeof presentation === 'function') {
    return new VisitTarget(new ViewTargetReference(() => view, rest[0]), presentation)
  }

  const { mode, ...shown } = presentation ?? {}
  return new VisitTarget(
    new ViewTargetReference(() => view, rest[0], { ...(mode !== undefined && { mode }) }),
    shown
  )
}
