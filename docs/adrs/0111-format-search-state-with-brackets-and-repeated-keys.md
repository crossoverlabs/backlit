# 0111. Format search state with brackets and repeated keys

- Status: Accepted; the URL format of [[0110]]; depth changed by [[0124]]
  (2026-08-15)
- Date: 2026-08-13

## Context

The flat search state ([[0110]]) needs one query string format, used in the
browser URL and in the API request URL. Libraries that convert query strings
exist, but `qs` is old and heavy, and the format needs exactly one nesting
level.

## Decision

The format is the bracket convention, one level deep:

```
?status=active&queue[status]=paid&queue[status]=pending
```

- A root value goes under its plain name.
- A zone's value goes under `zone[name]`.
- An array writes one repeated key per member.

`picoquery` does the conversion, with one fixed configuration: `index`
nesting and `repeat` arrays. Two functions, `parseSearchParams` and
`stringifySearchParams`, hold that configuration and two adjustments:

- `parseSearchParams` accepts a leading `?`, because `location.search` and
  `new URL().search` carry one.
- `stringifySearchParams` writes the brackets literally, not
  percent-encoded. The library nests on literal brackets only, and the
  literal form is what makes the two functions round-trip. Values stay fully
  encoded.

The two functions exist twice — in `@backlit/ui` and in `@backlit/sdk` —
because the contract package holds types only. The `SearchParams` type lives
in the contract. The two copies must stay equal, and each package's tests
pin the same rules.

One round-trip exception is accepted: a one-member array comes back as a
string. The URL cannot state the difference, and every filter kind accepts
both forms.

## Consequences

- The browser URL and the API request URL read the same.
- A host, the client, and the kernel each call the two functions from a
  package they already depend on.
- Zone and filter names must not contain brackets, separators, or percent
  signs. The name rule refuses these characters at declaration.

## Amendment (2026-08-15)

[[0124]] puts a registered atom keyword at the root of every key, so the
format is up to three levels deep:

```
?f[name]=virk&p[page]=2&f[orders][date-range]=aa..bb
```

The bracket convention, the `picoquery` configuration, the repeated-key
arrays, and the literal brackets do not change. The name rule extends to
keywords and field names.
