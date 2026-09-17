import { and, asc, desc, eq, ilike, inArray, sql } from "drizzle-orm";
import {
  fields,
  panel,
  table,
  linkTo,
  callout,
  widget,
  widgets,
  filters,
  datalist,
  defineSorter,
  defineFilters,
  defineResource,
  definePaginator,
  type ViewDefinition,
} from "@backlit/sdk";

import { db } from "../db/client.ts";
import {
  orderItems,
  products as productsTable,
  sellers as sellersTable,
} from "../db/schema.ts";
import products, { productLink, productLinkValue } from "./products.ts";
import { BRAZILIAN_STATES, title } from "./support.ts";

/*
 * Sellers from the Olist dataset. Like customers, a seller is anonymous: a
 * location and nothing else, so the display label is the city and state.
 * Order line items reference this resource.
 */
const sellers = defineResource("sellers", [
  fields.text("id", { label: "ID" }),
  fields.text("label", { label: "Seller" }),
  fields.text("city", { label: "City" }),
  fields.enum("state", BRAZILIAN_STATES, {
    label: "State",
    displayVariant: "badge",
  }),
  fields.text("zipPrefix", { label: "Zip prefix" }),
  fields.number("items", { label: "Items sold", format: "integer" }),
  fields.number("revenue", {
    label: "Revenue",
    format: "currency",
    currency: "BRL",
  }),
]);

/* The headline figures: whole counts and amounts, formatted in the client's locale. */
const count = fields.number("count", { format: "integer" });
const amount = fields.number("amount", { format: "currency", currency: "BRL" });

const listFilters = defineFilters([
  filters.text("city").setLabel("City"),
  filters
    .select("state", BRAZILIAN_STATES)
    .setCardinality("many")
    .setLabel("State"),
]);

const listSorter = defineSorter({
  columns: sellers.pick("label", "city", "state", "zipPrefix", "items", "revenue"),
});

const listPaginator = definePaginator({ perPage: 50 });

sellers.view(
  "list",
  { filters: listFilters, sorter: listSorter, paginator: listPaginator },
  async (ctx, view) => {
  view
    .setTitle("Sellers")
    .setDescription("Marketplace sellers, ranked by revenue.");

  const { filters: applied, sorter, paginator } = ctx.parse(view);
  const { city, state } = applied;

  const conditions = and(
    city === undefined ? undefined : ilike(sellersTable.city, `%${city}%`),
    state === undefined || state.length === 0
      ? undefined
      : inArray(sellersTable.state, state),
  );

  const [counted] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(sellersTable)
    .where(conditions);
  const total = counted?.total ?? 0;

  const revenue = sql<number>`coalesce(sum(${orderItems.price}), 0)::float`;

  /* The expression each sortable column orders by, aggregates included. */
  const sortColumns = {
    label: sellersTable.city,
    city: sellersTable.city,
    state: sellersTable.state,
    zipPrefix: sellersTable.zipPrefix,
    items: sql`count(${orderItems.itemNo})`,
    revenue,
  };

  const rows = await db
    .select({
      id: sellersTable.id,
      label: sql<string>`initcap(${sellersTable.city}) || ', ' || ${sellersTable.state}`,
      city: sql<string>`initcap(${sellersTable.city})`,
      state: sellersTable.state,
      zipPrefix: sellersTable.zipPrefix,
      items: sql<number>`count(${orderItems.itemNo})::int`,
      revenue,
    })
    .from(sellersTable)
    .leftJoin(orderItems, eq(orderItems.sellerId, sellersTable.id))
    .where(conditions)
    .groupBy(sellersTable.id)
    // The applied sort first, then the default order, then the id: the
    // order must be total, or a page boundary can repeat and drop rows.
    .orderBy(
      ...sorter.map(({ column, direction }) =>
        direction === "desc"
          ? desc(sortColumns[column])
          : asc(sortColumns[column]),
      ),
      desc(revenue),
      asc(sellersTable.id),
    )
    .limit(paginator.perPage)
    .offset((paginator.page - 1) * paginator.perPage);

  return panel([
    table(rows)
      .setFields(
        sellers.pick("label", "city", "state", "zipPrefix", "items", "revenue"),
      )
      .setSorter(view.state.sorter)
      .setPaginator(view.state.paginator, { total })
      .onRowClick(linkTo(() => sellerDetail, (row) => [row.id])),
  ])
    .setTitle("All sellers", { icon: "customers" })
    .setDescription(`${total} sellers`)
    .setFilters(view.state.filters);
  },
);

export const sellerDetail: ViewDefinition<
  "sellers",
  "detail",
  readonly ["id"]
> = sellers.view("detail", ["id"], async (ctx, view) => {
  const seller = await db.query.sellers.findFirst({
    where: eq(sellersTable.id, ctx.paramValues.id),
  });

  if (!seller) {
    view.setTitle("Seller not found");
    return callout(`No seller with id ${ctx.paramValues.id}.`).setTone(
      "warning",
    );
  }

  view
    .setTitle(`${title(seller.city)}, ${seller.state}`)
    .setDescription(`Seller ${seller.id.slice(0, 8)}`);

  const [sales = { items: 0, orders: 0, revenue: 0, freight: 0 }] = await db
    .select({
      items: sql<number>`count(*)::int`,
      orders: sql<number>`count(distinct ${orderItems.orderId})::int`,
      revenue: sql<number>`coalesce(sum(${orderItems.price}), 0)::float`,
      freight: sql<number>`coalesce(sum(${orderItems.freight}), 0)::float`,
    })
    .from(orderItems)
    .where(eq(orderItems.sellerId, seller.id));

  const revenue = sql<number>`coalesce(sum(${orderItems.price}), 0)::float`;

  const topProducts = await db
    .select({
      product: productLinkValue,
      sold: sql<number>`count(${orderItems.itemNo})::int`,
      revenue,
    })
    .from(orderItems)
    .innerJoin(productsTable, eq(orderItems.productId, productsTable.id))
    .where(eq(orderItems.sellerId, seller.id))
    .groupBy(productsTable.id)
    .orderBy(desc(revenue))
    .limit(10);

  return [
    panel([
      widgets.group([
        widget()
          .setTitle("Items sold", { icon: "orders" })
          .setStat({ value: sales.items, field: count }),
        widget()
          .setTitle("Orders", { icon: "orders" })
          .setStat({ value: sales.orders, field: count }),
        widget()
          .setTitle("Revenue", { icon: "revenue" })
          .setStat({ value: sales.revenue, field: amount }),
        widget()
          .setTitle("Freight collected", { icon: "shipping" })
          .setStat({ value: sales.freight, field: amount }),
      ]),
    ]).setTitle("Sales", { icon: "insights" }),

    panel([
      datalist({ ...seller, city: title(seller.city) })
        .setFields(sellers.pick("id", "city", "state", "zipPrefix"))
        .peers(["city", "state"]),
    ]).setTitle("Profile", { icon: "customers" }),

    panel([
      table(topProducts)
        .setFields([productLink, ...products.pick("sold", "revenue")]),
    ])
      .setTitle("Top products", { icon: "products" })
      .setDescription("The 10 highest earners this seller lists."),
  ];
});

export default sellers;
