import { defineResource, fields, panel, table } from '@backlit/sdk'

import { from } from '../data/query.ts'

/**
 * The customer list. It carries an email (a text format), lifetime order count
 * and spend (integer and currency numbers), a toned status badge, and a join
 * date. Orders reference these records by name and id. Rows are read from
 * `data/customers.json` through the query language, highest spend first.
 */
const customers = defineResource('customers', [
  fields.number('id').useLabel('ID'),
  fields.text('name').useLabel('Name'),
  fields.text('email').useLabel('Email').useFormat('email'),
  fields.number('orders').useLabel('Orders').useFormat('integer'),
  fields.number('spent').useLabel('Spent').useFormat('currency'),
  fields
    .enum('status', [
      { value: 'active', label: 'Active', tone: 'success' },
      { value: 'inactive', label: 'Inactive', tone: 'neutral' },
    ])
    .useLabel('Status')
    .useDisplayHint('badge'),
  fields.date('joinedAt').useLabel('Joined').useFormat('date'),
])

customers.view('list', (_, view) => {
  view.useTitle('Customers').useDescription("People who've bought from you.")

  const rows = from('customers').sort('spent', 'desc').all()
  return panel([
    table()
      .setColumns(customers.pick('name', 'email', 'orders', 'status', 'joinedAt', 'spent'))
      .withData(rows),
  ]).useHeader('All customers', { icon: 'customers', description: `${rows.length} in total` })
})

export default customers
