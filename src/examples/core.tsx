import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BoltTable, type ColumnType, type SortDirection } from "bolt-table";
import { Database, Loader2, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DemoFrame, ExampleSection, C, ToggleButton } from "@/site/ui";
import { useTableTheme } from "@/site/theme";
import { buildColumns, data50, allData, fullCode, type Monitor } from "@/site/monitor";
import { generateMonitors } from "@/data";
import type { ExampleDef } from "./types";

const inputClass =
  "h-7 w-56 rounded-md border bg-background px-2 text-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50";

/** Small monospace readout used in demo toolbars. */
function Readout({ children }: { children: ReactNode }) {
  return <span className="text-xs text-muted-foreground font-mono">{children}</span>;
}

// ─── Basic ───────────────────────────────────────────────────────────────────

function BasicExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  return (
    <ExampleSection
      id="example-basic"
      title="Basic table"
      description={
        <>
          Zero configuration: click a header to sort (A → Z, Z → A, off), drag a header to reorder, drag its edge to
          resize (double-click the edge to auto-fit), right-click it for sort / filter / pin / hide. The toolbar has a
          global search and a column picker. Pagination turns on by itself above 15 rows.
        </>
      }
      code={fullCode(`  return <BoltTable<Monitor> columns={columns} data={data} rowKey="id" rowHeight={48} />;`)}
    >
      <DemoFrame>
        <BoltTable<Monitor> columns={columns} data={data50} rowKey="id" rowHeight={48} theme={theme} />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Pagination ──────────────────────────────────────────────────────────────

function PaginationExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [mode, setMode] = useState<"static" | "controlled">("static");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  return (
    <ExampleSection
      id="example-pagination"
      title="Pagination & page size"
      isNew
      description={
        <>
          Client-side pagination over 200 rows. Pick a page size from the footer dropdown — it works with fixed props
          (<C>{`pagination={{ pageSize: 10 }}`}</C>) as well as with a parent that controls <C>current</C> /{" "}
          <C>pageSize</C> from <C>onPaginationChange</C>. Before 0.3.1 fixed values froze the dropdown and page buttons.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={mode === "static"} onClick={() => setMode("static")}>
            Fixed props
          </ToggleButton>
          <ToggleButton active={mode === "controlled"} onClick={() => setMode("controlled")}>
            Controlled
          </ToggleButton>
          {mode === "controlled" && (
            <span className="text-xs text-muted-foreground font-mono">
              page={page} pageSize={pageSize}
            </span>
          )}
        </>
      }
      code={
        mode === "static"
          ? fullCode(`  // The footer's page buttons and page-size dropdown work on their own.
  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      pagination={{ pageSize: 10, pageSizeOptions: [10, 20, 50, 100] }}
    />
  );`)
          : fullCode(
              `  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      pagination={{ current: page, pageSize, pageSizeOptions: [10, 20, 50, 100] }}
      onPaginationChange={(p, size) => {
        setPage(p);
        setPageSize(size);
      }}
    />
  );`,
              { reactImports: "useState" },
            )
      }
    >
      <DemoFrame height={520}>
        {mode === "static" ? (
          <BoltTable<Monitor>
            key="static"
            columns={columns}
            data={allData}
            rowKey="id"
            theme={theme}
            pagination={{ pageSize: 10, pageSizeOptions: [10, 20, 50, 100] }}
          />
        ) : (
          <BoltTable<Monitor>
            key="controlled"
            columns={columns}
            data={allData}
            rowKey="id"
            theme={theme}
            pagination={{ current: page, pageSize, pageSizeOptions: [10, 20, 50, 100] }}
            onPaginationChange={(p, size) => {
              setPage(p);
              setPageSize(size);
            }}
          />
        )}
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Sorting & multi-sort ────────────────────────────────────────────────────

/** Severity order instead of alphabetical: "down" comes first when sorted A → Z. */
const SEVERITY: Record<Monitor["status"], number> = { down: 0, degraded: 1, active: 2, paused: 3 };

type SortList = ReadonlyArray<{ columnKey: string; direction: SortDirection }>;

function SortingExample() {
  const theme = useTableTheme();
  const columns = useMemo(
    () =>
      buildColumns().map(
        (col): ColumnType<Monitor> =>
          col.key === "status"
            ? { ...col, sorter: (a: Monitor, b: Monitor) => SEVERITY[a.status] - SEVERITY[b.status] }
            : col,
      ),
    [],
  );
  const [sorts, setSorts] = useState<SortList>([]);
  const [last, setLast] = useState<string | null>(null);
  return (
    <ExampleSection
      id="example-sorting"
      title="Sorting & multi-sort"
      isNew
      description={
        <>
          Click a header to cycle A → Z, Z → A and off; with <C>multiSort</C>, Shift+click adds a column (the header shows
          its priority). Right-click a header for "Sort A → Z" / "Sort Z → A". <C>Status</C> uses a custom{" "}
          <C>sorter</C> (down → degraded → active → paused) and <C>Tags</C> has <C>sortable: false</C>. In 0.3.1 the sort
          icons read A → Z and Z → A.
        </>
      }
      toolbar={
        <>
          <Readout>sorts:</Readout>
          {sorts.length === 0 ? (
            <Readout>none</Readout>
          ) : (
            sorts.map((s, i) => (
              <Badge key={s.columnKey} variant="secondary" className="font-mono text-[11px]">
                {i + 1}. {s.columnKey} {s.direction === "asc" ? "A → Z" : "Z → A"}
              </Badge>
            ))
          )}
          {last && <Readout>· last onSortChange: {last}</Readout>}
        </>
      }
      code={fullCode(
        `  const [sorts, setSorts] = useState<ReadonlyArray<{ columnKey: string; direction: SortDirection }>>([]);

  return (
    <BoltTable<Monitor>
      columns={sortColumns}
      data={data}
      rowKey="id"
      multiSort
      // Listening to onSortChange would switch sorting to the server unless you say otherwise.
      sortMode="client"
      onSortChange={(columnKey, direction) => console.log(columnKey, direction)} // direction: "asc" | "desc" | null
      onMultiSortChange={setSorts} // the full list, in priority order
    />
  );`,
        {
          reactImports: "useState",
          imports: `import { BoltTable, type ColumnType, type SortDirection } from "bolt-table";`,
          extra: `// Severity order instead of alphabetical: "down" comes first when sorted A → Z.
const SEVERITY: Record<Monitor["status"], number> = { down: 0, degraded: 1, active: 2, paused: 3 };

// A custom sorter receives whole records. ("Tags" already has sortable: false.)
const sortColumns = columns.map(
  (col): ColumnType<Monitor> =>
    col.key === "status"
      ? { ...col, sorter: (a: Monitor, b: Monitor) => SEVERITY[a.status] - SEVERITY[b.status] }
      : col,
);`,
        },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          theme={theme}
          multiSort
          sortMode="client"
          onSortChange={(key, direction) => setLast(`${key} → ${direction ?? "null"}`)}
          onMultiSortChange={setSorts}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Column filters ──────────────────────────────────────────────────────────

/** Comma-separated list of exact statuses, e.g. "down, degraded". */
const statusFilterFn = (value: string, record: Monitor) =>
  value
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .includes(record.status);

function FiltersExample() {
  const theme = useTableTheme();
  const columns = useMemo(
    () =>
      buildColumns().map((col): ColumnType<Monitor> => {
        if (col.key === "status") return { ...col, filterFn: statusFilterFn };
        if (col.key === "tags") return { ...col, filterable: false };
        return col;
      }),
    [],
  );
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [disabled, setDisabled] = useState(false);
  const entries = Object.entries(filters);
  return (
    <ExampleSection
      id="example-filters"
      title="Column filters"
      isNew
      description={
        <>
          Right-click a header and choose "Filter Column". <C>Monitor</C> uses the default case-insensitive substring
          match (press Enter to apply); <C>Status</C> has a custom <C>filterFn</C> — try <C>down, degraded</C>.{" "}
          <C>Latency</C> / <C>Uptime</C> use <C>filterType: "numberRange"</C> and <C>Last Checked</C> uses{" "}
          <C>"dateRange"</C>; since 0.3.1 ranges apply with Enter or the Apply button. <C>Tags</C> has{" "}
          <C>filterable: false</C>, and <C>disabledFilters</C> removes filtering from every header.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={disabled} onClick={() => setDisabled((d) => !d)}>
            disabledFilters
          </ToggleButton>
          <Readout>onFilterChange:</Readout>
          {entries.length === 0 ? (
            <Readout>{"{}"}</Readout>
          ) : (
            entries.map(([key, value]) => (
              <Badge key={key} variant="secondary" className="font-mono text-[11px]">
                {key}: {JSON.stringify(value)}
              </Badge>
            ))
          )}
        </>
      }
      code={fullCode(
        `  const [filters, setFilters] = useState<Record<string, string>>({});

  return (
    <BoltTable<Monitor>
      columns={filterColumns}
      data={data}
      rowKey="id"
      // Listening to onFilterChange would switch filtering to the server unless you say otherwise.
      filterMode="client"
      // { name: "auth", latency: "100..300", lastChecked: "2026-01-01..", status: "down, degraded" }
      onFilterChange={setFilters}
      disabledFilters={false} // true removes "Filter Column" from every header menu
    />
  );`,
        {
          reactImports: "useState",
          extra: `// Text filters match a case-insensitive substring unless the column has a filterFn.
// Range filters arrive as "min..max" (either side may be empty).
const filterColumns = columns.map((col): ColumnType<Monitor> => {
  if (col.key === "status") {
    return {
      ...col,
      // "down, degraded" keeps rows whose status is exactly one of those values.
      filterFn: (value: string, record: Monitor) =>
        value.split(",").map((s) => s.trim().toLowerCase()).includes(record.status),
    };
  }
  if (col.key === "tags") return { ...col, filterable: false };
  return col;
});`,
        },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          // Remount when filtering is disabled so no filter stays applied without a way to clear it.
          key={disabled ? "disabled" : "enabled"}
          columns={columns}
          data={allData}
          rowKey="id"
          theme={theme}
          filterMode="client"
          onFilterChange={setFilters}
          disabledFilters={disabled}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Filter builder ──────────────────────────────────────────────────────────

function FilterBuilderExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  return (
    <ExampleSection
      id="example-filter-builder"
      title="Filter builder"
      description={
        <>
          <C>enableFilterBuilder</C> adds a "Filters" button to the toolbar. Add conditions (contains, equals, greater
          than, starts with…), choose Match ALL (AND) or Match ANY (OR), then Apply — try <C>Latency</C> greater than{" "}
          <C>400</C> OR <C>Status</C> equals <C>down</C>. Rules combine with column filters and search; the builder is
          client-side only and is hidden when <C>filterMode="server"</C>.
        </>
      }
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      enableFilterBuilder
      showStatusBar // "37 of 200 rows"
    />
  );`)}
    >
      <DemoFrame height={480}>
        <BoltTable<Monitor>
          columns={columns}
          data={allData}
          rowKey="id"
          theme={theme}
          enableFilterBuilder
          showStatusBar
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Global search ───────────────────────────────────────────────────────────

function GlobalSearchExample() {
  const theme = useTableTheme();
  const [controlled, setControlled] = useState(false);
  const [hideBuiltIn, setHideBuiltIn] = useState(false);
  const [hideRegion, setHideRegion] = useState(false);
  const [search, setSearch] = useState("");
  const columns = useMemo(
    () => buildColumns().map((col): ColumnType<Monitor> => (col.key === "region" ? { ...col, hidden: hideRegion } : col)),
    [hideRegion],
  );
  return (
    <ExampleSection
      id="example-global-search"
      title="Global search"
      isNew
      description={
        <>
          The toolbar search matches every visible column's raw value (not the rendered cell). Uncontrolled it needs no
          props; controlled, drive it with <C>globalSearchValue</C> + <C>onGlobalSearchChange</C> — here from an external
          input. Search <C>eu-west</C>, then hide the Region column: since 0.3.1 hidden columns are skipped.{" "}
          <C>hideGlobalSearch</C> removes the built-in box.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={!controlled} onClick={() => setControlled(false)}>
            Uncontrolled
          </ToggleButton>
          <ToggleButton active={controlled} onClick={() => setControlled(true)}>
            Controlled
          </ToggleButton>
          <ToggleButton active={hideBuiltIn} onClick={() => setHideBuiltIn((h) => !h)}>
            hideGlobalSearch
          </ToggleButton>
          <ToggleButton active={hideRegion} onClick={() => setHideRegion((h) => !h)}>
            Hide Region column
          </ToggleButton>
          {controlled && (
            <input
              className={inputClass}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="External search input…"
              aria-label="External search input"
            />
          )}
        </>
      }
      code={
        controlled
          ? fullCode(
              `  const [search, setSearch] = useState("");

  return (
    <>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" />
      <BoltTable<Monitor>
        columns={columns}
        data={data}
        rowKey="id"
        globalSearchValue={search}
        onGlobalSearchChange={setSearch} // typing in the built-in box updates your state too
${hideBuiltIn ? "        hideGlobalSearch // only your input remains\n" : ""}      />
    </>
  );`,
              { reactImports: "useState" },
            )
          : fullCode(`  // Uncontrolled: the toolbar search filters on its own. Hidden columns are not searched.
  return <BoltTable<Monitor> columns={columns} data={data} rowKey="id"${hideBuiltIn ? " hideGlobalSearch" : ""} />;`)
      }
    >
      <DemoFrame>
        {controlled ? (
          <BoltTable<Monitor>
            key="controlled"
            columns={columns}
            data={allData}
            rowKey="id"
            theme={theme}
            globalSearchValue={search}
            onGlobalSearchChange={setSearch}
            hideGlobalSearch={hideBuiltIn}
          />
        ) : (
          <BoltTable<Monitor>
            key="uncontrolled"
            columns={columns}
            data={allData}
            rowKey="id"
            theme={theme}
            hideGlobalSearch={hideBuiltIn}
          />
        )}
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Server-side data ────────────────────────────────────────────────────────

interface ServerQuery {
  page: number;
  pageSize: number;
  sort: { key: string; direction: "asc" | "desc" } | null;
  filters: Record<string, string>;
  search: string;
}

const SEARCH_FIELDS = ["name", "status", "region", "latency", "uptime", "method", "interval", "lastChecked", "tags"];
const field = (row: Monitor, key: string) => (row as unknown as Record<string, unknown>)[key];

function matchesFilter(row: Monitor, key: string, value: string) {
  const raw = field(row, key);
  const range = value.includes("..") ? value.split("..") : null;
  if (range) {
    const [from, to] = range;
    if (key === "lastChecked") {
      const day = String(raw).slice(0, 10);
      return (!from || day >= from) && (!to || day <= to);
    }
    const n = Number(raw);
    return (!from || n >= Number(from)) && (!to || n <= Number(to));
  }
  return String(raw).toLowerCase().includes(value.toLowerCase());
}

/** Stand-in for `GET /api/monitors`: search, filter, sort and slice 200 rows "on the server". */
function fakeServer(q: ServerQuery): { rows: Monitor[]; total: number } {
  let rows = allData;
  if (q.search) {
    const needle = q.search.toLowerCase();
    rows = rows.filter((r) => SEARCH_FIELDS.some((f) => String(field(r, f)).toLowerCase().includes(needle)));
  }
  for (const [key, value] of Object.entries(q.filters)) rows = rows.filter((r) => matchesFilter(r, key, value));
  if (q.sort) {
    const { key, direction } = q.sort;
    const dir = direction === "asc" ? 1 : -1;
    rows = [...rows].sort((a, b) => {
      const va = field(a, key);
      const vb = field(b, key);
      const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
      return cmp * dir;
    });
  }
  const start = (q.page - 1) * q.pageSize;
  return { rows: rows.slice(start, start + q.pageSize), total: rows.length };
}

function ServerSideExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [query, setQuery] = useState<ServerQuery>({ page: 1, pageSize: 10, sort: null, filters: {}, search: "" });
  const [result, setResult] = useState<{ query: ServerQuery; rows: Monitor[]; total: number } | null>(null);

  // Every query change starts a new "request"; the cleanup cancels a stale one (and debounces typing).
  useEffect(() => {
    const id = setTimeout(() => setResult({ query, ...fakeServer(query) }), 600);
    return () => clearTimeout(id);
  }, [query]);

  // Rows for the current query, or null while its request is in flight.
  const rows = result?.query === query ? result.rows : null;
  const sortLabel = query.sort ? `${query.sort.key}:${query.sort.direction}` : "none";
  return (
    <ExampleSection
      id="example-server-side"
      title="Server-side data"
      isNew
      description={
        <>
          With <C>sortMode</C>, <C>filterMode</C> and <C>paginationMode</C> set to <C>"server"</C>, the table renders{" "}
          <C>data</C> as-is and reports what the user asked for through <C>onSortChange</C>, <C>onFilterChange</C>,{" "}
          <C>onGlobalSearchChange</C> and <C>onPaginationChange</C>. <C>pagination.total</C> drives the footer, and{" "}
          <C>isLoading</C> with empty <C>data</C> shows one skeleton row per page-size slot. Sort, filter, search and
          change the page size — the toolbar shows each request.
        </>
      }
      toolbar={
        <>
          {rows ? (
            <Readout>{result?.total} matching rows</Readout>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 size={12} className="animate-spin" /> fetching…
            </span>
          )}
          <Readout>
            · page={query.page} pageSize={query.pageSize} sort={sortLabel} filters={JSON.stringify(query.filters)} search=
            {JSON.stringify(query.search)}
          </Readout>
        </>
      }
      code={`import { useEffect, useState } from "react";
import { BoltTable, type ColumnType } from "bolt-table";

// columns: see "Basic table"

interface Query {
  page: number;
  pageSize: number;
  sort: { key: string; direction: "asc" | "desc" } | null;
  filters: Record<string, string>; // range filters arrive as "min..max"
  search: string;
}

export default function ServerTable({ columns }: { columns: ColumnType<Monitor>[] }) {
  const [query, setQuery] = useState<Query>({ page: 1, pageSize: 10, sort: null, filters: {}, search: "" });
  const [result, setResult] = useState<{ query: Query; rows: Monitor[]; total: number } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    // Debounce so typing in the search box doesn't send a request per keystroke.
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({
        page: String(query.page),
        pageSize: String(query.pageSize),
        search: query.search,
        sort: query.sort ? \`\${query.sort.key}:\${query.sort.direction}\` : "",
        filters: JSON.stringify(query.filters),
      });
      const res = await fetch(\`/api/monitors?\${params}\`, { signal: controller.signal });
      const body: { rows: Monitor[]; total: number } = await res.json();
      setResult({ query, ...body });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Rows for the current query, or null while its request is in flight.
  const rows = result?.query === query ? result.rows : null;

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={rows ?? []} // empty + isLoading → skeleton rows (the footer keeps the last total)
      rowKey="id"
      isLoading={!rows}
      sortMode="server"
      filterMode="server" // also hands the global search to you
      paginationMode="server"
      pagination={{ current: query.page, pageSize: query.pageSize, total: result?.total ?? 0 }}
      onPaginationChange={(page, pageSize) => setQuery((q) => ({ ...q, page, pageSize }))}
      onSortChange={(key, direction) =>
        setQuery((q) => ({ ...q, sort: direction ? { key, direction } : null }))
      }
      onFilterChange={(filters) => setQuery((q) => ({ ...q, filters, page: 1 }))}
      onGlobalSearchChange={(search) => setQuery((q) => ({ ...q, search, page: 1 }))}
    />
  );
}`}
    >
      <DemoFrame height={520}>
        <BoltTable<Monitor>
          columns={columns}
          data={rows ?? []}
          rowKey="id"
          theme={theme}
          isLoading={!rows}
          sortMode="server"
          filterMode="server"
          paginationMode="server"
          pagination={{
            current: query.page,
            pageSize: query.pageSize,
            total: result?.total ?? 0,
            pageSizeOptions: [10, 20, 50],
          }}
          onPaginationChange={(page, pageSize) => setQuery((q) => ({ ...q, page, pageSize }))}
          onSortChange={(key, direction) => setQuery((q) => ({ ...q, sort: direction ? { key, direction } : null }))}
          onFilterChange={(filters) => setQuery((q) => ({ ...q, filters, page: 1 }))}
          onGlobalSearchChange={(search) => setQuery((q) => ({ ...q, search, page: 1 }))}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Infinite scroll ─────────────────────────────────────────────────────────

const BATCH = 30;

function InfiniteScrollExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [rows, setRows] = useState<Monitor[]>(() => allData.slice(0, BATCH));
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const hasMore = rows.length < allData.length;
  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;
    setLoading(true);
    timer.current = setTimeout(() => {
      setRows((prev) => allData.slice(0, prev.length + BATCH));
      setLoading(false);
    }, 800);
  }, [loading, hasMore]);

  const reset = () => {
    clearTimeout(timer.current);
    setLoading(false);
    setRows(allData.slice(0, BATCH));
  };

  return (
    <ExampleSection
      id="example-infinite-scroll"
      title="Infinite scroll"
      description={
        <>
          Scroll down: <C>onEndReached</C> fires when the last rendered row is within <C>onEndReachedThreshold</C> rows
          (default 5) of the end, and while <C>isLoading</C> the table appends shimmer rows below the data. Pass{" "}
          <C>{`pagination={false}`}</C>; stop calling for more once the source is exhausted (here at 200 rows). It also
          fires when the rows don't fill the viewport, including after a search leaves too few.
        </>
      }
      toolbar={
        <>
          <Readout>
            {rows.length} / {allData.length} rows loaded
          </Readout>
          {loading && <Loader2 size={12} className="animate-spin text-muted-foreground" />}
          {!hasMore && <Badge variant="outline">all loaded</Badge>}
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={reset}>
            <RotateCcw size={12} />
            Reset
          </Button>
        </>
      }
      code={fullCode(
        `  const [rows, setRows] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const loadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    const res = await fetch(\`/api/monitors?offset=\${rows.length}&limit=30\`);
    const batch: Monitor[] = await res.json();
    setRows((prev) => [...prev, ...batch]);
    setHasMore(batch.length === 30);
    setLoading(false);
  };

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={rows}
      rowKey="id"
      pagination={false}
      onEndReached={loadMore} // also fires on mount when the rows don't fill the viewport
      onEndReachedThreshold={10}
      isLoading={loading} // empty data: skeleton; with rows: shimmer rows appended
    />
  );`,
        { reactImports: "useState" },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={rows}
          rowKey="id"
          theme={theme}
          pagination={false}
          onEndReached={loadMore}
          onEndReachedThreshold={10}
          isLoading={loading}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Loading states ──────────────────────────────────────────────────────────

const shimmerRenders: Partial<Record<string, () => ReactNode>> = {
  name: () => (
    <div className="flex flex-col gap-1.5 w-full">
      <div className="h-3 w-3/4 rounded bg-muted animate-pulse" />
      <div className="h-2 w-1/2 rounded bg-muted animate-pulse" />
    </div>
  ),
  status: () => <div className="h-5 w-16 rounded-full bg-muted animate-pulse" />,
};

function LoadingExample() {
  const theme = useTableTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [layoutLoading, setLayoutLoading] = useState(false);
  const [custom, setCustom] = useState(true);
  const [count, setCount] = useState(8);
  const columns = useMemo(
    () =>
      buildColumns().map(
        (col): ColumnType<Monitor> =>
          custom && shimmerRenders[col.key] ? { ...col, shimmerRender: shimmerRenders[col.key] } : col,
      ),
    [custom],
  );
  return (
    <ExampleSection
      id="example-loading"
      title="Loading states"
      description={
        <>
          <C>isLoading</C> with empty <C>data</C> renders a skeleton; <C>layoutLoading</C> also blanks the headers, for
          when even the columns aren't known yet. Without pagination the skeleton has <C>loadingCellsCount</C> rows
          (with pagination, one per page-size slot). A column's <C>shimmerRender</C> replaces its default bar — here a
          two-line block for Monitor and a pill for Status.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={isLoading} onClick={() => setIsLoading((v) => !v)}>
            isLoading
          </ToggleButton>
          <ToggleButton active={layoutLoading} onClick={() => setLayoutLoading((v) => !v)}>
            layoutLoading
          </ToggleButton>
          <ToggleButton active={custom} onClick={() => setCustom((v) => !v)}>
            shimmerRender
          </ToggleButton>
          <Readout>loadingCellsCount:</Readout>
          {[3, 8, 15].map((n) => (
            <ToggleButton key={n} active={count === n} onClick={() => setCount(n)}>
              {n}
            </ToggleButton>
          ))}
        </>
      }
      code={fullCode(
        `  const isLoading = ${isLoading}; // e.g. while your request is in flight

  return (
    <BoltTable<Monitor>
      columns={columnsWithShimmer}
      data={isLoading ? [] : data}
      rowKey="id"
      rowHeight={48}
      pagination={false}
      isLoading={isLoading} // skeleton while data is empty
      layoutLoading={${layoutLoading}} // also blank out the headers
      loadingCellsCount={${count}} // skeleton rows when pagination is off
    />
  );`,
        {
          extra: custom
            ? `const columnsWithShimmer = columns.map((col): ColumnType<Monitor> => {
  if (col.key === "name") {
    return {
      ...col,
      shimmerRender: () => (
        <div className="flex flex-col gap-1.5 w-full">
          <div className="h-3 w-3/4 rounded bg-muted animate-pulse" />
          <div className="h-2 w-1/2 rounded bg-muted animate-pulse" />
        </div>
      ),
    };
  }
  if (col.key === "status") {
    return { ...col, shimmerRender: () => <div className="h-5 w-16 rounded-full bg-muted animate-pulse" /> };
  }
  return col;
});`
            : `const columnsWithShimmer = columns; // default shimmer bars`,
        },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={isLoading ? [] : data50}
          rowKey="id"
          theme={theme}
          rowHeight={48}
          pagination={false}
          isLoading={isLoading}
          layoutLoading={layoutLoading}
          loadingCellsCount={count}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── Large dataset ───────────────────────────────────────────────────────────

const BIG_COUNT = 100_000;

function LargeDatasetExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [big, setBig] = useState<{ rows: Monitor[]; ms: number } | null>(null);

  const load = () => {
    const start = performance.now();
    const rows = generateMonitors(BIG_COUNT);
    setBig({ rows, ms: Math.round(performance.now() - start) });
  };

  return (
    <ExampleSection
      id="example-large-dataset"
      title="Large dataset (100k rows)"
      isNew
      description={
        <>
          Rows are virtualized: only the rows in view (plus a small overscan) are in the DOM, and since 0.3.1 scrolling
          re-renders only the rows entering the viewport — never the header, toolbar or footer. On a 60-column × 20k-row
          table at 4× CPU slowdown that cut per-frame work from ~32 ms to ~11 ms with no missed frames. Load the rows, then
          drag the scrollbar, sort or search.
        </>
      }
      toolbar={
        big ? (
          <Readout>
            {big.rows.length.toLocaleString()} rows generated in {big.ms} ms · pagination off
          </Readout>
        ) : (
          <Button size="sm" className="h-7 text-xs gap-1.5" onClick={load}>
            <Database size={12} />
            Load {BIG_COUNT.toLocaleString()} rows
          </Button>
        )
      }
      code={fullCode(`  // data.length === 100_000. Keep the array referentially stable (state, useMemo, module constant):
  // a new array re-runs search, filtering and sorting.
  return <BoltTable<Monitor> columns={columns} data={data} rowKey="id" pagination={false} />;`)}
    >
      <DemoFrame height={520}>
        {big ? (
          <BoltTable<Monitor> columns={columns} data={big.rows} rowKey="id" theme={theme} pagination={false} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
            <p>The rows are generated in the browser when you click the button.</p>
            <Button size="sm" className="gap-1.5" onClick={load}>
              <Database size={14} />
              Load {BIG_COUNT.toLocaleString()} rows
            </Button>
          </div>
        )}
      </DemoFrame>
    </ExampleSection>
  );
}

export const coreExamples: ExampleDef[] = [
  { id: "example-basic", label: "Basic table", Component: BasicExample },
  { id: "example-pagination", label: "Pagination & page size", isNew: true, Component: PaginationExample },
  { id: "example-sorting", label: "Sorting & multi-sort", isNew: true, Component: SortingExample },
  { id: "example-filters", label: "Column filters", isNew: true, Component: FiltersExample },
  { id: "example-filter-builder", label: "Filter builder", Component: FilterBuilderExample },
  { id: "example-global-search", label: "Global search", isNew: true, Component: GlobalSearchExample },
  { id: "example-server-side", label: "Server-side data", isNew: true, Component: ServerSideExample },
  { id: "example-infinite-scroll", label: "Infinite scroll", Component: InfiniteScrollExample },
  { id: "example-loading", label: "Loading states", Component: LoadingExample },
  { id: "example-large-dataset", label: "Large dataset", isNew: true, Component: LargeDatasetExample },
];
