/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Manifest } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }

export const appManifest = {
  backlit: packageJson.version,
  title: 'Acme',
  home: { resource: 'invoices', view: 'index' },
  navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
} satisfies Manifest
