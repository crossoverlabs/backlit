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
 * Record each resource import in `importAttempts`. The first attempt to load the
 * unstable resource rejects with `firstImportError`. Later attempts load
 * `invoices` so tests can verify that a failed import can be retried.
 */
export function createResourceMapsWithImportLog() {
  const importAttempts: string[] = []
  const firstImportError = new Error('The disk is busy')

  const resources = {
    invoices: () => {
      importAttempts.push('invoices')
      return import('../fixtures/resources/invoices.ts')
    },
    customers: () => {
      importAttempts.push('customers')
      return import('../fixtures/resources/customers.ts')
    },
  }

  const misnamedResources = {
    customers: () => {
      importAttempts.push('customers')
      return import('../fixtures/resources/clients.ts')
    },
  }

  const resourcesThatFailFirstImport = {
    invoices: () => {
      importAttempts.push('invoices')
      return importAttempts.length === 1
        ? Promise.reject(firstImportError)
        : import('../fixtures/resources/invoices.ts')
    },
  }

  const noDefaultResources = {
    invoices: () => {
      importAttempts.push('invoices')
      return import('../fixtures/resources/no_default.ts') as unknown as Promise<ResourceModule>
    },
  }

  return {
    importAttempts,
    firstImportError,
    resources,
    misnamedResources,
    resourcesThatFailFirstImport,
    noDefaultResources,
  }
}
