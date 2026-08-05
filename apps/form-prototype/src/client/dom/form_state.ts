/*
 * THROWAWAY PROTOTYPE — the DOM-is-the-state version.
 *
 * There is no store. The form element holds the values, `FormData` reads them,
 * and the only machinery is a way to derive something from them and re-render
 * when that derived thing changes.
 *
 * The event set is taken from Conform's `useFormData`, which had already worked
 * out what to listen to. The mutation observer is the load-bearing part: when a
 * zone's answer replaces a region, the old inputs leave the DOM and their values
 * stop existing, and this is what notices.
 */

import { useEffect, useRef, useState } from 'react'

/** Turns `shipTo.line1` style names into the nested object the wire expects. */
export function nest(data: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  for (const [name, value] of data.entries()) {
    const parts = name.split('.')
    const last = parts.pop()!

    let cursor = out
    for (const part of parts) {
      const next = cursor[part]
      if (next === null || typeof next !== 'object') cursor[part] = {}
      cursor = cursor[part] as Record<string, unknown>
    }
    cursor[last] = value
  }

  return out
}

/**
 * Derives a value from whatever is currently in the form and keeps it current.
 *
 * The selector must return something comparable with `Object.is` — a string, a
 * boolean, a number. Returning an object would re-render on every keystroke,
 * so anything structural is stringified by the caller.
 */
export function useFormValues<T>(
  form: HTMLFormElement | null,
  selector: (values: Record<string, unknown>) => T
): T | undefined {
  const [derived, setDerived] = useState<T | undefined>(undefined)

  // Read through a ref so a selector written inline does not re-subscribe.
  const selectorRef = useRef(selector)
  selectorRef.current = selector

  useEffect(() => {
    if (!form) return

    const read = () => {
      const next = selectorRef.current(nest(new FormData(form)))
      setDerived((previous) => (Object.is(previous, next) ? previous : next))
    }

    read()

    form.addEventListener('input', read)
    form.addEventListener('change', read)
    form.addEventListener('reset', read)

    // Inputs arriving or leaving changes the values as surely as typing does.
    const observer = new MutationObserver(read)
    observer.observe(form, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['name', 'disabled'],
    })

    return () => {
      form.removeEventListener('input', read)
      form.removeEventListener('change', read)
      form.removeEventListener('reset', read)
      observer.disconnect()
    }
  }, [form])

  return derived
}
