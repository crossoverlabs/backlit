/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * Two entries: the runtime values, and the types on their own subpath. The
 * extension runs wherever the SDK runs, so the build is ESM-only and
 * platform-neutral. The SDK stays external, because a second copy would mean
 * a second request context class.
 */
export default defineConfig({
  entry: {
    main: 'src/main.ts',
    types: 'src/types.ts',
  },
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: ['@backlit/sdk', '@backlit/contract'],
  },
})
