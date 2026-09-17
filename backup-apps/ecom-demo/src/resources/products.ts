import { z } from "zod";
import { and, asc, desc, eq, ilike, inArray, sql } from "drizzle-orm";
import {
  form,
  panel,
  table,
  linkTo,
  visitTo,
  widget,
  widgets,
  fields,
  filters,
  callout,
  datalist,
  lookupVia,
  defineSorter,
  defineFilters,
  defineResource,
  definePaginator,
  type FormBuilder,
  type ViewDefinition,
} from "@backlit/sdk";

import { db } from "../db/client.ts";
import { prettyCategory } from "./support.ts";
import {
  orderItems,
  products as productsTable,
  categories as categoriesTable,
} from "../db/schema.ts";
import categories, {
  categoryCreate,
  categoryDetail,
  categoryPicker,
} from "./categories.ts";

/*
 * Products from the Olist dataset. The dataset ships no product names — the
 * seed generates one from the category. The category is a ref into the
 * categories resource; its record carries the Portuguese key as `id`, so the
 * link maps the detail's `name` param onto it.
 */
const products = defineResource("products", [
  fields.text("id", { label: "ID" }),
  fields.text("name", { label: "Product" }),
  fields.ref("category", () => categories, {
    label: "Category",
    // The display field is minted here rather than picked off the
    // categories resource: the two modules import each other, and only
    // the thunks survive a cycle ([[0121]]). The related record speaks
    // the categories schema — `name` is the key, since the related
    // resource is the source of truth for a ref ([[0130]]).
    display: fields.text("nameEn").configure({
      link: linkTo(() => categoryDetail, (category) => [category.name]),
    }),
  }),
  fields.number("photosQty", { label: "Photos", format: "integer" }),
  fields.number("weightG", { label: "Weight (g)", format: "integer" }),
  fields.number("lengthCm", {
    label: "Length (cm)",
    format: "integer",
  }),
  fields.number("heightCm", {
    label: "Height (cm)",
    format: "integer",
  }),
  fields.number("widthCm", { label: "Width (cm)", format: "integer" }),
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

/** A list row that opens this product: the row wrapped in a self ref. */
export const productLink = fields.ref("product", () => products, {
  label: "Product",
  display: fields.text("name").configure({
    link: linkTo(
      () => productDetail,
      (product: { id: string }) => [product.id],
    ),
  }),
});

/** The SQL shape `productLink` reads: the product's id and name as one object. */
export const productLinkValue = sql<{
  id: string;
  name: string;
}>`json_build_object('id', ${productsTable.id}, 'name', ${productsTable.name})`;

/** The SQL shape the category ref reads, keyed by the declared fields. */
const categoryRefValue = sql<{
  name: string;
  nameEn: string;
} | null>`case when ${productsTable.category} is null then null else json_build_object('name', ${categoriesTable.name}, 'nameEn', initcap(replace(coalesce(${categoriesTable.nameEn}, ${categoriesTable.name}), '_', ' '))) end`;

// The filter's option set still comes from the database at module load; a
// ref-based filter primitive does not exist yet.
const categoryRows = await db
  .select()
  .from(categoriesTable)
  .orderBy(categoriesTable.name);
const categoryOptions = categoryRows.map((row) => ({
  value: row.name,
  label: prettyCategory(row.nameEn ?? row.name),
}));

const listFilters = defineFilters([
  filters.text("search").setLabel("Search name"),
  filters
    .select("category", categoryOptions)
    .setCardinality("many")
    .setLabel("Category"),
]);

const listSorter = defineSorter({
  columns: products.pick("name", "category", "photosQty", "sold", "revenue"),
});

const listPaginator = definePaginator({ perPage: 50 });

products.view(
  "list",
  { filters: listFilters, sorter: listSorter, paginator: listPaginator },
  async (ctx, view) => {
  view.setTitle("Products").setDescription("The catalog, ranked by revenue.");

  const { filters: applied, sorter, paginator } = ctx.parse(view);
  const { search, category } = applied;

  const conditions = and(
    search === undefined ? undefined : ilike(productsTable.name, `%${search}%`),
    category === undefined || category.length === 0
      ? undefined
      : inArray(productsTable.category, category),
  );

  const [counted] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(productsTable)
    .where(conditions);
  const total = counted?.total ?? 0;

  const revenue = sql<number>`coalesce(sum(${orderItems.price}), 0)::float`;

  /* The expression each sortable column orders by, aggregates included. */
  const sortColumns = {
    name: productsTable.name,
    category: sql`coalesce(${categoriesTable.nameEn}, ${categoriesTable.name})`,
    photosQty: productsTable.photosQty,
    sold: sql`count(${orderItems.itemNo})`,
    revenue,
  };

  const rows = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      category: categoryRefValue,
      photosQty: productsTable.photosQty,
      sold: sql<number>`count(${orderItems.itemNo})::int`,
      revenue,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.category, categoriesTable.name))
    .leftJoin(orderItems, eq(orderItems.productId, productsTable.id))
    .where(conditions)
    .groupBy(productsTable.id, categoriesTable.name)
    // The applied sort first, then the default order, then the id: the
    // order must be total, or a page boundary can repeat and drop rows.
    .orderBy(
      ...sorter.map(({ column, direction }) =>
        direction === "desc"
          ? desc(sortColumns[column])
          : asc(sortColumns[column]),
      ),
      desc(revenue),
      asc(productsTable.id),
    )
    .limit(paginator.perPage)
    .offset((paginator.page - 1) * paginator.perPage);

  return panel([
    table(rows)
      .setFields(
        products.pick("name", "category", "photosQty", "sold", "revenue"),
      )
      .setSorter(view.state.sorter)
      .setPaginator(view.state.paginator, { total })
      .onRowClick(linkTo(() => productDetail, (row) => [row.id])),
  ])
    .setTitle("Catalog", { icon: "products" })
    .setDescription(`${total} products`)
    .setActions([
      visitTo(productCreate, [], { text: "New product", mode: "drawer" }),
    ])
    .setFilters(view.state.filters);
  },
);

/**
 * What both product forms submit. The schema lives with the actions
 * ([[0083]]); each states its own address.
 */
const productInput = z.object({
  name: z.string().min(3),
  category: z.string().min(1),
  photosQty: z.number().int().min(0),
  weightG: z.number().int().min(1),
  lengthCm: z.number().int().min(1),
  heightCm: z.number().int().min(1),
  widthCm: z.number().int().min(1),
});

/**
 * The one run of fields both product forms draw: the scalars, and the
 * category through its picker.
 */
function productFormPanel(formBuilder: FormBuilder<z.input<typeof productInput>>) {
  return panel([
    formBuilder
      .fields(
        products.get("name"),
        products.get("category").configure({
          inputVariant: lookupVia(() => categoryPicker, {
            value: "name",
            label: "nameEn",
            create: visitTo(categoryCreate, [], {
              text: "New category",
              mode: "drawer",
            }),
          }),
        }),
        ...products.pick("photosQty", "weightG"),
        ...products.pick("lengthCm", "heightCm", "widthCm"),
      )
      .peers(["photosQty", "weightG"], ["lengthCm", "heightCm", "widthCm"]),
  ]).setTitle("Product", { icon: "products" });
}

/**
 * Creates a product under a fresh id, answering for the surface ([[0128]]):
 * a page form lands on the new detail, a dialog reports success and stays
 * where the person was — the client closes the dialog and refreshes.
 */
const createProduct = products.action("create", productInput, async (ctx) => {
  const id = crypto.randomUUID().replaceAll("-", "");
  await db.insert(productsTable).values({ id, ...ctx.data });

  const saved = { text: `${ctx.data.name} was added.`, tone: "success" } as const;

  return ctx.mode === "page"
    ? ctx.redirectTo(productDetail, [id]).notify(saved)
    : ctx.notify(saved);
});

export const productCreate = products.view("create", (_, view) => {
  view
    .setTitle("New product")
    .setDescription("Add a product to the catalog.");

  const formBuilder = form(createProduct);

  return formBuilder
    .setContent([productFormPanel(formBuilder)])
    .setSubmitAction({ label: "Create product" });
});

/**
 * What an edit submits. The action is addressed by the product id, which the
 * payload never carries ([[0094]]).
 */
const updateProduct = products.action(
  "update",
  ["id"],
  productInput,
  async (ctx) => {
    const updated = await db
      .update(productsTable)
      .set(ctx.data)
      .where(eq(productsTable.id, ctx.paramValues.id))
      .returning({ id: productsTable.id });

    if (updated.length === 0) {
      ctx.fail("This product no longer exists.");
    }

    return ctx
      .redirectTo(productDetail, [ctx.paramValues.id])
      .notify({ text: `${ctx.data.name} was saved.`, tone: "success" });
  },
);

export const productEdit = products.view("edit", ["id"], async (ctx, view) => {
  const product = await db.query.products.findFirst({
    where: eq(productsTable.id, ctx.paramValues.id),
    with: { category: true },
  });

  if (!product) {
    view.setTitle("Product not found");
    return callout(`No product with id ${ctx.paramValues.id}.`).setTone(
      "warning",
    );
  }

  view
    .setTitle(`Edit ${product.name}`)
    .setDescription(`Product ${product.id.slice(0, 8)}`);

  const formBuilder = form(updateProduct);

  return formBuilder
    .setContent([productFormPanel(formBuilder)])
    .withInitialData({
      name: product.name,
      category:
        product.category === null
          ? null
          : {
              name: product.category.name,
              nameEn: prettyCategory(
                product.category.nameEn ?? product.category.name,
              ),
            },
      photosQty: product.photosQty,
      weightG: product.weightG,
      lengthCm: product.lengthCm,
      heightCm: product.heightCm,
      widthCm: product.widthCm,
    })
    .setSubmitAction({ label: "Save product" });
});

// The type is written out because this view, the edit view and the update
// action reference one another in a cycle (ADR 0121).
export const productDetail: ViewDefinition<
  "products",
  "detail",
  readonly ["id"]
> = products.view("detail", ["id"],
  async (ctx, view) => {
    const product = await db.query.products.findFirst({
      where: eq(productsTable.id, ctx.paramValues.id),
      with: { category: true },
    });

    if (!product) {
      view.setTitle("Product not found");
      return callout(`No product with id ${ctx.paramValues.id}.`).setTone(
        "warning",
      );
    }

    view
      .setTitle(product.name)
      .setDescription(`Product ${product.id.slice(0, 8)}`);

    const [sales = { sold: 0, revenue: 0, averagePrice: 0, sellers: 0 }] =
      await db
        .select({
          sold: sql<number>`count(*)::int`,
          revenue: sql<number>`coalesce(sum(${orderItems.price}), 0)::float`,
          averagePrice: sql<number>`coalesce(avg(${orderItems.price}), 0)::float`,
          sellers: sql<number>`count(distinct ${orderItems.sellerId})::int`,
        })
        .from(orderItems)
        .where(eq(orderItems.productId, product.id));

    return [
      panel([
        widgets.group([
          widget()
            .setTitle("Units sold", { icon: "orders" })
            .setStat({ value: sales.sold, field: count }),
          widget()
            .setTitle("Revenue", { icon: "revenue" })
            .setStat({ value: sales.revenue, field: amount }),
          widget()
            .setTitle("Average price", { icon: "payments" })
            .setStat({ value: sales.averagePrice, field: amount }),
          widget()
            .setTitle("Sellers", { icon: "customers" })
            .setStat({ value: sales.sellers, field: count }),
        ]),
      ]).setTitle("Sales", { icon: "insights" }),

      panel([
        datalist({
          ...product,
          category:
            product.category === null
              ? null
              : {
                  name: product.category.name,
                  nameEn: prettyCategory(
                    product.category.nameEn ?? product.category.name,
                  ),
                },
        }).setFields([
          ...products.pick("name", "category", "photosQty", "weightG"),
          fields.group(
            "dimensions",
            products.pick("lengthCm", "heightCm", "widthCm"),
            {
              label: "Dimensions",
            },
          ),
        ]),
      ])
        .setTitle("Details", { icon: "products" })
        .setActions([
          visitTo(productEdit, [product.id], { text: "Edit product" }),
        ]),
    ];
  },
);

export default products;
