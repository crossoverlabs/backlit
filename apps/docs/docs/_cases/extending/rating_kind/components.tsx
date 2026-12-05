import type { ComponentRegistry, FieldValueProps } from '@backlit/ui'

import type { RatingField } from './protocol.ts'

/** Renders a rating as filled and empty stars. */
function Stars({ value, max }: { value: number; max: number }) {
  return (
    <span role="img" aria-label={`${value} out of ${max}`} style={{ letterSpacing: 2 }}>
      <span style={{ color: 'var(--warning)' }}>{'★'.repeat(value)}</span>
      <span style={{ color: 'var(--border)' }}>{'★'.repeat(max - value)}</span>
    </span>
  )
}

function Rating({
  value,
  max,
  variant,
}: {
  value: unknown
  max: number
  variant: string | undefined
}) {
  if (typeof value !== 'number') {
    return null
  }
  if (variant === 'number') {
    return <span>{`${value} / ${max}`}</span>
  }
  return <Stars value={value} max={max} />
}

function RatingSummary({ field, value }: FieldValueProps<RatingField>) {
  return <Rating value={value} max={field.max ?? 5} variant={field.summaryVariant} />
}

function RatingDetail({ field, value }: FieldValueProps<RatingField>) {
  return <Rating value={value} max={field.max ?? 5} variant={field.detailVariant} />
}

export const components = {
  ratingSummary: RatingSummary,
  ratingDetail: RatingDetail,
} satisfies ComponentRegistry
