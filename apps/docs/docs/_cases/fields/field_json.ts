/**
 * Turns a field builder and one record into the JSON that a variation shows:
 * the field node, and the value of the record in one role. A block does the
 * same work when it sends a field with its data.
 */
import type { Field, FieldRole } from '@backlit/protocol'
import { TO_NODE, VALUE_FOR, type FieldBuilderContract } from '@backlit/sdk'

export type FieldJson = { field: Field; value: unknown }

export function fieldJson(
  builder: FieldBuilderContract<string>,
  record: Record<string, unknown>,
  role: FieldRole
): FieldJson {
  const field: Field = builder[TO_NODE]()
  const valueFor = builder[VALUE_FOR] as unknown as (
    record: Record<string, unknown>,
    node: Field,
    report: (reason: string) => undefined,
    options: { role: FieldRole }
  ) => unknown
  const report = (reason: string): undefined => {
    throw new Error(`The case has a value that cannot be sent: ${reason}`)
  }

  return { field, value: valueFor.call(builder, record, field, report, { role }) }
}
