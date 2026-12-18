import type { ReactNode } from "react";
import { C, Callout, CodeBlock, H3 } from "@/site/ui";

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold tracking-tight flex items-center gap-3">
        <span className="flex size-7 items-center justify-center rounded-full border text-sm font-mono">{n}</span>
        {title}
      </h2>
      <div className="space-y-3 text-sm leading-relaxed [&>p]:text-muted-foreground">{children}</div>
    </section>
  );
}

const link = "underline underline-offset-2";

export default function QuickStart() {
  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Quick start</h1>
        <p className="text-sm text-muted-foreground">
          From install to a sortable, filterable, paginated table with selection in a few minutes. Every snippet works
          with bolt-table 0.3.1.
        </p>
      </div>

      <Step n={1} title="Install">
        <CodeBlock>{`npm install bolt-table @tanstack/react-virtual`}</CodeBlock>
        <p>
          Requires React 18 or newer. No CSS import — styles are injected and scoped per table.
        </p>
      </Step>

      <Step n={2} title="Render a table">
        <CodeBlock>{`import { BoltTable, type ColumnType } from "bolt-table";

interface User {
  id: string;
  name: string;
  email: string;
  age: number;
}

const columns: ColumnType<User>[] = [
  { key: "name", dataIndex: "name", title: "Name", width: 200 },
  { key: "email", dataIndex: "email", title: "Email", width: 280 },
  { key: "age", dataIndex: "age", title: "Age", width: 80, align: "right" },
];

const users: User[] = [
  { id: "1", name: "Alice", email: "alice@example.com", age: 28 },
  { id: "2", name: "Bob", email: "bob@example.com", age: 34 },
  { id: "3", name: "Charlie", email: "charlie@example.com", age: 22 },
];

export default function App() {
  return <BoltTable<User> columns={columns} data={users} rowKey="id" />;
}`}</CodeBlock>
        <p>
          That's already interactive: click a header to sort, right-click it for filter/pin/hide, drag headers to
          reorder, drag their edges to resize, and search from the toolbar.
        </p>
      </Step>

      <Step n={3} title="Give it a height">
        <p>
          The table fills a parent that has its own height and scrolls inside it. Without one it grows with its rows,
          up to 10, then scrolls.
        </p>
        <CodeBlock>{`<div style={{ height: 500 }}>
  <BoltTable<User> columns={columns} data={users} rowKey="id" />
</div>`}</CodeBlock>
      </Step>

      <Step n={4} title="Sorting, filters, pagination, selection">
        <H3>Sorting</H3>
        <p>
          On by default. Customize per column with <C>sorter</C>, or turn on Shift+click multi-sort:
        </p>
        <CodeBlock>{`{ key: "age", dataIndex: "age", title: "Age", sorter: (a, b) => a.age - b.age }

<BoltTable multiSort … />`}</CodeBlock>
        <H3>Filters</H3>
        <p>
          Text filters are on by default (right-click a header → Filter Column). Use range filters for numbers and
          dates, or add the filter builder:
        </p>
        <CodeBlock>{`{ key: "age", dataIndex: "age", title: "Age", filterType: "numberRange" },
{ key: "joined", dataIndex: "joined", title: "Joined", filterType: "dateRange" },

<BoltTable enableFilterBuilder … />`}</CodeBlock>
        <H3>Pagination</H3>
        <p>
          Turns on automatically above 15 rows. Configure it, or pass <C>false</C> to scroll everything:
        </p>
        <CodeBlock>{`<BoltTable pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }} … />`}</CodeBlock>
        <H3>Selection</H3>
        <CodeBlock>{`const [selected, setSelected] = useState<React.Key[]>([]);

<BoltTable<User>
  columns={columns}
  data={users}
  rowKey="id"
  rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys) }}
/>`}</CodeBlock>
      </Step>

      <Step n={5} title="Server-side data">
        <p>
          Tell the table what your server does; it then reports changes instead of doing the work:
        </p>
        <CodeBlock>{`<BoltTable<User>
  columns={columns}
  data={pageRows}                 // just the current page
  rowKey="id"
  isLoading={loading}
  sortMode="server"
  filterMode="server"
  paginationMode="server"
  pagination={{ current: page, pageSize, total }}
  onPaginationChange={(p, size) => { setPage(p); setPageSize(size); }}
  onSortChange={(key, direction) => setSort({ key, direction })}
  onFilterChange={(filters) => setFilters(filters)}
  onGlobalSearchChange={(q) => setSearch(q)}
/>`}</CodeBlock>
        <Callout type="tip">
          Always set the modes explicitly. Passing <C>onSortChange</C> or <C>onFilterChange</C> alone still switches
          that feature to server mode for backwards compatibility (with a development warning).
        </Callout>
      </Step>

      <Step n={6} title="Theme it">
        <CodeBlock>{`<BoltTable
  theme="auto"                 // "auto" | "light" | "dark"
  accentColor="#7c3aed"        // any CSS color
  themeOverrides={{ headerBg: "#f5f3ff", radius: "6px" }}
  className="rounded-lg border"
  …
/>`}</CodeBlock>
        <p>
          Every color is a <C>--bt-*</C> CSS variable scoped to that table, and built-in styles have zero specificity,
          so your own classes win without <C>!important</C>.
        </p>
      </Step>

      <Step n={7} title="Next.js">
        <p>
          The package keeps its <C>"use client"</C> directive. Because columns usually contain functions (
          <C>render</C>, <C>sorter</C>) and you'll pass callbacks, render the table from a Client Component (
          <C>"use client"</C> at the top of the file) and pass it data fetched in a Server Component.
        </p>
      </Step>

      <div className="rounded-lg border p-4 text-sm text-muted-foreground space-y-1">
        <div className="font-medium text-foreground">Next steps</div>
        <p>
          See every feature live in the <a href="#examples" className={link}>Examples</a> tab, try props in the{" "}
          <a href="#playground" className={link}>Playground</a>, and read the{" "}
          <a href="#docs" className={link}>Docs</a> for guides and the full API reference. Upgrading from 0.1/0.2?
          Start with the <a href="#docs-migration" className={link}>upgrade guide</a>.
        </p>
      </div>
    </div>
  );
}
