import axe from 'axe-core'

/**
 * Run axe-core on `document.body` with the `region` rule turned off (a test
 * renders one component, not a full landmark page) and return any violations.
 */
export async function findAccessibilityViolations() {
  const results = await axe.run(document.body, { rules: { region: { enabled: false } } })
  return results.violations
}
