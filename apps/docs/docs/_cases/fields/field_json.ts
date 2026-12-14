/**
 * Turns a field builder and one record into the JSON that a variation shows:
 * the field node in one role, and the value of the record in that role. A
 * block does the same work when it sends a field with its data.
 */
import type { Field, FieldRole } from '@usebacklit/protocol'
import type { FieldBuilderContract } from '@usebacklit/sdk'
import { NODE_FOR, VALUE_FOR } from '@usebacklit/sdk/symbols'

export type FieldJson = { field: Field; value: unknown }

export function fieldJson(
  builder: FieldBuilderContract<string, unknown, Record<string, unknown>>,
  record: Record<string, unknown>,
  role: FieldRole
): FieldJson {
  const field = builder[NODE_FOR]({ role })
  const report = (reason: string): undefined => {
    throw new Error(`The case has a value that cannot be sent: ${reason}`)
  }

  return { field, value: builder[VALUE_FOR](record, field, report) }
}
