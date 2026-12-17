/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ResourceModule } from '../../src/main.ts'

/**
 * The resources map of a test app. Each lazy import pushes the name of its
 * resource to `imports` when it runs, so a test sees each load. The
 * `unstable` resource rejects its first import with `unstableError`, as an
 * import fails on a disk that is busy, and loads `invoices` after it.
 */
export function countedResourceMap() {
  const imports: string[] = []
  const unstableError = new Error('The disk is busy')

  const resources = {
    invoices: () => {
      imports.push('invoices')
      return import('../fixtures/resources/invoices.ts')
    },
    customers: () => {
      imports.push('customers')
      return import('../fixtures/resources/customers.ts')
    },
  }

  const misnamedResources = {
    customers: () => {
      imports.push('customers')
      return import('../fixtures/resources/clients.ts')
    },
  }

  const unstableResources = {
    invoices: () => {
      imports.push('invoices')
      return imports.length === 1
        ? Promise.reject(unstableError)
        : import('../fixtures/resources/invoices.ts')
    },
  }

  const noDefaultResources = {
    invoices: () => {
      imports.push('invoices')
      return import('../fixtures/resources/no_default.ts') as unknown as Promise<ResourceModule>
    },
  }

  return {
    imports,
    unstableError,
    resources,
    misnamedResources,
    unstableResources,
    noDefaultResources,
  }
}
