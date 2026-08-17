import { and, desc, ilike, inArray, sql } from 'drizzle-orm'
import { defineFilters, defineResource, fields, filters, linkTo, panel, table } from '@backlit/sdk'

import { db } from '../db/client.ts'
import { reviews as reviewsTable } from '../db/schema.ts'
import orders, { orderDetail } from './orders.ts'

/*
 * Order reviews from the Olist dataset: a 1 to 5 score and, on 41k of them, a
 * free-text comment in Portuguese. Each review points at its order; the order
 * detail embeds the review back, so this module and orders reference each
 * other (ADR 0121 — `orderDetail` carries the written-out type).
 */
const reviews = defineResource('reviews', [
  fields.number('id', { label: 'ID' }),
  fields.ref('order', () => orders, {
    label: 'Order',
    display: fields.text('id').configure({
      displayVariant: linkTo(() => orderDetail, (order: { id: string }) => [order.id]),
    }),
  }),
  fields.number('score', { label: 'Score', displayVariant: 'integer' }),
  fields.text('title', { label: 'Title' }),
  fields.text('message', { label: 'Comment' }),
  fields.date('createdAt', { label: 'Written', displayVariant: 'date' }),
  fields.date('answeredAt', { label: 'Answered', displayVariant: 'date' }),
])

const listFilters = defineFilters([
  filters.text('search').setLabel('Search comments'),
  filters
    .select('score', [
      { value: '1', label: '1 - Terrible' },
      { value: '2', label: '2 - Bad' },
      { value: '3', label: '3 - Neutral' },
      { value: '4', label: '4 - Good' },
      { value: '5', label: '5 - Great' },
    ])
    .setCardinality('many')
    .setLabel('Score'),
  filters.toggle('commented').setLabel('With comment only'),
])

reviews.view('list', { filters: listFilters }, async (ctx, view) => {
  view.setTitle('Reviews').setDescription('What buyers said, newest first.')

  const { search, score, commented } = ctx.parse(view).filters

  const conditions = and(
    search === undefined ? undefined : ilike(reviewsTable.message, `%${search}%`),
    score === undefined || score.length === 0
      ? undefined
      : inArray(reviewsTable.score, score.map(Number)),
    commented === true ? sql`${reviewsTable.message} is not null` : undefined
  )

  const [counted] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(reviewsTable)
    .where(conditions)
  const total = counted?.total ?? 0

  const rows = await db
    .select({
      id: reviewsTable.id,
      order: sql<{ id: string }>`json_build_object('id', ${reviewsTable.orderId})`,
      score: reviewsTable.score,
      title: reviewsTable.title,
      message: reviewsTable.message,
      createdAt: reviewsTable.createdAt,
    })
    .from(reviewsTable)
    .where(conditions)
    .orderBy(desc(reviewsTable.createdAt))
    .limit(50)

  // No pagination in Backlit yet, so the list is capped at 50 rows.
  return panel([
    table(rows)
      .setFields(reviews.pick('order', 'score', 'title', 'message', 'createdAt')),
  ])
    .setTitle('All reviews', { icon: 'insights' })
    .setDescription(`Latest 50 of ${total} reviews`)
    .setFilters(view.state.filters)
})

export default reviews
