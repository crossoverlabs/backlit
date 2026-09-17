import { relations } from 'drizzle-orm'
import {
  char,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core'

/*
 * The Olist dataset, one table per CSV. The geolocation file is not loaded.
 * Every Olist id is a 32 character hex string. The timestamps in the data
 * carry no zone, so the columns do not either.
 */

export const orderStatus = pgEnum('order_status', [
  'created',
  'approved',
  'invoiced',
  'processing',
  'shipped',
  'delivered',
  'unavailable',
  'canceled',
])

export const paymentType = pgEnum('payment_type', [
  'credit_card',
  'boleto',
  'voucher',
  'debit_card',
  'not_defined',
])

export const customers = pgTable('customers', {
  id: char('id', { length: 32 }).primaryKey(),
  // One person can appear as many customer rows; this id joins them.
  personId: char('person_id', { length: 32 }).notNull(),
  zipPrefix: varchar('zip_prefix', { length: 5 }).notNull(),
  city: text('city').notNull(),
  state: char('state', { length: 2 }).notNull(),
})

export const sellers = pgTable('sellers', {
  id: char('id', { length: 32 }).primaryKey(),
  zipPrefix: varchar('zip_prefix', { length: 5 }).notNull(),
  city: text('city').notNull(),
  state: char('state', { length: 2 }).notNull(),
})

export const categories = pgTable('categories', {
  // The Portuguese name is the key the products file uses.
  name: text('name').primaryKey(),
  nameEn: text('name_en'),
})

export const products = pgTable('products', {
  id: char('id', { length: 32 }).primaryKey(),
  // Generated at seed time: the dataset ships no product names.
  name: text('name').notNull(),
  category: text('category').references(() => categories.name),
  photosQty: smallint('photos_qty'),
  weightG: integer('weight_g'),
  lengthCm: smallint('length_cm'),
  heightCm: smallint('height_cm'),
  widthCm: smallint('width_cm'),
})

export const orders = pgTable('orders', {
  id: char('id', { length: 32 }).primaryKey(),
  customerId: char('customer_id', { length: 32 })
    .notNull()
    .references(() => customers.id),
  status: orderStatus('status').notNull(),
  purchasedAt: timestamp('purchased_at').notNull(),
  approvedAt: timestamp('approved_at'),
  deliveredToCarrierAt: timestamp('delivered_to_carrier_at'),
  deliveredAt: timestamp('delivered_at'),
  estimatedDeliveryAt: timestamp('estimated_delivery_at').notNull(),
})

export const orderItems = pgTable(
  'order_items',
  {
    orderId: char('order_id', { length: 32 })
      .notNull()
      .references(() => orders.id),
    itemNo: smallint('item_no').notNull(),
    productId: char('product_id', { length: 32 })
      .notNull()
      .references(() => products.id),
    sellerId: char('seller_id', { length: 32 })
      .notNull()
      .references(() => sellers.id),
    shipBy: timestamp('ship_by').notNull(),
    price: numeric('price', { precision: 10, scale: 2 }).notNull(),
    freight: numeric('freight', { precision: 10, scale: 2 }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.orderId, table.itemNo] })],
)

export const payments = pgTable(
  'payments',
  {
    orderId: char('order_id', { length: 32 })
      .notNull()
      .references(() => orders.id),
    sequential: smallint('sequential').notNull(),
    type: paymentType('type').notNull(),
    installments: smallint('installments').notNull(),
    value: numeric('value', { precision: 10, scale: 2 }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.orderId, table.sequential] })],
)

export const reviews = pgTable('reviews', {
  // The dataset's review_id repeats across orders, so the key is surrogate.
  id: serial('id').primaryKey(),
  reviewId: char('review_id', { length: 32 }).notNull(),
  orderId: char('order_id', { length: 32 })
    .notNull()
    .references(() => orders.id),
  score: smallint('score').notNull(),
  title: text('title'),
  message: text('message'),
  createdAt: timestamp('created_at').notNull(),
  answeredAt: timestamp('answered_at'),
})

/*
 * The relations, for the relational query builder: detail views load an
 * order with its items, payments and reviews in one `db.query` call.
 */

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
}))

export const sellersRelations = relations(sellers, ({ many }) => ({
  items: many(orderItems),
}))

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}))

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.category], references: [categories.name] }),
  items: many(orderItems),
}))

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  items: many(orderItems),
  payments: many(payments),
  reviews: many(reviews),
}))

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
  seller: one(sellers, { fields: [orderItems.sellerId], references: [sellers.id] }),
}))

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}))

export const reviewsRelations = relations(reviews, ({ one }) => ({
  order: one(orders, { fields: [reviews.orderId], references: [orders.id] }),
}))
