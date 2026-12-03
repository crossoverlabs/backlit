import { test } from '@japa/runner'
import sinon from 'sinon' // expect: no-restricted-imports

const rows = [1] // expect: backlit/test-file-top-level

test.group('table', () => {
  test('x', () => {
    setTimeout(() => {}, 1) // expect: no-restricted-globals
    throw new Error('fine in tests')
  })
})

export { rows, sinon } // expect: backlit/test-file-top-level
