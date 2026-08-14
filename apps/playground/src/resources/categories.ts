import {
  callout,
  datalist,
  defineResource,
  fields,
  panel,
  table,
} from "@backlit/sdk";

import { from } from "../data/query.ts";

/**
 * The product categories. Products reference these records by name and id; the
 * `products` count is the number of catalog items in each. Rows are read from
 * `data/categories.json` through the query language.
 */
const categories = defineResource("categories", [
  fields.number("id", { label: "ID" }),
  fields.text("name", { label: "Category" }),
  fields.text("slug", { label: "Slug" }),
  fields.number("products", { label: "Products", displayVariant: "integer" }),
]);

/**
 * One category, addressed by its declared param ([[0094]]). It is exported
 * because a product's `category` link targets it — a link target names the
 * view itself, so this const is what turns that column into a link.
 */
export const categoryDetail = categories.view(
  "detail",
  { params: ["id"] },
  (ctx, view) => {
    const category = from("categories")
      .where("id", Number(ctx.paramValues.id))
      .first();

    if (!category) {
      view.setTitle("Category not found");
      return callout(`No category with id ${ctx.paramValues.id}.`).setTone(
        "warning",
      );
    }

    view.setTitle(category.name as string);

    return panel([
      datalist()
        .setFields(categories.pick("name", "slug", "products"))
        .withData(category),
    ]).setTitle("Category", { icon: "categories" });
  },
);

categories.view("list", (_, view) => {
  view.setTitle("Categories").setDescription("How your catalog is organised.");

  const rows = from("categories").all();
  return panel([
    table()
      .setFields(categories.pick("name", "slug", "products"))
      .withData(rows),
  ])
    .setTitle("All categories", { icon: "categories" })
    .setDescription(`${rows.length} in total`);
});

export default categories;
