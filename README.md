# bolt-table website

Source of [bolt-table.vercel.app](https://bolt-table.vercel.app/) — live examples, documentation and a props playground for [bolt-table](https://www.npmjs.com/package/bolt-table).

The library itself lives at [venkateshwebdev/Bolt-Table](https://github.com/venkateshwebdev/Bolt-Table).

## Develop

```bash
pnpm install
pnpm dev       # http://localhost:5173
pnpm build     # type-check + production build
pnpm lint
```

## Structure

```
src/
  App.tsx            Layout: header, hero, tabs, sidebar navigation
  Playground.tsx     Interactive props playground with code generation
  data.ts            Deterministic demo data (monitors)
  site/              Shared pieces: UI helpers, demo columns, theme context, offline AI stub
  examples/          Live examples, one array per sidebar group (core, columns, rows, display)
  docs/              Docs tab (guides, API reference, migration) and Quick Start
```

Adding an example: write a component that renders `<ExampleSection>` with a `<DemoFrame>`, then add `{ id, label, Component }` to the array exported by the matching file in `src/examples/`. Pass `theme={useTableTheme()}` so the table follows the site's dark-mode toggle.

The AI demos use `src/site/mockAI.ts`, a small offline parser, so the site never ships an API key. Real apps call their model from a server inside `onAIQuery`.
