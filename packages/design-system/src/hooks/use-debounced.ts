/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

'use client'

import { useEffect, useState } from 'react'

/**
 * Holds a value back until it stops changing for `delay` milliseconds. What
 * comes back is the last value that held still — so work keyed on it, a
 * request most of all, runs once per pause rather than once per keystroke.
 */
export function useDebounced<Value>(value: Value, delay: number): Value {
  const [settled, setSettled] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return settled
}
