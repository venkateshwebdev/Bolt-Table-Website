import { C, Callout, CodeBlock, DocSection, H3 } from "@/site/ui";

const FEATURES: [string, string][] = [
  ["Virtualization", "Rows are virtualized with TanStack Virtual; columns virtualize automatically above 30 visible columns. Optional dynamic (content-based) row heights."],
  ["Columns", "Drag to reorder, resize (double-click the handle to auto-fit), pin left/right, hide, column picker, multi-level header groups, per-column alignment, localStorage persistence."],
  ["Sorting", "Header click cycles A → Z, Z → A, off. Shift+click builds a multi-column sort. Client or server."],
  ["Filtering", "Per-column text, number-range and date-range filters, custom filterFn, AND/OR filter builder, global search. Client or server."],
  ["Pagination", "Client or server pagination with page-size selector; turns on automatically above 15 rows."],
  ["Rows", "Checkbox/radio selection, expandable rows, master-detail panel, sticky top/bottom pinned rows, drag-to-reorder rows."],
  ["Data shapes", "Row grouping with sum/avg/count/min/max/custom aggregations, tree data with per-level search, filter and sort."],
  ["Editing", "Double-click to edit: text, number, select, date and toggle editors."],
  ["Context menus", "Header and cell right-click / long-press menus with copy, pin, edit and your own items."],
  ["Loading", "Shimmer skeletons, infinite scroll with onEndReached, per-cell lazy loading."],
  ["Look", "Light/dark/auto themes, one accent color, ~35 theme tokens as --bt-* CSS variables, zero-specificity built-in styles, classNames/styles slots, custom icons."],
  ["Localization", "Every built-in string, including pluralized and formatted ones, via the locale prop."],
  ["AI mode", "Natural-language queries that filter, sort, style and rearrange the table through your own server endpoint; optional insights and charts."],
  ["Accessibility", "ARIA grid roles with row/column indices, keyboard sorting and menus, reduced-motion support."],
];

export function OverviewDoc() {
  return (
    <DocSection id="docs-overview" title="Overview">
      <p>
        BoltTable is a virtualized React data table. You pass <C>columns</C> and <C>data</C>; everything else
        (sorting, filtering, pagination, column layout, selection…) works out of the box and can be handed to your
        server or controlled from your app when you need it. Styling is built in: no CSS import, no global styles,
        and every color is a scoped CSS variable.
      </p>
      <p>
        These docs cover <strong>bolt-table 0.3.1</strong>. Coming from 0.1 or 0.2? Nothing in your configuration has
        to change, but read the <a href="#docs-migration" className="underline underline-offset-2">upgrade guide</a>{" "}
        for behavior that did.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {FEATURES.map(([title, body]) => (
          <div key={title} className="rounded-lg border p-3">
            <div className="text-sm font-medium">{title}</div>
            <div className="text-xs text-muted-foreground leading-relaxed mt-1">{body}</div>
          </div>
        ))}
      </div>
      <H3>Core ideas</H3>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          <strong className="text-foreground">Uncontrolled by default.</strong> Sort, filters, search, page, column
          order/width/pinning/visibility live inside the table. Callbacks (<C>onSortChange</C>,{" "}
          <C>onColumnResize</C>, …) tell you what changed.
        </li>
        <li>
          <strong className="text-foreground">Props override user choices when they change.</strong> Column{" "}
          <C>width</C>/<C>hidden</C>/<C>pinned</C> and <C>pagination.current</C>/<C>pageSize</C> act as the starting
          value; the user can change them, and whenever your prop value changes it takes precedence again.
        </li>
        <li>
          <strong className="text-foreground">Client or server, explicitly.</strong> <C>sortMode</C>,{" "}
          <C>filterMode</C> and <C>paginationMode</C> decide whether the table does the work or only reports it to you.
        </li>
      </ul>
    </DocSection>
  );
}

export function InstallationDoc() {
  return (
    <DocSection id="docs-installation" title="Installation">
      <CodeBlock>{`npm install bolt-table @tanstack/react-virtual`}</CodeBlock>
      <p>
        Peer dependencies: <C>react</C> and <C>react-dom</C> <C>&gt;=18</C>, and <C>@tanstack/react-virtual</C>{" "}
        <C>^3.13</C>. There is no stylesheet to import — each table injects its own scoped styles.
      </p>
      <CodeBlock>{`import { BoltTable, type ColumnType } from "bolt-table";`}</CodeBlock>
    </DocSection>
  );
}

export function SizingDoc() {
  return (
    <DocSection id="docs-sizing" title="Sizing & height">
      <p>
        The table is always <C>width: 100%</C>. Its height depends on the parent element:
      </p>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          <strong className="text-foreground">Parent has its own height</strong> (fixed <C>height</C>, a flex/grid
          child with <C>min-height: 0</C>, <C>h-full</C> inside a sized container…): the table fills it and scrolls
          inside. This is what you want for real apps.
        </li>
        <li>
          <strong className="text-foreground">Parent sizes to its content</strong>: the table sizes to its rows, up to
          10 rows (<C>10 × rowHeight</C> plus the header), then scrolls. An empty table reserves about 4 rows for the
          empty state.
        </li>
      </ul>
      <p>
        The table detects this by measuring whether the parent shrinks when the table is taken out of the layout, and
        re-checks with a <C>ResizeObserver</C>. Toolbar, pagination footer and status bar are inside that height.
      </p>
      <CodeBlock>{`// Fills 600px
<div style={{ height: 600 }}>
  <BoltTable columns={columns} data={data} />
</div>

// Fills the remaining space of a flex column
<main className="flex h-screen flex-col">
  <header>…</header>
  <div className="min-h-0 flex-1">
    <BoltTable columns={columns} data={data} />
  </div>
</main>`}</CodeBlock>
      <Callout type="warn" title="autoHeight is gone">
        The old <C>autoHeight</C> prop is ignored (and logs a deprecation warning in development). Give the parent a
        height instead.
      </Callout>
      <H3>Row height</H3>
      <p>
        <C>rowHeight</C> (default <C>40</C>) is fixed per row. With <C>enableDynamicRowHeight</C> cell text wraps and
        each row is measured; <C>rowHeight</C> becomes the minimum. Expanded row panels are always measured (
        <C>expandedRowHeight</C>, default <C>200</C>, is only the estimate before measuring;{" "}
        <C>maxExpandedRowHeight</C> caps the panel and makes it scroll).
      </p>
    </DocSection>
  );
}

export function NextjsDoc() {
  return (
    <DocSection id="docs-nextjs" title="Next.js & SSR">
      <p>
        The published build keeps its <C>"use client"</C> directive, so you can import <C>BoltTable</C> from any file,
        including Server Components. React only lets Server Components pass serializable props to it, though — and most
        tables need functions (<C>render</C>, <C>sorter</C>, callbacks). In practice, render the table from a Client
        Component and pass it the data:
      </p>
      <CodeBlock>{`// app/users/users-table.tsx
"use client";

import { BoltTable, type ColumnType } from "bolt-table";
import type { User } from "@/lib/types";

const columns: ColumnType<User>[] = [
  { key: "name", dataIndex: "name", title: "Name", width: 220 },
  {
    key: "joined",
    dataIndex: "joined",
    title: "Joined",
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
];

export function UsersTable({ users }: { users: User[] }) {
  return (
    <div style={{ height: 600 }}>
      <BoltTable<User> columns={columns} data={users} rowKey="id" />
    </div>
  );
}

// app/users/page.tsx (Server Component)
import { UsersTable } from "./users-table";

export default async function Page() {
  const users = await getUsers();
  return <UsersTable users={users} />;
}`}</CodeBlock>
      <H3>Server rendering</H3>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          The scoped stylesheet is rendered inline and survives React 18 and 19 server rendering unescaped (fixed in
          0.3.1), so the table is styled before hydration.
        </li>
        <li>
          <C>localStorage</C> (column persistence, saved AI filters) is only read on the client, after mount.
        </li>
        <li>
          With <C>theme="auto"</C> the server can't know the visitor's color scheme and renders the light palette;
          dark-mode visitors switch after hydration without a mismatch warning. If your app already knows its theme,
          pass <C>theme="light"</C>/<C>"dark"</C> explicitly to avoid the switch.
        </li>
      </ul>
    </DocSection>
  );
}

export function TypeScriptDoc() {
  return (
    <DocSection id="docs-typescript" title="TypeScript">
      <p>
        <C>BoltTable&lt;T&gt;</C> accepts any object type, including <C>interface</C>s (before 0.3 the row type needed
        an index signature). Type the columns with the same <C>T</C> so <C>render</C>, <C>sorter</C>,{" "}
        <C>filterFn</C> and every callback receive your row type.
      </p>
      <CodeBlock>{`import { BoltTable, type BoltTableProps, type ColumnType } from "bolt-table";

interface Order {
  id: number;
  customer: string;
  total: number;
  placedAt: string;
}

const columns: ColumnType<Order>[] = [
  { key: "customer", dataIndex: "customer", title: "Customer" },
  {
    key: "total",
    dataIndex: "total",
    title: "Total",
    align: "right",
    sorter: (a, b) => a.total - b.total, // a, b: Order
    render: (_value, record) => record.total.toFixed(2),
  },
];

// Reusable wrapper props
type OrdersTableProps = Omit<BoltTableProps<Order>, "columns">;

<BoltTable<Order>
  columns={columns}
  data={orders}
  rowKey="id"
  onRowClick={(order) => open(order.id)} // order: Order
/>;`}</CodeBlock>
      <Callout type="info">
        A cell's <C>render(value, record, index)</C> receives <C>value</C> as <C>unknown</C> (it is read by{" "}
        <C>dataIndex</C> at runtime). Narrow it, or read the typed field from <C>record</C>.
      </Callout>
      <H3>Exported types</H3>
      <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2 text-xs text-muted-foreground">
        {[
          ["BoltTableProps<T>", "All component props"],
          ["ColumnType<T>", "A column (leaf or group)"],
          ["ColumnContextMenuItem", "Header menu item"],
          ["CellContextMenuItem<T>", "Cell menu item"],
          ["RowSelectionConfig<T>", "rowSelection"],
          ["ExpandableConfig<T>", "expandable"],
          ["PaginationType", "pagination"],
          ["RowPinningConfig", "rowPinning"],
          ["RowGroupingConfig<T>", "rowGrouping"],
          ["AggregateFunction", "Grouping aggregations"],
          ["TreeDataConfig<T>", "treeData"],
          ["ConditionalFormatRule<T>", "conditionalFormatting"],
          ["ColumnPersistenceConfig", "columnPersistence"],
          ["SortDirection", `"asc" | "desc" | null`],
          ["RowSelectMethod", `"all" | "single" | "multiple"`],
          ["DataMode", `"client" | "server"`],
          ["DataRecord", "Record<string, unknown>"],
          ["ClassNamesTypes / StylesTypes", "classNames / styles"],
          ["BoltTableTheme / BoltTableThemeOverrides", "Theme tokens"],
          ["BoltTableLocale", "All UI strings"],
          ["BoltTableIcons", "Icon overrides"],
          ["AIResponse / AIOperation / AI*Operation", "AI mode"],
          ["AIOperator / AICondition", "AI conditions"],
          ["BoltTableAIConfig / BoltTableConfig", "Deprecated aiConfig"],
        ].map(([name, desc]) => (
          <div key={name} className="flex gap-2 border-b py-1">
            <code className="font-mono text-foreground">{name}</code>
            <span className="ml-auto text-right">{desc}</span>
          </div>
        ))}
      </div>
      <p>
        Runtime exports besides the component: <C>lightTheme</C>, <C>darkTheme</C> (default token values),{" "}
        <C>defaultLocale</C> and <C>defineConfig</C>. The internal building blocks <C>DraggableHeader</C>,{" "}
        <C>ResizeOverlay</C> and <C>TableBody</C> are also exported but are not a stable public API.
      </p>
    </DocSection>
  );
}
