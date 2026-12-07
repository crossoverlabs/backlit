import type { ComponentRegistry, FieldValueProps } from '@usebacklit/ui'

import type { RatingField } from './protocol.ts'

/** Renders a rating as filled and empty stars. */
function Stars({ value, max }: { value: number; max: number }) {
  return (
    <span role="img" aria-label={`${value} out of ${max}`} style={{ letterSpacing: 2 }}>
      <span data-tone="warning" style={{ color: 'var(--tone)' }}>
        {'★'.repeat(value)}
      </span>
      <span style={{ color: 'var(--border)' }}>{'★'.repeat(max - value)}</span>
    </span>
  )
}

function Rating({ value, max, variant }: { value: unknown; max: number; variant: string }) {
  if (typeof value !== 'number') {
    return null
  }
  if (variant === 'number') {
    return <span>{`${value} / ${max}`}</span>
  }
  return <Stars value={value} max={max} />
}

function RatingSummary({
  field,
  value,
}: FieldValueProps<Extract<RatingField, { role: 'summary' }>>) {
  return <Rating value={value} max={field.max ?? 5} variant={field.variant} />
}

function RatingDetail({ field, value }: FieldValueProps<Extract<RatingField, { role: 'detail' }>>) {
  return <Rating value={value} max={field.max ?? 5} variant={field.variant} />
}

export const components = {
  ratingSummary: RatingSummary,
  ratingDetail: RatingDetail,
} satisfies ComponentRegistry
