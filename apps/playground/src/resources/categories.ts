import { z } from "zod";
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
  ["id"],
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
      datalist(category)
        .setFields(categories.pick("name", "slug", "products")),
    ]).setTitle("Category", { icon: "categories" });
  },
);

/**
 * How categories are found by name. An agent searches here before it adds
 * one, so a category that exists is never added twice. An empty query
 * returns the first few, so the agent can also list them.
 */
categories
  .lookup("search", (ctx, lookup) => {
    const searchQuery = ctx.searchQuery.trim().toLowerCase();
    const rows = (from("categories").all() as { name: string }[]).filter(
      (category) =>
        searchQuery === "" || category.name.toLowerCase().includes(searchQuery),
    );

    return lookup
      .setFields(categories.pick("id", "name", "slug"))
      .withData(rows.slice(0, 8));
  })
  .setAgentOptions({
    description: "Find categories by name. Returns id, name, and slug.",
    search: true,
  });

/**
 * What a new category must arrive as. A name that exists is refused with a
 * field error, which is the same answer a form gets and the same answer an
 * agent reads. Nowhere to write yet — the data set is a JSON file — so a
 * payload that survives the check answers with a notification.
 */
categories
  .action(
    "create",
    z.object({
      name: z.string().min(2),
      slug: z.string().min(2).optional(),
    }),
    async (ctx) => {
      const taken = from("categories").all() as { name: string }[];
      const name = ctx.data.name.trim().toLowerCase();

      if (taken.some((category) => category.name.toLowerCase() === name)) {
        ctx.fail(
          { name: "A category with this name already exists." },
          { code: "E_CATEGORY_TAKEN" },
        );
      }

      return ctx.refresh().notify({
        text: `${ctx.data.name} was added.`,
        tone: "success",
      });
    },
  )
  .setAgentOptions({
    description:
      "Add a new product category. Search first; a name that exists is refused.",
  });

categories.view("list", (_, view) => {
  view.setTitle("Categories").setDescription("How your catalog is organised.");

  const rows = from("categories").all();
  return panel([
    table(rows)
      .setFields(categories.pick("name", "slug", "products")),
  ])
    .setTitle("All categories", { icon: "categories" })
    .setDescription(`${rows.length} in total`);
});

export default categories;
