import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

import { buildShellsSource } from '../bin/build_emails.ts'

const GENERATED = new URL('../src/shared/emails/generated/shells.ts', import.meta.url)

test('the generated shells agree with the templates', async () => {
  const committed = await readFile(GENERATED, 'utf8')

  // A strict comparison of two long strings prints a diff that is hard to read.
  assert.ok(
    committed === (await buildShellsSource()),
    'src/shared/emails/generated/shells.ts is out of date. Run `pnpm emails:build`.'
  )
})
