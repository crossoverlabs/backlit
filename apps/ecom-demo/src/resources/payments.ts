import { defineResource, fields, linkTo } from "@backlit/sdk";

import orders, { orderDetail } from "./orders.ts";
import { PAYMENT_TYPES } from "./support.ts";

/*
 * Order payments: one table, one resource. A payment belongs to one order,
 * and an order can carry several. The resource is not registered in the app
 * — nothing lists payments on their own yet — but it owns the field
 * declarations the order detail picks from.
 */
const payments = defineResource("payments", [
  fields.ref("order", () => orders, {
    label: "Order",
    display: fields.text("id").configure({
      displayVariant: linkTo(() => orderDetail, (order: { id: string }) => [order.id]),
    }),
  }),
  fields.number("sequential", { label: "#", displayVariant: "integer" }),
  fields.enum("type", [...PAYMENT_TYPES], {
    label: "Method",
    displayVariant: "badge",
  }),
  fields.number("installments", {
    label: "Installments",
    displayVariant: "integer",
  }),
  fields.number("value", {
    label: "Value",
    displayVariant: { kind: "currency", currency: "BRL" },
  }),
]);

export default payments;
