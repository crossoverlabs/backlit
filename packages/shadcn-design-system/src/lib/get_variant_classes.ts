export function getVariantClasses(prefix: string, props: Record<string, string | null>) {
  return `${prefix} ${Object.entries(props)
    .map(([key, value]) => {
      if (value === null) return ''
      return `${prefix}-${key}-${value}`
    })
    .join(' ')}`
}
