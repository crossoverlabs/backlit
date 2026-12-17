/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Block } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import { App, type Resource } from '../../src/main.ts'
import { ResourcesResolver } from './resources_resolver.ts'

/**
 * Declare a `note` block so tests can render content without relying on
 * a built-in block kind.
 */
declare module '@usebacklit/protocol' {
  interface Blocks {
    note: { kind: 'note'; title: string }
  }
}

/**
 * Package version included in each Backlit response.
 */
export const VERSION = packageJson.version

/**
 * A `note` block with a title.
 */
export function note(title: string): Block {
  return { kind: 'note', title }
}

/**
 * Return the supplied validation issues for every input, following Standard Schema.
 */
export function schemaWithIssues(issues: StandardSchemaV1.Issue[]): StandardSchemaV1 {
  return {
    '~standard': {
      version: 1,
      vendor: 'tests',
      validate: () => ({ issues }),
    },
  }
}

/**
 * Create an app that resolves the resources supplied by the test.
 */
export function createAppWithResources(...resources: Resource[]): App {
  return new App(new ResourcesResolver(resources))
}
