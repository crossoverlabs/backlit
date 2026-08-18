import { and, asc, desc, ilike, inArray, sql } from 'drizzle-orm'
import {
  panel,
  table,
  fields,
  linkTo,
  filters,
  defineSorter,
  defineFilters,
  defineResource,
  definePaginator,
} from '@backlit/sdk'

import { db } from '../db/client.ts'
import orders, { orderDetail } from './orders.ts'
import { reviews as reviewsTable } from '../db/schema.ts'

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

const listSorter = defineSorter({
  columns: reviews.pick('score', 'title', 'createdAt'),
})

const listPaginator = definePaginator({ perPage: 50 })

/* The expression each sortable column orders by. */
const listSortColumns = {
  score: reviewsTable.score,
  title: reviewsTable.title,
  createdAt: reviewsTable.createdAt,
}

reviews.view(
  'list',
  { filters: listFilters, sorter: listSorter, paginator: listPaginator },
  async (ctx, view) => {
    view.setTitle('Reviews').setDescription('What buyers said, newest first.')

    const { filters: applied, sorter, paginator } = ctx.parse(view)
    const { search, score, commented } = applied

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
      // The applied sort first, then the default order, then the id: the
      // order must be total, or a page boundary can repeat and drop rows.
      .orderBy(
        ...sorter.map(({ column, direction }) =>
          direction === 'desc' ? desc(listSortColumns[column]) : asc(listSortColumns[column])
        ),
        desc(reviewsTable.createdAt),
        asc(reviewsTable.id)
      )
      .limit(paginator.perPage)
      .offset((paginator.page - 1) * paginator.perPage)

    return panel([
      table(rows)
        .setFields(reviews.pick('order', 'score', 'title', 'message', 'createdAt'))
        .setSorter(view.state.sorter)
        .setPaginator(view.state.paginator, { total }),
    ])
      .setTitle('All reviews', { icon: 'insights' })
      .setDescription(`${total} reviews`)
      .setFilters(view.state.filters)
  }
)

export default reviews
