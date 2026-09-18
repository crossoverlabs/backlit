# 0185. Switch areas from the brand menu

- Status: Accepted; closes the area selector that [[0066]] deferred
- Date: 2026-09-17

## Context

An app groups its resources into areas. The manifest type says that a primary
admin and a settings area are two areas of one app, not two apps. The sidebar
shows the navigation of the area that owns the current resource ([[0066]]).

The shell has no control that opens a different area. [[0066]] deferred the area
selector. An app with two areas can show the second area only when a person
types its address.

The newsletter demo needs a settings area with one page for each kind of
setting. It is the first app that needs a second area.

Three facts limit the design.

- The manifest identifies an area only by its key, for example `main` or
  `settings`. A key is not text for a person.
- The brand row of the sidebar names nothing to go to, so it renders a `div`.
  The sidebar story of the design system already composes the brand row as the
  trigger of a dropdown menu.
- The design system has a `ThemeProvider` and a `useTheme` hook, but the shell
  does not mount the provider and has no control for the colour mode.

The navigation of an area can point only at the resources of that area. The
`AppConfig` type enforces this. Thus a navigation entry cannot be the control
that opens a different area.

## Decision

### An area has a label and can have an icon

The area configuration takes a required `label`. `ManifestArea` gets the same
property. The label is the text a person reads for the area.

The area configuration also takes an optional `icon`. It is an icon name that
the client resolves through the icon registry, the same as the icon of a
navigation entry ([[0052]]).

### The first area is the main area

The main area is the first authored area. This is the rule that `useArea`
already uses when the address identifies no resource ([[0066]]). There is no
flag that marks an area as main.

### The address of an area

The address of an area is the first entry of its navigation. A navigation view
has no parameters ([[0094]]), so the entry is always a complete address. An
area with no navigation has no address. The brand menu does not list it.

### The brand row opens a menu

`BacklitBrand` renders the brand row as the trigger of a dropdown menu, composed
as the sidebar story composes it. The menu has two groups.

- **The areas.** One item for each area that has an address, except the current
  area. An item shows the icon and the label of the area. It is a link, drawn
  through the host link component ([[0065]]). It is a plain menu item and not a
  radio item, because it opens an address and does not hold a selection. The
  group is absent when it has no items. The group has no label. An area is a
  term of the app definition. A person reads an item as a place to open, for
  example "Settings", and does not need to know that it is an area.
- **Theme.** One row that has the name of the setting and a segmented control.
  The control has one icon for each colour mode: light, dark, and system. It is
  a radio group, because the three values exclude each other and the control
  must show which one is active. A selection does not close the menu, so a
  person sees the result.

An app with one area gets the Theme row only.

The segmented control is a new part of the dropdown menu of the design system:
`DropdownMenuSegmentedRadioGroup` and `DropdownMenuSegmentedRadioItem`. The
radio item that the design system had shows a label and a check mark, and it
cannot show a row of icons.

### The logo can have a file for the dark colour mode

`AppPreferences` takes an optional `logoDark`. The shell draws the logo as an
image, so the colours of the page cannot change it, and a logo with dark parts
is not visible on a dark sidebar. When the app gives `logoDark`, the brand row
draws the two images and CSS shows the one for the current mode. The selection
is CSS and not a read of the theme, so the correct file shows before React
runs.

### A non-main area has a back row

When the current area is not the main area, the sidebar header shows a back row
in the place of the brand row. The row has a back icon and the text "Back to"
with the label of the main area. It is a link to the address of the main area.
On the collapsed rail the row shows the icon only, and its tooltip has the same
text.

An area that is not the main area is a place a person visits and leaves. The
brand row and its menu belong to the main area. This is the pattern of the
settings of Linear.

The navigation below the header is the navigation of the current area, with no
other change. The main area has no back row. When the main area has no address,
the back row cannot go anywhere, and the sidebar keeps the brand row.

### The shell mounts the theme provider

`BacklitApp` mounts `ThemeProvider`. The shell owns the control, so the shell
owns the provider. The host keeps the theme script in its HTML document, because
only the document can set the mode before the first paint.

## Consequences

- An app gets a second area with no host code. It declares the area and its
  label on the server.
- The area configuration has a new required property. Each existing app must add
  a label to each area.
- A person goes to an area from the brand menu and returns with the back row.
  The back row always goes to the main area, not to the previous area.
- The brand menu is available only in the main area. To change the colour mode,
  or to go from one non-main area to a different one, a person goes back to the
  main area first.
- A wordmark brand row is not drawn on the collapsed rail, so the brand menu is
  not available there. The back row is available on the rail. A person who is in
  the main area must expand the sidebar to open a different area.
- The brand row was not interactive and now is. An app with one area still gets
  the menu, for the Theme row.
- An area with no navigation is reachable only by its address. This is the
  behaviour of today.
- Footer links remain deferred.
