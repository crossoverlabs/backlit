#!/usr/bin/env node
/*
 * @usebacklit/test-workerd
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { WorkerdSuite } from '../src/workerd_suite.ts'

process.exitCode = await new WorkerdSuite(process.cwd()).run()
