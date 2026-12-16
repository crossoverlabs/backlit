import axe from 'axe-core'

/**
 * Runs axe-core on `document.body` with the `region` rule turned off (a test
 * renders one view or component, not a full landmark page) and returns any
 * violations.
 */
export async function axeViolations() {
  const results = await axe.run(document.body, { rules: { region: { enabled: false } } })
  return results.violations
}
