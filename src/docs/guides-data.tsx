import { C, Callout, CodeBlock, DocSection, H3, PropTable } from "@/site/ui";

export function ColumnsDoc() {
  return (
    <DocSection id="docs-columns" title="Columns">
      <p>
        A column needs a unique <C>key</C> and a <C>title</C>. <C>dataIndex</C> names the row property the column
        shows; when omitted the table reads <C>record[key]</C>. Sorting, default filtering, global search, conditional
        formatting, aggregations, copy and editing all read the same property.
      </p>
      <CodeBlock>{`const columns: ColumnType<Employee>[] = [
  { key: "name", dataIndex: "name", title: "Name", width: 220, defaultPinned: "left" },
  { key: "email", dataIndex: "email", title: "Email", width: 260, copy: true },
  {
    key: "salary",
    dataIndex: "salary",
    title: "Salary",
    align: "right",                // cells and header
    filterType: "numberRange",
    render: (value) => "$" + Number(value).toLocaleString(),
  },
  { key: "notes", dataIndex: "notes", title: "Notes", defaultHidden: true },
];`}</CodeBlock>
      <H3>Widths</H3>
      <p>
        <C>width</C> is in pixels and defaults to <C>150</C>. The last visible column stretches to fill leftover space
        (its <C>width</C> is the minimum). Users resize by dragging the right edge of a header (minimum 40px);
        double-clicking the edge auto-fits the column to its header and the rendered cells (60–800px). Pinned columns
        can't be resized or dragged.
      </p>
      <H3>Rendering cells</H3>
      <p>
        Without <C>render</C>, strings and numbers render as-is, booleans as <C>true</C>/<C>false</C>, <C>Date</C>s with{" "}
        <C>toLocaleString()</C>, arrays comma-separated and objects as JSON. <C>render(value, record, index)</C>{" "}
        returns any React node; <C>index</C> is the row's position in the rendered list (the current page). Truncated
        text gets a native tooltip on hover. <C>className</C> and <C>style</C> apply to every cell of the column (and its
        header). <C>shimmerRender</C> customizes the loading skeleton.
      </p>
      <H3>Alignment</H3>
      <p>
        <C>align</C> aligns cells and, unless <C>headerAlign</C> is set, the header. Right-aligned headers put the
        sort/filter indicators before the title so the title lines up with the numbers.
      </p>
      <H3>Column groups</H3>
      <p>
        A column with <C>children</C> becomes a header group spanning its leaf columns; groups can nest to any depth.
        Groups don't render cells, and a group's <C>title</C>, <C>className</C> and <C>style</C> apply to its header
        cell. <C>hidden</C>, <C>pinned</C>, <C>defaultHidden</C> and <C>defaultPinned</C> on a group apply to every
        leaf that doesn't set its own. Columns can only be dragged among siblings of the same group.
      </p>
      <CodeBlock>{`const columns: ColumnType<Row>[] = [
  { key: "name", dataIndex: "name", title: "Name" },
  {
    key: "contact",
    title: "Contact",
    children: [
      { key: "email", dataIndex: "email", title: "Email" },
      { key: "phone", dataIndex: "phone", title: "Phone" },
    ],
  },
];`}</CodeBlock>
      <H3>Hidden & pinned: initial vs. app-driven</H3>
      <p>
        <C>defaultHidden</C>/<C>defaultPinned</C> set the starting state; afterwards only the user changes it.{" "}
        <C>hidden</C>/<C>pinned</C> (and <C>width</C>) are driven by your app: the user can still change them, but
        whenever your value changes it wins again. Users hide columns from the header menu or the toolbar's column
        picker, and pin from the header menu (a pinned header also shows an unpin button). Pinned columns can't be
        hidden until unpinned.
      </p>
      <PropTable
        rows={[
          { name: "onColumnResize", type: "(columnKey, newWidth) => void", description: "After a resize or auto-fit." },
          { name: "onColumnOrderChange", type: "(newOrder: string[]) => void", description: "After a header drop. Leaf column keys in the new order." },
          { name: "onColumnPin", type: '(columnKey, pinned: "left" | "right" | false) => void', description: "When the user pins or unpins." },
          { name: "onColumnHide", type: "(columnKey, hidden: boolean) => void", description: "When the user hides or shows a column." },
          { name: "hideGripIcon", type: "boolean", default: "false", description: "Hides the drag grip in headers (columns stay draggable)." },
          { name: "showColumnSettings", type: "boolean", default: "true", description: "Shows the column picker button in the toolbar." },
          { name: "columnSettingsLabel", type: "ReactNode", default: '"Columns"', description: "Label of the column picker button." },
        ]}
      />
      <p>
        See also <a href="#docs-persistence" className="underline underline-offset-2">Column persistence</a> and the
        full <a href="#docs-api-column" className="underline underline-offset-2">ColumnType reference</a>.
      </p>
    </DocSection>
  );
}

export function SortingDoc() {
  return (
    <DocSection id="docs-sorting" title="Sorting">
      <p>
        Every column is sortable unless it sets <C>sortable: false</C>. Clicking a header cycles{" "}
        <strong>A → Z</strong> (ascending), <strong>Z → A</strong> (descending), then off. The header menu has explicit
        "Sort A → Z" / "Sort Z → A" items; picking the active one again clears it. From the keyboard, focus a header
        and press Enter or Space.
      </p>
      <H3>Multi-sort</H3>
      <p>
        With <C>multiSort</C>, Shift+click (or Shift+Enter) adds a column to the sort; the header shows each column's
        priority. A plain click replaces the whole sort with that column. <C>onMultiSortChange</C> receives the full
        list.
      </p>
      <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  multiSort
  onMultiSortChange={(sorts) => console.log(sorts)}
  // [{ columnKey: "dept", direction: "asc" }, { columnKey: "salary", direction: "desc" }]
/>`}</CodeBlock>
      <H3>Comparators</H3>
      <p>
        The built-in comparator compares numbers numerically, <C>Date</C>s chronologically, booleans false-first and
        everything else as strings in natural, case-insensitive order (<C>"item 2"</C> before <C>"item 10"</C>).
        Empty values (<C>null</C>/<C>undefined</C>) always go last, in both directions. The sort is stable.
      </p>
      <p>
        Pass <C>sorter: (a, b) =&gt; number</C> for custom ordering. It receives whole records; write it ascending —
        the table flips it for descending.
      </p>
      <CodeBlock>{`const PRIORITY = { low: 0, medium: 1, high: 2 } as const;

{
  key: "priority",
  dataIndex: "priority",
  title: "Priority",
  sorter: (a, b) => PRIORITY[a.priority] - PRIORITY[b.priority],
}`}</CodeBlock>
      <H3>Server-side sorting</H3>
      <p>
        With <C>sortMode="server"</C> the table only tracks the sort indicator and reports changes; <C>data</C> is
        rendered in the order you pass it.
      </p>
      <CodeBlock>{`<BoltTable
  sortMode="server"
  onSortChange={(columnKey, direction) => {
    // direction: "asc" | "desc" | null (cleared)
    setSort(direction ? { columnKey, direction } : null);
  }}
  data={rowsFromServer}
  columns={columns}
/>`}</CodeBlock>
      <Callout type="warn" title="Set sortMode explicitly">
        For backwards compatibility, passing <C>onSortChange</C> without <C>sortMode</C> still switches the table to
        server sorting (and logs a development warning). If you only want to observe a client-side sort, pass{" "}
        <C>sortMode="client"</C>.
      </Callout>
      <Callout type="info">
        The sort state is internal: there is no prop to set an initial or controlled sort. If your data arrives
        pre-sorted, the headers simply show no indicator until the user sorts. Sorts on columns removed from{" "}
        <C>columns</C> are dropped and reported as <C>onSortChange(key, null)</C>.
      </Callout>
      <p>
        Sort icons can be replaced with <C>icons.sortAsc</C>/<C>icons.sortDesc</C> and recolored with the{" "}
        <C>sortIcon</C> theme token. Row drag-and-drop is disabled while a sort is active.
      </p>
    </DocSection>
  );
}

export function FilteringDoc() {
  return (
    <DocSection id="docs-filtering" title="Filtering & search">
      <p>
        Column filters live in the header menu: right-click a header (long-press on touch, Shift+F10 or the Menu key
        on a focused header) and choose <strong>Filter Column</strong>. An active filter shows a filter icon in the
        header and a "Filtered: …" summary plus <strong>Clear Filter</strong> in the menu. Any change to filters or
        search returns to page 1 and scrolls to the top.
      </p>
      <H3>Filter types</H3>
      <PropTable
        rows={[
          {
            name: '"text" (default)',
            type: "text input",
            description: (
              <>
                Applies on Enter. Case-insensitive "contains" match. Also understands an operator prefix:{" "}
                <C>eq:</C>, <C>neq:</C>, <C>contains:</C>, <C>startsWith:</C>, <C>endsWith:</C> (text) and <C>gt:</C>,{" "}
                <C>gte:</C>, <C>lt:</C>, <C>lte:</C> (numeric; <C>Date</C> cells compare by timestamp), e.g.{" "}
                <C>gte:100</C>.
              </>
            ),
          },
          {
            name: '"numberRange"',
            type: "min / max inputs",
            description: "Inclusive. Either side may be empty. Applies on Enter or the Apply button; clearing both inputs removes the filter.",
          },
          {
            name: '"dateRange"',
            type: "from / to date pickers",
            description: "Inclusive, compared by local calendar day. Cells may be Date objects, timestamps or date strings. Applies on Enter or Apply.",
          },
        ]}
      />
      <p>
        Set <C>filterable: false</C> on a column to remove its filter, or <C>disabledFilters</C> on the table to remove
        filtering from every header menu.
      </p>
      <H3>Custom filter logic</H3>
      <p>
        <C>filterFn(filterValue, record, dataIndex)</C> replaces the built-in matching for a column. It receives the
        raw filter string — for range columns that is <C>"from..to"</C> (either side may be empty).
      </p>
      <CodeBlock>{`{
  key: "tags",
  dataIndex: "tags",
  title: "Tags",
  filterFn: (value, record) =>
    record.tags.some((tag) => tag.toLowerCase() === value.toLowerCase()),
}`}</CodeBlock>
      <H3>Filter builder</H3>
      <p>
        <C>enableFilterBuilder</C> adds a <strong>Filters</strong> button to the toolbar that opens a drawer for
        building AND/OR rules (column + operator + value). Operators: contains, equals, not equals, greater/less
        (or equal), starts with, ends with. Rules apply when the user clicks <strong>Apply Filters</strong> and combine
        with column filters (both must match); <strong>Clear All</strong> removes builder rules and column filters. The
        builder is client-side only and is hidden when <C>filterMode="server"</C>.
      </p>
      <H3>Global search</H3>
      <p>
        The toolbar search box matches rows where any <em>visible</em> column's value contains the query
        (case-insensitive). Hidden columns are skipped; columns that only have a <C>key</C> are included. Filtering is
        deferred so typing stays responsive on large data sets. Escape clears the box; <C>hideGlobalSearch</C> removes
        it.
      </p>
      <p>
        To control it — e.g. to sync it with the URL or your own input — pass <C>globalSearchValue</C> and update it
        from <C>onGlobalSearchChange</C>:
      </p>
      <CodeBlock>{`const [query, setQuery] = useState("");

<BoltTable
  columns={columns}
  data={data}
  globalSearchValue={query}
  onGlobalSearchChange={setQuery}
/>`}</CodeBlock>
      <H3>Server-side filtering</H3>
      <p>
        With <C>filterMode="server"</C> the table neither filters nor searches. It reports column filters as a{" "}
        <C>{"{ [columnKey]: value }"}</C> object to <C>onFilterChange</C> (values use the formats above:{" "}
        <C>"acme"</C>, <C>"gte:100"</C>, <C>"10..50"</C>, <C>"2024-01-01..2024-03-31"</C>) and the search text to{" "}
        <C>onGlobalSearchChange</C>.
      </p>
      <CodeBlock>{`<BoltTable
  filterMode="server"
  onFilterChange={(filters) => setFilters(filters)}
  onGlobalSearchChange={(q) => setSearch(q)}
  data={rowsFromServer}
  columns={columns}
/>`}</CodeBlock>
      <Callout type="warn" title="Set filterMode explicitly">
        <C>onFilterChange</C> without <C>filterMode</C> still means server-side column filters (legacy inference, with a
        development warning) — but in that inferred mode the global search keeps filtering on the client. Pass{" "}
        <C>filterMode="server"</C> to hand both to your server, or <C>"client"</C> to only observe filter changes.
      </Callout>
    </DocSection>
  );
}

export function PaginationDoc() {
  return (
    <DocSection id="docs-pagination" title="Pagination">
      <p>
        When <C>pagination</C> is omitted, the footer appears automatically once <C>data</C> has more than 15 rows —
        unless <C>onEndReached</C> is set (infinite scroll). Pass an object to always paginate, or <C>false</C> to never
        paginate.
      </p>
      <CodeBlock>{`<BoltTable
  columns={columns}
  data={allRows}
  pagination={{ pageSize: 50, pageSizeOptions: [25, 50, 100] }}
/>`}</CodeBlock>
      <H3>Fixed values vs. controlled</H3>
      <p>
        <C>current</C> (default <C>1</C>) and <C>pageSize</C> (default <C>15</C>) can be used in two ways, and both work:
      </p>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          <strong className="text-foreground">Fixed values</strong> such as{" "}
          <C>{"pagination={{ current: 1, pageSize: 50 }}"}</C> are starting values. The user can page and change the
          page size freely; the user's choice applies until <em>the prop itself</em> changes (e.g. you set{" "}
          <C>current</C> to a different number), at which point your value wins again.
        </li>
        <li>
          <strong className="text-foreground">Controlled</strong>: keep <C>current</C>/<C>pageSize</C> in state and
          update them from <C>onPaginationChange</C>. Since every user change changes the prop, the parent stays in full
          control.
        </li>
      </ul>
      <CodeBlock>{`const [page, setPage] = useState(1);
const [pageSize, setPageSize] = useState(25);

<BoltTable
  columns={columns}
  data={data}
  pagination={{ current: page, pageSize }}
  onPaginationChange={(nextPage, nextSize) => {
    setPage(nextPage);
    setPageSize(nextSize);
  }}
/>`}</CodeBlock>
      <Callout type="info" title="Fixed in 0.3.1">
        Before 0.3.1, a fixed <C>current</C> or <C>pageSize</C> froze the page buttons and the page-size dropdown,
        because the prop always won. Now the prop only wins when it changes.
      </Callout>
      <H3>When onPaginationChange fires</H3>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>The user changes page → <C>(page, pageSize)</C>.</li>
        <li>The user changes page size → <C>(1, newSize)</C>.</li>
        <li>Filters, search, the filter builder or an AI filter change the visible rows → <C>(1, pageSize)</C>.</li>
        <li>
          Client mode: the current page no longer exists because rows were removed → the table settles on the last
          page and reports it.
        </li>
      </ul>
      <H3>Footer options</H3>
      <PropTable
        rows={[
          { name: "pageSizeOptions", type: "number[]", default: "[10, 15, 20, 25, 50, 100]", description: "Choices in the page-size dropdown. The current page size is always included." },
          { name: "hidePageSelector", type: "boolean", default: "false", description: "Hides the page-size dropdown." },
          { name: "showTotal", type: "(total, [start, end]) => ReactNode", description: "Replaces the default \"1–15 of 200\" text entirely. start/end are 1-based." },
          { name: "total", type: "number", description: "Total row count. Required for server pagination." },
        ]}
      />
      <CodeBlock>{`pagination={{
  pageSize: 20,
  showTotal: (total, [start, end]) => \`Showing \${start}–\${end} of \${total} orders\`,
}}`}</CodeBlock>
      <p>
        In client mode, the total and page count follow filters and search; pinned rows are not counted and stay
        visible on every page. Changing page scrolls the table to the top. The labels come from the <C>locale</C>{" "}
        (<C>paginationRange</C>, <C>pageSizeOption</C>, …).
      </p>
      <H3>Server pagination</H3>
      <p>
        With <C>paginationMode="server"</C>, <C>data</C> is the current page and <C>pagination.total</C> is the full
        count. See <a href="#docs-server-side" className="underline underline-offset-2">Server-side data</a>.
      </p>
    </DocSection>
  );
}

export function ServerSideDoc() {
  return (
    <DocSection id="docs-server-side" title="Server-side data" isNew>
      <p>
        Three independent props decide what the table does itself and what it only reports:
      </p>
      <PropTable
        rows={[
          { name: "sortMode", type: '"client" | "server"', default: "inferred", description: 'Server: emits onSortChange / onMultiSortChange, never reorders data. Inferred as "server" when onSortChange is set.' },
          { name: "filterMode", type: '"client" | "server"', default: "inferred", description: 'Server: emits onFilterChange / onGlobalSearchChange, never filters; the filter builder is hidden. Inferred as "server" when onFilterChange is set (search then stays client-side).' },
          { name: "paginationMode", type: '"client" | "server"', default: "inferred", description: 'Server: data is one page, pagination.total is the full count, the table doesn\'t slice. Inferred as "server" when pagination.total > data.length.' },
        ]}
      />
      <Callout type="warn" title="Always set the modes explicitly">
        The inference exists so 0.1/0.2 tables keep working. In development, an inferred server <C>sortMode</C> or{" "}
        <C>filterMode</C> logs a warning. Explicit modes also make it possible to observe client-side changes (e.g.{" "}
        <C>sortMode="client"</C> with <C>onSortChange</C> for analytics).
      </Callout>
      <H3>Complete example</H3>
      <CodeBlock>{`"use client";

import { useEffect, useState } from "react";
import { BoltTable, type ColumnType, type SortDirection } from "bolt-table";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
}

const columns: ColumnType<Product>[] = [
  { key: "name", dataIndex: "name", title: "Name", width: 240 },
  { key: "category", dataIndex: "category", title: "Category" },
  { key: "price", dataIndex: "price", title: "Price", align: "right", filterType: "numberRange" },
];

export function ProductsTable() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sort, setSort] = useState<{ key: string; direction: SortDirection }>({ key: "", direction: null });
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), q: search });
    if (sort.direction) params.set("sort", sort.key + ":" + sort.direction);
    for (const [key, value] of Object.entries(filters)) params.set("filter." + key, value);

    const controller = new AbortController();
    setLoading(true);
    fetch("/api/products?" + params, { signal: controller.signal })
      .then((res) => res.json())
      .then((body: { rows: Product[]; total: number }) => {
        setRows(body.rows);
        setTotal(body.total);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setLoading(false);
      });
    return () => controller.abort();
  }, [page, pageSize, sort, filters, search]);

  return (
    <div style={{ height: 560 }}>
      <BoltTable<Product>
        columns={columns}
        data={rows}
        rowKey="id"
        isLoading={loading}
        sortMode="server"
        filterMode="server"
        paginationMode="server"
        pagination={{ current: page, pageSize, total }}
        onPaginationChange={(nextPage, nextSize) => {
          setPage(nextPage);
          setPageSize(nextSize);
        }}
        onSortChange={(key, direction) => setSort({ key, direction })}
        onFilterChange={setFilters}
        onGlobalSearchChange={setSearch}
      />
    </div>
  );
}`}</CodeBlock>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          When filters or search change, the table also calls <C>onPaginationChange(1, pageSize)</C>, so the example
          refetches page 1.
        </li>
        <li>
          While <C>isLoading</C> is true the current rows stay visible (an empty table shows skeleton rows) and the
          footer keeps the last known total, so it doesn't jump.
        </li>
        <li>
          Filter values arrive in the table's own formats — plain text, <C>op:value</C>, or <C>from..to</C> for range
          columns. See <a href="#docs-filtering" className="underline underline-offset-2">Filtering</a>.
        </li>
        <li>
          Mixing is fine: e.g. server pagination with <C>sortMode="client"</C> sorts only the rows of the current page.
        </li>
        <li>
          Pinned rows: with server pagination, pass <C>keepPinnedRowsAcrossPages</C> to keep showing pinned rows on
          pages whose <C>data</C> doesn't contain them.
        </li>
      </ul>
    </DocSection>
  );
}
