# Contributing

Thanks for considering a contribution.

## Getting started

```sh
npm install
npm run build:data
npm test
```

## Guidelines

- **Correctness is the product.** Any change to the algorithm must keep all 34
  official test cases passing. If you fix a real-world case the spec test
  vectors miss, add a regression test alongside it.
- **Updating the rules.** Don't hand-edit `src/generated/tables.ts`. Replace the
  `.txt` files in `data/` with the latest Pay.UK release and run
  `npm run build:data`.
- Keep the public API small and tree-shakeable. New behaviour should be an
  explicit, separately importable function rather than an option flag where
  possible.
- Run `npm run typecheck` and `npm test` before opening a PR. CI runs both on
  Node 20 and 22.

## Reporting issues

Please include the sort code, account number (a synthetic/example one), the
result you got and the result you expected. For security issues, see
[SECURITY.md](./SECURITY.md).
