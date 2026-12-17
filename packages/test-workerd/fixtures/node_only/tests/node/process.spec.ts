import { execFileSync } from 'node:child_process'
import { test } from '@japa/runner'

test('starts a child process with execFileSync', ({ assert }) => {
  assert.equal(
    execFileSync(process.execPath, ['-e', 'process.stdout.write("1")'], { encoding: 'utf8' }),
    '1'
  )
})
