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
} from "@backlit/sdk";

import { from } from "../data/query.ts";
import categories, { categoryDetail } from "./categories.ts";

/**
 * The product catalog. It exercises the richer field kinds — a `ref` to the
 * categories resource, currency and integer numbers, a toned status badge, and a
 * relative date — so the renderer's primitives have something realistic to format.
 * Rows are read from `data/products.json` through the query language.
 */
const products = defineResource("products", [
  fields.number("id", { label: "ID" }),
  fields.text("name", { label: "Product" }),
  fields.text("sku", { label: "SKU" }),
  fields.ref("category", () => categories, {
    display: fields.text("name").configure({
      displayVariant: linkTo(
        () => categoryDetail,
        (record: { id: number }) => [record.id],
      ),
    }),
    label: "Category",
  }),
  fields.number("price", {
    label: "Price",
    displayVariant: { kind: "currency", currency: "USD" },
  }),
  fields.number("stock", { label: "Stock", displayVariant: "integer" }),
  fields.enum(
    "status",
    [
      { value: "active", label: "Active", tone: "success" },
      { value: "draft", label: "Draft", tone: "warning" },
      { value: "archived", label: "Archived", tone: "neutral" },
    ],
    { label: "Status", displayVariant: "badge" },
  ),
  fields.date("updatedAt", { label: "Updated", displayVariant: "relative" }),
]);

/**
 * One product, addressed by its declared param ([[0094]]). Exported because an
 * order line's `product` link targets it.
 */
export const productDetail = products.view(
  "detail",
  ["id"],
  (ctx, view) => {
    const product = from("products")
      .where("id", Number(ctx.paramValues.id))
      .first();

    if (!product) {
      view.setTitle("Product not found");
      return callout(`No product with id ${ctx.paramValues.id}.`).setTone(
        "warning",
      );
    }

    view.setTitle(product.name as string).setDescription(product.sku as string);

    return panel([
      datalist(product)
        .setFields(products.pick("name", "sku", "category", "price", "stock"))
        .peers(["name", "sku"]),
    ]).setTitle("Product", { icon: "products" });
  },
);

/** One filter, so the bar draws the control inline rather than collapsing. */
const catalogueFilters = defineFilters([
  filters.text("search").setLabel("Search products"),
]);

products.view("list", { filters: catalogueFilters }, (ctx, view) => {
  view
    .setTitle("Products")
    .setDescription("Your catalog — everything available for sale.");

  const { search } = ctx.parse(view).filters;

  const rows = from("products")
    .sort("updatedAt", "desc")
    .all()
    .filter(
      (row) =>
        search === undefined ||
        String(row.name).toLowerCase().includes(search.toLowerCase()) ||
        String(row.sku).toLowerCase().includes(search.toLowerCase()),
    );

  return panel([
    table(rows)
      .setFields(
        products.pick(
          "name",
          "sku",
          "category",
          "status",
          "updatedAt",
          "stock",
          "price",
        ),
      ),
  ])
    .setTitle("Catalogue", { icon: "products" })
    .setDescription(`${rows.length} products`)
    .setFilters(view.state.filters);
});

export default products;
