# Architecture page draft

**Review state:** Provisional hero directions. Select one direction before section copy
starts. All text inside the hero layouts is proposed public copy.

## Direction A: The runtime transformation

### Public copy

**Headline**

Describe the UI in server-side code. Backlit renders it.

**Support copy**

Define pages, tables, forms, actions, and navigation with one TypeScript API. Backlit
turns those definitions into JSON and renders them through its clients—starting with
Web.

**Primary action**

Inspect a demo and its code

**Secondary action**

Read the docs

### Desktop layout

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Describe the UI in server-side      ┌─ Backlit definition ────────────────┐  │
│ code. Backlit renders it.           │ categories.view("list", …)          │  │
│                                      │   return table(rows)                 │  │
│ Define pages, tables, forms,         │     .setFields(categories.pick(…))  │  │
│ actions, and navigation with         └─────────────────────────────────────┘  │
│ one TypeScript API. Backlit                           │                        │
│ turns those definitions into JSON                    ▼                        │
│ and renders them through its             ┌─ Protocol JSON ────────────────┐  │
│ clients—starting with Web.                │ view · table · fields · rows   │  │
│                                           └────────────────────────────────┘  │
│ [ Inspect a demo and its code ]                       │                        │
│ [ Read the docs ]                                     ▼                        │
│                                           ┌─ Backlit Web ──────────────────┐  │
│                                           │ Categories                     │  │
│                                           │ Name · Products · Sold · Rev.  │  │
│                                           └────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```

The proof visual uses a real definition, reduced protocol JSON, and the rendered
screen. It previews the first two stops of the tour without explaining them in the
hero copy.

### Narrow-screen behavior

```text
Describe the UI in server-side code.
Backlit renders it.

Define pages, tables, forms, actions,
and navigation with one TypeScript API…

[ Inspect a demo and its code ]
[ Read the docs ]

┌ Backlit definition ┐
└─────────────────────┘
          ↓
┌ Protocol JSON ──────┐
└─────────────────────┘
          ↓
┌ Backlit Web ────────┐
└─────────────────────┘
```

### Strength

This direction gives the fastest technical orientation and opens the tour naturally.

### Risk

The headline does not state the cost of the abstraction. The next tour stop must make
that tradeoff explicit before the page moves into protocol details.

## Direction B: The honest tradeoff

### Public copy

**Headline**

Give up the frontend work. Keep the escape hatches.

**Support copy**

Backlit handles the tables, forms, actions, navigation, and state that operational
software repeats. Use React extensions or a complete custom page when the shared
vocabulary stops paying for itself.

**Primary action**

See how Backlit works

**Secondary action**

Inspect a demo and its code

### Desktop layout

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Give up the frontend work.          LESS FRONTEND WORK       MORE CONTROL    │
│ Keep the escape hatches.                                                     │
│                                     ┌──────────────────────────────────────┐ │
│ Backlit handles the tables,         │ Standard Backlit page               │ │
│ forms, actions, navigation,         ├──────────────────────────────────────┤ │
│ and state that operational          │ Backlit + React extension           │ │
│ software repeats.                   ├──────────────────────────────────────┤ │
│                                     │ Complete custom React page          │ │
│ Use React extensions or a           └──────────────────────────────────────┘ │
│ complete custom page when the                                                │
│ shared vocabulary stops paying                                               │
│ for itself.                                                                  │
│                                                                              │
│ [ See how Backlit works ] [ Inspect a demo and its code ]                    │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Narrow-screen behavior

The headline, support copy, and actions appear first. The three control levels stack
below them. The labels `less frontend work` and `more control` remain attached to the
progression.

### Strength

This is the most candid direction. It answers the main cost of SDUI before the visitor
has to ask.

### Risk

It starts with the escape hatch before it explains the standard Backlit path. It can
make the abstraction sound limiting before the page shows what it removes.

## Direction C: The complete tour

### Public copy

**Headline**

Start with one TypeScript API. Go as far as the product needs.

**Support copy**

Follow a Backlit definition through JSON protocol, package-provided UI, multiple
clients, custom primitives, and complete React pages.

**Primary action**

Take the architecture tour

**Secondary action**

Inspect a demo and its code

### Desktop layout

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│              Start with one TypeScript API.                                  │
│              Go as far as the product needs.                                 │
│                                                                              │
│ Follow a Backlit definition through JSON protocol, package-provided UI,      │
│ multiple clients, custom primitives, and complete React pages.               │
│                                                                              │
│ [ Take the architecture tour ] [ Inspect a demo and its code ]               │
│                                                                              │
│  TypeScript API → JSON → Packages → Clients → Extensions → React pages       │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Narrow-screen behavior

The tour rail becomes a vertical list below the actions:

```text
TypeScript API
      ↓
JSON protocol
      ↓
Package-provided UI
      ↓
Web · Mobile next · MCP next
      ↓
Extensions
      ↓
Custom React pages
```

### Strength

This direction makes the page structure immediately visible and gives the visitor a
clear reason to continue.

### Risk

It explains the page more than the product. `Take the architecture tour` is also a
weaker action than opening real proof.

## Recommendation

Select **Direction A**.

It gives the best five-second orientation, begins with the standard Backlit path, and
uses real product proof as the hero visual. The page can then make the tradeoff explicit
before it moves through packages, clients, extensions, and custom React pages.

Direction B contains the strongest line about the tradeoff. Keep that energy for the
extensions and custom-page part of the tour. Direction C is useful as an internal
layout summary, but its public copy is too self-referential for the hero.
