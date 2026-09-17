import { z } from "zod";
import { asc, desc, eq, ilike, sql } from "drizzle-orm";
import {
  form,
  panel,
  table,
  linkTo,
  fields,
  widget,
  widgets,
  callout,
  datalist,
  defineSorter,
  defineResource,
  type ViewDefinition,
} from "@backlit/sdk";

import products from "./products.ts";
import { db } from "../db/client.ts";
import { prettyCategory } from "./support.ts";
import {
  orderItems,
  products as productsTable,
  categories as categoriesTable,
} from "../db/schema.ts";

/*
 * Product categories from the Olist dataset: 74 of them, addressed by their
 * Portuguese name, which is the key the products table carries. Products
 * reference this resource, and its detail view picks fields off products, so
 * the detail's type is written out (ADR 0121).
 */
const categories = defineResource("categories", [
  fields.text("name", { label: "Key" }),
  fields.text("nameEn", { label: "Category" }),
  fields.number("products", { label: "Products", format: "integer" }),
  fields.number("sold", { label: "Sold", format: "integer" }),
  fields.number("revenue", {
    label: "Revenue",
    format: "currency",
    currency: "BRL",
  }),
]);

/* The headline figures: whole counts and amounts, formatted in the client's locale. */
const count = fields.number("count", { format: "integer" });
const amount = fields.number("amount", { format: "currency", currency: "BRL" });

/**
 * The picker a product's category is edited through. It matches the readable
 * name and serves it first, with the stored key as supporting detail — the
 * key is what a taken record writes, so the consumer's `value` is `name` and
 * its `label` is `nameEn`.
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

/**
 * Creates a category, answering for the surface ([[0128]]): a page form
 * lands on the new detail, a dialog — the picker's "New category" opens one
 * — reports success and stays where the person was.
 */
const createCategory = categories.action(
  "create",
  z.object({
    name: z
      .string()
      .min(2)
      .regex(/^[a-z0-9_]+$/, "Lowercase letters, digits and underscores only."),
    nameEn: z.string().min(2),
  }),
  async (ctx) => {
    const existing = await db.query.categories.findFirst({
      where: eq(categoriesTable.name, ctx.data.name),
    });

    if (existing !== undefined) {
      ctx.fail({ name: "A category with this key already exists." });
    }

    await db.insert(categoriesTable).values(ctx.data);

    const saved = {
      text: `${ctx.data.nameEn} was added.`,
      tone: "success",
    } as const;

    return ctx.mode === "page"
      ? ctx.redirectTo(categoryDetail, [ctx.data.name]).notify(saved)
      : ctx.notify(saved);
  },
);

export const categoryCreate = categories.view("create", (_, view) => {
  view
    .setTitle("New category")
    .setDescription("Add a category to the catalog.");

  const formBuilder = form(createCategory);

  return formBuilder
    .setContent([
      panel([
        formBuilder.fields(
          categories.get("nameEn").configure({
            label: "Category",
            description: "The readable name.",
          }),
          categories.get("name").configure({
            label: "Key",
            description: "Lowercase, underscores between words.",
          }),
        ),
      ]).setTitle("Category", { icon: "categories" }),
    ])
    .setSubmitAction({ label: "Create category" });
});

const listSorter = defineSorter({
  columns: categories.pick("nameEn", "products", "sold", "revenue"),
});

categories.view("list", { sorter: listSorter }, async (ctx, view) => {
  view
    .setTitle("Categories")
    .setDescription("Every product category, ranked by revenue.");

  const { sorter } = ctx.parse(view);

  const revenue = sql<number>`coalesce(sum(${orderItems.price}), 0)::float`;

  /* The expression each sortable column orders by, aggregates included. */
  const sortColumns = {
    nameEn: sql`coalesce(${categoriesTable.nameEn}, ${categoriesTable.name})`,
    products: sql`count(distinct ${productsTable.id})`,
    sold: sql`count(${orderItems.itemNo})`,
    revenue,
  };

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
    .orderBy(
      ...sorter.map(({ column, direction }) =>
        direction === "desc"
          ? desc(sortColumns[column])
          : asc(sortColumns[column]),
      ),
      desc(revenue),
      asc(categoriesTable.name),
    );

  return panel([
    table(rows)
      .setFields(categories.pick("nameEn", "products", "sold", "revenue"))
      .setSorter(view.state.sorter)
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
        widget()
          .setTitle("Products shown", { icon: "products" })
          .setStat({ value: topProducts.length, field: count }),
        widget()
          .setTitle("Units sold", { icon: "orders" })
          .setStat({ value: totals.sold, field: count }),
        widget()
          .setTitle("Revenue", { icon: "revenue" })
          .setStat({ value: totals.revenue, field: amount }),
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
