import { defineResource, fields } from "@backlit/sdk";

import { from } from "../data/query.ts";
import countries from "./countries.ts";

/**
 * The states of a country. Each record points at its country by code, which
 * is what the lookup below filters on.
 */
const states = defineResource("states", [
  fields.text("code", { label: "Code" }),
  fields.text("name", { label: "Name" }),
  fields.ref("country", () => countries, { label: "Country", display: "name" }),
]);

/**
 * The states of one country ([[0154]]). The param is the country code the
 * person picked beside the state field; the consumer supplies it as an arg.
 */
export const statesLookup = states.lookup(
  "byCountry",
  { params: ["country"] },
  (ctx, lookup) =>
    lookup
      .setFields(states.pick("code", "name"))
      .withData(from("states").where("country", ctx.paramValues.country).all()),
);

export default states;
