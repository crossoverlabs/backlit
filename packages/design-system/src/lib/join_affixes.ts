/**
 * Join the prefix, formatted value and suffix with spaces, skipping missing or
 * empty parts. For example, "approx. $49.00 / month".
 */
export function joinAffixes(
  value: string,
  prefix: string | undefined,
  suffix: string | undefined
): string {
  return [prefix, value, suffix].filter((part) => part !== undefined && part !== '').join(' ')
}
