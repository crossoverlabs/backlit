import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { defineApp, Resource } from '@backlit/sdk'
import type { ExampleTarget } from '../src/backlit_examples.ts'
import type { FieldBuilderContract } from '@backlit/sdk/types'

type ExampleResource = Resource<string, readonly FieldBuilderContract<string>[]>
const directory = process.argv[2]!
const target = JSON.parse(process.argv[3]!) as ExampleTarget
const resources = new Map<string, ExampleResource>()
const primary: { name: string; resource: ExampleResource }[] = []
const entries = await readdir(directory)
for (const name of entries.filter((file) => file.endsWith('.ts')).sort()) {
  const module = await import(pathToFileURL(resolve(directory, name)).href)
  for (const value of Object.values(module)) {
    if (value instanceof Resource) resources.set(value.name, value)
  }
  if (module.default instanceof Resource)
    primary.push({ name, resource: module.default })
}
if (primary.length !== 1) {
  throw new Error(
    `Example "${directory}" must export exactly one default resource.`
  )
}
const entry = primary[0]!
const app = defineApp({
  middleware: [() => import('../examples/runtime/basic/demo_user.ts')],
  areas: {
    reference: {
      label: 'Reference',
      resources: Object.fromEntries(
        [...resources].map(([name, resource]) => [
          name,
          async () => ({ default: resource }),
        ])
      ),
      navigation: [],
    },
  },
})
const response =
  target.kind === 'view'
    ? await app.renderView(entry.resource.name, target.name, target.args)
    : await app.handleAction(
        entry.resource.name,
        target.name,
        target.payload,
        target.args
      )
process.stdout.write(JSON.stringify({ primary: entry.name, response }))
