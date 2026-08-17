import { desc, eq, ilike, sql } from "drizzle-orm";
import {
  callout,
  datalist,
  defineResource,
  fields,
  linkTo,
  panel,
  table,
  widgets,
  type ViewDefinition,
} from "@backlit/sdk";

import { db } from "../db/client.ts";
import {
  categories as categoriesTable,
  orderItems,
  products as productsTable,
} from "../db/schema.ts";
import products from "./products.ts";
import { money, prettyCategory } from "./support.ts";

/*
 * Product categories from the Olist dataset: 74 of them, addressed by their
 * Portuguese name, which is the key the products table carries. Products
 * reference this resource, and its detail view picks fields off products, so
 * the detail's type is written out (ADR 0121).
 */
const categories = defineResource("categories", [
  fields.text("name", { label: "Key" }),
  fields.text("nameEn", { label: "Category" }),
  fields.number("products", { label: "Products", displayVariant: "integer" }),
  fields.number("sold", { label: "Sold", displayVariant: "integer" }),
  fields.number("revenue", {
    label: "Revenue",
    displayVariant: { kind: "currency", currency: "BRL" },
  }),
]);

/**
 * The picker a product's category is edited through. It matches the readable
 * name and serves it first, with the stored key as supporting detail — the
 * key is what a taken record writes, so the consumer's identity is `name`.
 */
export const categoryPicker = categories.lookup(
  "picker",
  async (ctx, lookup) => {
    const rows = await db
      .select({
        nameEn: sql<string>`initcap(replace(coalesce(${categoriesTable.nameEn}, ${categoriesTable.name}), '_', ' '))`,
        name: categoriesTable.name,
      })
      .from(categoriesTable)
      .where(
        ctx.searchQuery === ""
          ? undefined
          : ilike(categoriesTable.nameEn, `%${ctx.searchQuery}%`),
      )
      .orderBy(categoriesTable.name)
      .limit(20);

    return lookup.setFields(categories.pick("nameEn", "name")).withData(rows);
  },
);

categories.view("list", async (_, view) => {
  view
    .setTitle("Categories")
    .setDescription("Every product category, ranked by revenue.");

  const revenue = sql<number>`coalesce(sum(${orderItems.price}), 0)::float`;

  const rows = await db
    .select({
      name: categoriesTable.name,
      nameEn: sql<string>`initcap(replace(coalesce(${categoriesTable.nameEn}, ${categoriesTable.name}), '_', ' '))`,
      products: sql<number>`count(distinct ${productsTable.id})::int`,
      sold: sql<number>`count(${orderItems.itemNo})::int`,
      revenue,
    })
    .from(categoriesTable)
    .leftJoin(productsTable, eq(productsTable.category, categoriesTable.name))
    .leftJoin(orderItems, eq(orderItems.productId, productsTable.id))
    .groupBy(categoriesTable.name)
    .orderBy(desc(revenue));

  return panel([
    table(rows)
      .setFields(categories.pick("nameEn", "products", "sold", "revenue"))
      .onRowClick(linkTo(() => categoryDetail, (row) => [row.name])),
  ])
    .setTitle("All categories", { icon: "categories" })
    .setDescription(`${rows.length} in total`);
});

export const categoryDetail: ViewDefinition<
  "categories",
  "detail",
  readonly ["name"]
> = categories.view("detail", ["name"], async (ctx, view) => {
  const category = await db.query.categories.findFirst({
    where: eq(categoriesTable.name, ctx.paramValues.name),
  });

  if (!category) {
    view.setTitle("Category not found");
    return callout(`No category named ${ctx.paramValues.name}.`).setTone(
      "warning",
    );
  }

  view
    .setTitle(prettyCategory(category.nameEn ?? category.name))
    .setDescription(`Category ${category.name}`);

  const revenue = sql<number>`coalesce(sum(${orderItems.price}), 0)::float`;

  const topProducts = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      photosQty: productsTable.photosQty,
      sold: sql<number>`count(${orderItems.itemNo})::int`,
      revenue,
    })
    .from(productsTable)
    .leftJoin(orderItems, eq(orderItems.productId, productsTable.id))
    .where(eq(productsTable.category, category.name))
    .groupBy(productsTable.id)
    .orderBy(desc(revenue))
    .limit(25);

  const totals = topProducts.reduce(
    (sum, product) => ({
      sold: sum.sold + product.sold,
      revenue: sum.revenue + product.revenue,
    }),
    { sold: 0, revenue: 0 },
  );

  return [
    panel([
      widgets.group([
        widgets
          .stat("Products shown", String(topProducts.length))
          .setIcon("products"),
        widgets.stat("Units sold", String(totals.sold)).setIcon("orders"),
        widgets
          .stat("Revenue", money.format(totals.revenue))
          .setIcon("revenue"),
      ]),
    ]).setTitle("Top 25 products", { icon: "insights" }),

    panel([
      datalist({
        ...category,
        nameEn: prettyCategory(category.nameEn ?? category.name),
      }).setFields(categories.pick("name", "nameEn")),
    ]).setTitle("Details", { icon: "categories" }),

    panel([
      table(topProducts).setFields(
        products.pick("name", "photosQty", "sold", "revenue"),
      ),
    ])
      .setTitle("Products", { icon: "products" })
      .setDescription("The 25 highest earners in this category."),
  ];
});

export default categories;
