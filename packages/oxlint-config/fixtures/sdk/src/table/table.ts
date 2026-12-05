import type { Ui } from '@usebacklit/ui' // expect: no-restricted-imports
import { E_TABLE } from '../errors.ts'

export interface TableConfig { name: string } // expect: backlit/types-in-types-folder

export function table(config: TableConfig): Ui {
  return config as unknown as Ui
}

export function createTable() {}

export const makeRows = () => []

export function buildTable() {} // expect: backlit/no-top-level-functions

const format = () => 'x' // expect: backlit/no-top-level-functions

export class Table {
  run() {
    if (Math.random()) {
      throw new Error('plain') // expect: backlit/throw-typed-errors
    }
    if (Math.random()) {
      throw 'text' // expect: backlit/throw-typed-errors
    }
    try {
      format()
    } catch (error) { // expect: backlit/catch-rethrows
      if (error instanceof E_TABLE) {
        return
      }
    }
    try {
      format()
    } catch (error) {
      if (error instanceof E_TABLE) {
        return
      }
      throw error
    }
    try {
      format()
    } catch {} // expect: backlit/catch-rethrows, no-empty
    /* oxlint-disable-next-line no-empty */ // expect: backlit/disable-reason
    try { format() } catch { throw new E_TABLE() }
    // oxlint-disable-next-line no-empty -- the reason
    try { format() } catch {} // expect: backlit/catch-rethrows
    throw new E_TABLE()
  }
}
