/**
 * Joins free text to a formatted value with a space: the prefix "approx.",
 * the value "$49.00" and the suffix "/ month" give "approx. $49.00 / month".
 * A missing or empty text adds nothing.
 */
export function joinAffixes(
  value: string,
  prefix: string | undefined,
  suffix: string | undefined
): string {
  return [prefix, value, suffix].filter((part) => part !== undefined && part !== '').join(' ')
}
