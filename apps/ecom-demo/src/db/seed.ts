import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'csv-parse/sync'
import { sql } from 'drizzle-orm'

import { db } from './client.ts'
import {
  categories,
  customers,
  orderItems,
  orders,
  payments,
  products,
  reviews,
  sellers,
} from './schema.ts'

/*
 * Loads the Olist CSVs into Postgres. The geolocation file is not loaded.
 * Run `pnpm db:download` and `pnpm db:migrate` first. The script truncates
 * every table, so it is safe to run again.
 */

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '../../.data')

function rows(file: string): Record<string, string>[] {
  return parse(readFileSync(join(dataDir, file)), {
    columns: true,
    bom: true,
    skip_empty_lines: true,
  })
}

function orNull(value: string): string | null {
  return value === '' ? null : value
}

function dateOrNull(value: string): Date | null {
  return value === '' ? null : new Date(value)
}

function int(value: string): number | null {
  return value === '' ? null : Number(value)
}

/** Makes a product name from the category: "health_beauty" becomes "Health Beauty 8fd9". */
function productName(category: string | null, id: string): string {
  const base =
    category === null
      ? 'Product'
      : category
          .split('_')
          .map((word) => word[0]!.toUpperCase() + word.slice(1))
          .join(' ')
  return `${base} ${id.slice(0, 4)}`
}

async function insertBatched<T>(table: Parameters<typeof db.insert>[0], data: T[]) {
  for (let start = 0; start < data.length; start += 1000) {
    await db.insert(table).values(data.slice(start, start + 1000) as never)
  }
}

console.log('Truncating tables...')
await db.execute(
  sql`truncate table reviews, payments, order_items, orders, products, categories, sellers, customers cascade`,
)

console.log('Loading categories...')
const translations = new Map(
  rows('product_category_name_translation.csv').map((row) => [
    row.product_category_name!,
    row.product_category_name_english!,
  ]),
)
const productRows = rows('olist_products_dataset.csv')
// Two categories in the products file have no translation row.
for (const row of productRows) {
  if (row.product_category_name !== '' && !translations.has(row.product_category_name!)) {
    translations.set(row.product_category_name!, row.product_category_name!)
  }
}
await insertBatched(
  categories,
  [...translations.entries()].map(([name, nameEn]) => ({ name, nameEn })),
)

console.log('Loading customers...')
await insertBatched(
  customers,
  rows('olist_customers_dataset.csv').map((row) => ({
    id: row.customer_id!,
    personId: row.customer_unique_id!,
    zipPrefix: row.customer_zip_code_prefix!,
    city: row.customer_city!,
    state: row.customer_state!,
  })),
)

console.log('Loading sellers...')
await insertBatched(
  sellers,
  rows('olist_sellers_dataset.csv').map((row) => ({
    id: row.seller_id!,
    zipPrefix: row.seller_zip_code_prefix!,
    city: row.seller_city!,
    state: row.seller_state!,
  })),
)

console.log('Loading products...')
await insertBatched(
  products,
  productRows.map((row) => {
    const category = orNull(row.product_category_name!)
    const englishCategory = category === null ? null : (translations.get(category) ?? category)
    return {
      id: row.product_id!,
      name: productName(englishCategory, row.product_id!),
      category,
      photosQty: int(row.product_photos_qty!),
      weightG: int(row.product_weight_g!),
      lengthCm: int(row.product_length_cm!),
      heightCm: int(row.product_height_cm!),
      widthCm: int(row.product_width_cm!),
    }
  }),
)

console.log('Loading orders...')
await insertBatched(
  orders,
  rows('olist_orders_dataset.csv').map((row) => ({
    id: row.order_id!,
    customerId: row.customer_id!,
    status: row.order_status! as never,
    purchasedAt: new Date(row.order_purchase_timestamp!),
    approvedAt: dateOrNull(row.order_approved_at!),
    deliveredToCarrierAt: dateOrNull(row.order_delivered_carrier_date!),
    deliveredAt: dateOrNull(row.order_delivered_customer_date!),
    estimatedDeliveryAt: new Date(row.order_estimated_delivery_date!),
  })),
)

console.log('Loading order items...')
await insertBatched(
  orderItems,
  rows('olist_order_items_dataset.csv').map((row) => ({
    orderId: row.order_id!,
    itemNo: Number(row.order_item_id!),
    productId: row.product_id!,
    sellerId: row.seller_id!,
    shipBy: new Date(row.shipping_limit_date!),
    price: row.price!,
    freight: row.freight_value!,
  })),
)

console.log('Loading payments...')
await insertBatched(
  payments,
  rows('olist_order_payments_dataset.csv').map((row) => ({
    orderId: row.order_id!,
    sequential: Number(row.payment_sequential!),
    type: row.payment_type! as never,
    installments: Number(row.payment_installments!),
    value: row.payment_value!,
  })),
)

console.log('Loading reviews...')
await insertBatched(
  reviews,
  rows('olist_order_reviews_dataset.csv').map((row) => ({
    reviewId: row.review_id!,
    orderId: row.order_id!,
    score: Number(row.review_score!),
    title: orNull(row.review_comment_title!),
    message: orNull(row.review_comment_message!),
    createdAt: new Date(row.review_creation_date!),
    answeredAt: dateOrNull(row.review_answer_timestamp!),
  })),
)

console.log('Done.')
process.exit(0)
