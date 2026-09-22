import { defineResource, fields } from "@backlit/sdk";

import { from } from "../data/query.ts";

/**
 * The countries a shipping address can name. Reference data, read from
 * `data/countries.json`: a resource rather than an enum so a state or a city
 * can point at it, and so an operator could edit the list one day.
 */
const countries = defineResource("countries", [
  fields.text("code", { label: "Code" }),
  fields.text("name", { label: "Name" }),
]);

/**
 * The complete country list, for a closed select ([[0154]]). It takes no
 * params and ignores the search query: three records need no search.
 */
export const countriesLookup = countries.lookup("picker").use((_, lookup) =>
  lookup
    .setFields(countries.pick("code", "name"))
    .withData(from("countries").all()));

export default countries;
