import { defineResource, fields, panel, table } from "@backlit/sdk";

import { app } from "../app.ts";

/**
 * The app's own presentation settings, read back as a resource. It reaches for
 * the app rather than a data file because the app *is* its data source — and it
 * may do so safely: resources are held behind lazy loaders, so `app.ts` has
 * finished evaluating long before this module is imported.
 *
 * Preferences are a flat object, not a collection, so they are projected into
 * setting/value rows here. That projection is the resource's own business; what
 * reaches a renderer is an ordinary table.
 */
const preferences = defineResource("preferences", [
  fields.text("setting", { label: "Setting" }),
  fields.text("value", { label: "Value" }),
]);

preferences.view("list", (_, view) => {
  view.setTitle("Preferences").setDescription("How this app presents itself.");

  const authored = app.toManifest().preferences;

  const rows = [
    ...(authored.title ? [{ setting: "Title", value: authored.title }] : []),
    ...(authored.logo ? [{ setting: "Logo", value: authored.logo }] : []),
  ];

  return panel([
    table().setFields(preferences.pick("setting", "value")).withData(rows),
  ])
    .setTitle("Settings", { icon: "settings" })
    .setDescription("What this store is configured with");
});

export default preferences;
