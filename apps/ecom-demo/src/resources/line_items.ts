import { defineResource, fields, linkTo } from "@backlit/sdk";

import { productLink } from "./products.ts";
import orders, { orderDetail } from "./orders.ts";
import sellers, { sellerDetail } from "./sellers.ts";

/*
 * Order line items: one table, one resource. Every line belongs to an order
 * and points at a product and a seller. The resource is not registered in
 * the app — no screen lists line items on their own — but it owns the field
 * declarations that order and seller views pick from.
 */
const lineItems = defineResource("line_items", [
  fields.ref("order", () => orders, {
    label: "Order",
    display: fields.text("id").configure({
      displayVariant: linkTo(() => orderDetail, (order: { id: string }) => [order.id]),
    }),
  }),
  fields.number("itemNo", { label: "#", displayVariant: "integer" }),
  productLink,
  fields.ref("seller", () => sellers, {
    label: "Seller",
    display: fields.text("label").configure({
      displayVariant: linkTo(() => sellerDetail, (seller: { id: string }) => [seller.id]),
    }),
  }),
  fields.date("shipBy", { label: "Ship by", displayVariant: "date" }),
  fields.number("price", {
    label: "Price",
    displayVariant: { kind: "currency", currency: "BRL" },
  }),
  fields.number("freight", {
    label: "Freight",
    displayVariant: { kind: "currency", currency: "BRL" },
  }),
]);

export default lineItems;
