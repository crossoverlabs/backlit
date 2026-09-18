import * as React from 'react'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function subscribeToReducedMotionQuery(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function getIsReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

/**
 * Returns true when the person asked the system for reduced motion. A
 * component that animates in JavaScript reads it, because a `motion-reduce`
 * class has no effect on such an animation. On the server it returns true, so
 * that the first paint has no motion.
 */
export function useReducedMotion(): boolean {
  return React.useSyncExternalStore(subscribeToReducedMotionQuery, getIsReducedMotion, () => true)
}
