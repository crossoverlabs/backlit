import { and, desc, eq, gte, ilike, inArray, lte, sql } from "drizzle-orm";
import {
  callout,
  datalist,
  defineFilters,
  defineResource,
  fields,
  filters,
  linkTo,
  panel,
  table,
  widgets,
  type ViewDefinition,
} from "@backlit/sdk";

import { db } from "../db/client.ts";
import {
  customers as customersTable,
  orderItems,
  orders as ordersTable,
} from "../db/schema.ts";
import customers, { customerDetail } from "./customers.ts";
import lineItems from "./line_items.ts";
import payments from "./payments.ts";
import reviews from "./reviews.ts";
import { money, ORDER_STATUSES, title } from "./support.ts";

/*
 * Orders from the Olist dataset: ~99k of them, each with items, payments and
 * a review. The customer is anonymous, so the ref's display label is the
 * customer's city and state. This module and reviews reference each other,
 * which is why `orderDetail` carries the written-out type (ADR 0121).
 */
export const orders = defineResource("orders", [
  fields.text("id", { label: "Order" }),
  fields.ref("customer", () => customers, {
    label: "Customer",
    display: fields.text("label").configure({
      displayVariant: linkTo(
        () => customerDetail,
        (customer) => [customer.id],
      ),
    }),
  }),
  fields.enum("status", [...ORDER_STATUSES], {
    label: "Status",
    displayVariant: "badge",
  }),
  fields.date("purchasedAt", { label: "Purchased", displayVariant: "date" }),
  fields.date("approvedAt", { label: "Approved", displayVariant: "date" }),
  fields.date("deliveredToCarrierAt", {
    label: "Handed to carrier",
    displayVariant: "date",
  }),
  fields.date("deliveredAt", { label: "Delivered", displayVariant: "date" }),
  fields.date("estimatedDeliveryAt", {
    label: "Estimated delivery",
    displayVariant: "date",
  }),
  fields.number("items", { label: "Items", displayVariant: "integer" }),
  fields.number("total", {
    label: "Total",
    displayVariant: { kind: "currency", currency: "BRL" },
  }),
]);

const listFilters = defineFilters([
  filters.text("search").setLabel("Order id"),
  filters
    .select("status", [...ORDER_STATUSES])
    .setCardinality("many")
    .setLabel("Status"),
  filters.dateRange("purchased").setLabel("Purchased"),
]);

orders.view("list", { filters: listFilters }, async (ctx, view) => {
  view
    .setTitle("Orders")
    .setDescription("Every order placed on the marketplace, newest first.");

  const { search, status, purchased } = ctx.parse(view).filters;

  const conditions = and(
    search === undefined ? undefined : ilike(ordersTable.id, `${search}%`),
    status === undefined || status.length === 0
      ? undefined
      : inArray(
          ordersTable.status,
          status as (typeof ORDER_STATUSES)[number]["value"][],
        ),
    purchased?.from === undefined
      ? undefined
      : gte(ordersTable.purchasedAt, new Date(purchased.from)),
    purchased?.to === undefined
      ? undefined
      : lte(ordersTable.purchasedAt, new Date(`${purchased.to}T23:59:59`)),
  );

  const [counted] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(ordersTable)
    .where(conditions);
  const total = counted?.total ?? 0;

  const rows = await db
    .select({
      id: ordersTable.id,
      customer: sql<{
        id: string;
        label: string;
      }>`json_build_object('id', ${customersTable.id}, 'label', initcap(${customersTable.city}) || ', ' || ${customersTable.state})`,
      status: ordersTable.status,
      purchasedAt: ordersTable.purchasedAt,
      items: sql<number>`count(${orderItems.itemNo})::int`,
      total: sql<number>`coalesce(sum(${orderItems.price} + ${orderItems.freight}), 0)::float`,
    })
    .from(ordersTable)
    .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
    .leftJoin(orderItems, eq(orderItems.orderId, ordersTable.id))
    .where(conditions)
    .groupBy(ordersTable.id, customersTable.id)
    .orderBy(desc(ordersTable.purchasedAt))
    .limit(50);

  // No pagination in Backlit yet, so the list is capped at 50 rows.
  return panel([
    table(rows)
      .setFields(
        orders.pick(
          "id",
          "customer",
          "status",
          "purchasedAt",
          "items",
          "total",
        ),
      )
      .onRowClick(linkTo(() => orderDetail, (row) => [row.id])),
  ])
    .setTitle("All orders", { icon: "orders" })
    .setDescription(`Latest 50 of ${total} orders`)
    .setFilters(view.state.filters);
});

export const orderDetail: ViewDefinition<"orders", "detail", readonly ["id"]> =
  orders.view("detail", ["id"], async (ctx, view) => {
    // One relational query loads the order with everything attached to it.
    const order = await db.query.orders.findFirst({
      where: eq(ordersTable.id, ctx.paramValues.id),
      with: {
        customer: true,
        items: { with: { product: true, seller: true } },
        payments: true,
        reviews: true,
      },
    });

    if (!order) {
      view.setTitle("Order not found");
      return callout(`No order with id ${ctx.paramValues.id}.`).setTone(
        "warning",
      );
    }

    // Postgres numerics arrive as strings through the driver.
    const lines = order.items.map((item) => ({
      product: { id: item.product.id, name: item.product.name },
      seller: {
        id: item.seller.id,
        label: `${title(item.seller.city)}, ${item.seller.state}`,
      },
      shipBy: item.shipBy,
      price: Number(item.price),
      freight: Number(item.freight),
    }));

    const orderPayments = order.payments
      .toSorted((a, b) => a.sequential - b.sequential)
      .map((payment) => ({ ...payment, value: Number(payment.value) }));

    const review = order.reviews[0];

    const goods = lines.reduce((sum, line) => sum + line.price, 0);
    const freight = lines.reduce((sum, line) => sum + line.freight, 0);
    const paid = orderPayments.reduce((sum, payment) => sum + payment.value, 0);

    view
      .setTitle(`Order ${order.id.slice(0, 8)}`)
      .setDescription(`Purchased ${order.purchasedAt.toDateString()}`);

    return [
      panel([
        widgets.group([
          widgets
            .stat("Total", money.format(goods + freight))
            .setIcon("payments"),
          widgets.stat("Paid", money.format(paid)).setIcon("revenue"),
          widgets.stat("Items", String(lines.length)).setIcon("orders"),
          widgets
            .stat("Status", title(order.status))
            .setIcon("activity")
            .setTone(
              order.status === "canceled" || order.status === "unavailable"
                ? "danger"
                : order.status === "delivered"
                  ? "success"
                  : "neutral",
            ),
        ]),
      ]),

      panel([
        table(lines)
          .setFields(
            lineItems.pick("product", "seller", "shipBy", "price", "freight"),
          )
          .withFooter([
            { label: "Goods", values: { freight: goods } },
            { label: "Freight", values: { freight } },
            { label: "Total", values: { freight: goods + freight } },
          ]),
      ])
        .setTitle("Items")
        .setDescription(`${lines.length} lines on this order.`),

      panel([
        table(orderPayments)
          .setFields(payments.pick("type", "installments", "value")),
      ])
        .setTitle("Payments", { icon: "payments" })
        .setDescription(
          orderPayments.length === 1
            ? "Paid in one payment."
            : `${orderPayments.length} payments.`,
        ),

      panel([
        datalist(order)
          .setFields(
            orders.pick(
              "purchasedAt",
              "approvedAt",
              "deliveredToCarrierAt",
              "deliveredAt",
              "estimatedDeliveryAt",
            ),
          ),
      ]).setTitle("Timeline", { icon: "shipping" }),

      panel([
        datalist({ ...order.customer, city: title(order.customer.city) })
          .setFields(
            customers.pick("id", "personId", "city", "state", "zipPrefix"),
          )
          .peers(["city", "state"]),
      ]).setTitle("Customer", { icon: "customers" }),

      ...(review === undefined
        ? []
        : [
            panel([
              datalist(review)
                .setFields(
                  reviews.pick("score", "title", "message", "createdAt"),
                ),
            ])
              .setTitle("Review", { icon: "insights" })
              .setBadge(`${review.score}/5`, {
                tone:
                  review.score >= 4
                    ? "success"
                    : review.score >= 3
                      ? "warning"
                      : "danger",
              }),
          ]),
    ];
  });

export default orders;
