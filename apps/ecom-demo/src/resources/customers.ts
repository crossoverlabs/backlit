import { and, asc, desc, eq, ilike, inArray, sql } from "drizzle-orm";
import {
  panel,
  table,
  fields,
  linkTo,
  filters,
  callout,
  datalist,
  defineSorter,
  defineFilters,
  defineResource,
  definePaginator,
  type ViewDefinition,
} from "@backlit/sdk";

import { db } from "../db/client.ts";
import orders, { orderDetail } from "./orders.ts";
import { BRAZILIAN_STATES, title } from "./support.ts";
import {
  orderItems,
  orders as ordersTable,
  customers as customersTable,
} from "../db/schema.ts";

/*
 * Customers from the Olist dataset. The data is anonymized: a customer has no
 * name and no email, only a location. The display label is built from the
 * city and state. One person can appear as many customer rows — the dataset
 * creates one customer id per order — so `personId` is what joins a buyer's
 * history together.
 */
const customers = defineResource("customers", [
  fields.text("id", { label: "ID" }),
  fields.text("label", { label: "Customer" }),
  fields.text("personId", { label: "Person" }),
  fields.text("city", { label: "City" }),
  fields.enum("state", BRAZILIAN_STATES, {
    label: "State",
    displayVariant: "badge",
  }),
  fields.text("zipPrefix", { label: "Zip prefix" }),
  fields.number("orders", { label: "Orders", displayVariant: "integer" }),
  fields.number("spent", {
    label: "Spent",
    displayVariant: { kind: "currency", currency: "BRL" },
  }),
]);

const listFilters = defineFilters([
  filters.text("city").setLabel("City"),
  filters
    .select("state", BRAZILIAN_STATES)
    .setCardinality("many")
    .setLabel("State"),
]);

const listSorter = defineSorter({
  columns: customers.pick("label", "city", "state", "zipPrefix", "orders", "spent"),
});

const listPaginator = definePaginator({ perPage: 50 });

customers.view(
  "list",
  { filters: listFilters, sorter: listSorter, paginator: listPaginator },
  async (ctx, view) => {
  view
    .setTitle("Customers")
    .setDescription("Buyers, ranked by lifetime spend.");

  const { filters: applied, sorter, paginator } = ctx.parse(view);
  const { city, state } = applied;

  const conditions = and(
    city === undefined ? undefined : ilike(customersTable.city, `%${city}%`),
    state === undefined || state.length === 0
      ? undefined
      : inArray(customersTable.state, state),
  );

  const [counted] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(customersTable)
    .where(conditions);
  const total = counted?.total ?? 0;

  const spent = sql<number>`coalesce(sum(${orderItems.price} + ${orderItems.freight}), 0)::float`;

  /* The expression each sortable column orders by, aggregates included. */
  const sortColumns = {
    label: customersTable.city,
    city: customersTable.city,
    state: customersTable.state,
    zipPrefix: customersTable.zipPrefix,
    orders: sql`count(distinct ${ordersTable.id})`,
    spent,
  };

  const rows = await db
    .select({
      id: customersTable.id,
      label: sql<string>`initcap(${customersTable.city}) || ', ' || ${customersTable.state}`,
      city: sql<string>`initcap(${customersTable.city})`,
      state: customersTable.state,
      zipPrefix: customersTable.zipPrefix,
      orders: sql<number>`count(distinct ${ordersTable.id})::int`,
      spent,
    })
    .from(customersTable)
    .leftJoin(ordersTable, eq(ordersTable.customerId, customersTable.id))
    .leftJoin(orderItems, eq(orderItems.orderId, ordersTable.id))
    .where(conditions)
    .groupBy(customersTable.id)
    // The applied sort first, then the default order, then the id: the
    // order must be total, or a page boundary can repeat and drop rows.
    .orderBy(
      ...sorter.map(({ column, direction }) =>
        direction === "desc"
          ? desc(sortColumns[column])
          : asc(sortColumns[column]),
      ),
      desc(spent),
      asc(customersTable.id),
    )
    .limit(paginator.perPage)
    .offset((paginator.page - 1) * paginator.perPage);

  return panel([
    table(rows)
      .setFields(
        customers.pick(
          "label",
          "city",
          "state",
          "zipPrefix",
          "orders",
          "spent",
        ),
      )
      .setSorter(view.state.sorter)
      .setPaginator(view.state.paginator, { total })
      .onRowClick(linkTo(() => customerDetail, (row) => [row.id])),
  ])
    .setTitle("All customers", { icon: "customers" })
    .setDescription(`${total} customers`)
    .setFilters(view.state.filters);
  },
);

/**
 * Exported for orders to link to. Customers and orders reference each other,
 * so the type is written out to break the inference cycle — the annotation
 * stays fully typed: resource, view name and params are all literal.
 */
export const customerDetail: ViewDefinition<
  "customers",
  "detail",
  readonly ["id"]
> = customers.view("detail", ["id"], async (ctx, view) => {
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, ctx.paramValues.id));

  if (!customer) {
    view.setTitle("Customer not found");
    return callout(`No customer with id ${ctx.paramValues.id}.`).setTone(
      "warning",
    );
  }

  view
    .setTitle(`${title(customer.city)}, ${customer.state}`)
    .setDescription(`Customer ${customer.id.slice(0, 8)}`);

  const history = await db
    .select({
      id: ordersTable.id,
      status: ordersTable.status,
      purchasedAt: sql<string>`to_char(${ordersTable.purchasedAt}, 'YYYY-MM-DD"T"HH24:MI:SS')`,
      items: sql<number>`count(${orderItems.itemNo})::int`,
      total: sql<number>`coalesce(sum(${orderItems.price} + ${orderItems.freight}), 0)::float`,
    })
    .from(ordersTable)
    .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
    .leftJoin(orderItems, eq(orderItems.orderId, ordersTable.id))
    .where(eq(customersTable.personId, customer.personId))
    .groupBy(ordersTable.id)
    .orderBy(desc(ordersTable.purchasedAt));

  return [
    panel([
      datalist({ ...customer, city: title(customer.city) })
        .setFields(
          customers.pick("id", "personId", "city", "state", "zipPrefix"),
        )
        .peers(["city", "state"]),
    ]).setTitle("Profile", { icon: "customers" }),

    panel([
      table(history)
        .setFields(orders.pick("id", "status", "purchasedAt", "items", "total"))
        .onRowClick(linkTo(() => orderDetail, (row) => [row.id])),
    ])
      .setTitle("Order history", { icon: "orders" })
      .setDescription(
        `Every order this person placed, across all customer ids.`,
      ),
  ];
});

export default customers;
