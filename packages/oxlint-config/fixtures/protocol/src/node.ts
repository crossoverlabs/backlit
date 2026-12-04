import type { Tone } from './tone.ts'
import { type Other } from './tone.ts' // expect: backlit/protocol-types-only
import type { Json } from 'type-fest' // expect: no-restricted-imports
import type { Prettify } from '@poppinss/types'
import type { Other as Deep } from '@poppinss/types/deep' // expect: no-restricted-imports

export type { Tone } from './tone.ts'
export { type Other as Again } from './tone.ts' // expect: backlit/protocol-types-only
export * from './tone.ts' // expect: backlit/protocol-types-only

export interface Node {
  kind: string
  label?: string
  tone: Tone
  other: Other
  json: Json
  pretty: Prettify<{ a: string }>
  deep: Deep
  meta: { [key: string]: string | number | boolean | null }
  createdAt: Date // expect: backlit/protocol-json-only
  tags: Set<string> // expect: backlit/protocol-json-only
  onClick: () => void // expect: backlit/protocol-json-only
  factory: new () => Node // expect: backlit/protocol-json-only
  render(): string // expect: backlit/protocol-json-only
  id: symbol // expect: backlit/protocol-json-only
  size: bigint // expect: backlit/protocol-json-only
  hint: string | undefined // expect: backlit/protocol-json-only
  done: Promise<string> // expect: backlit/protocol-json-only
}

export type Kind = 'table' | 'form'

export const KINDS = ['table', 'form'] // expect: backlit/protocol-types-only
export function isKind() {} // expect: backlit/protocol-types-only
export class Shape {} // expect: backlit/protocol-types-only
export enum Size { Small } // expect: backlit/protocol-types-only
