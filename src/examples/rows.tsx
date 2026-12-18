import { useMemo, useState, type Key, type ReactNode } from "react";
import { BoltTable, type ColumnType, type RowPinningConfig } from "bolt-table";
import { ArrowDownUp, ChevronsDownUp, ChevronsUpDown, FileText, Folder, RotateCcw, Shuffle, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout, DemoFrame, ExampleSection, C, ToggleButton } from "@/site/ui";
import { useTableTheme } from "@/site/theme";
import {
  allData,
  buildColumns,
  data50,
  ExpandedRowContent,
  formatLatency,
  fullCode,
  StatusCell,
  UptimeBadge,
  type Monitor,
} from "@/site/monitor";
import type { ExampleDef } from "./types";

// ─── Small local helpers ─────────────────────────────────────────────────────

function SelectControl<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: { value: V; label: string }[];
  onChange: (v: V) => void;
}) {
  return (
    <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as V)}
        className="h-7 rounded-md border border-border bg-background px-2 text-xs text-foreground cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Status({ children }: { children: ReactNode }) {
  return <span className="text-xs text-muted-foreground font-mono truncate max-w-full">{children}</span>;
}

function arrayMove<T>(arr: T[], from: number, to: number): T[] {
  const next = arr.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const isPaused = (r: Monitor) => r.status === "paused";

// ─── 1. Row selection ────────────────────────────────────────────────────────

function SelectionExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [type, setType] = useState<"checkbox" | "radio">("checkbox");
  const [hideSelectAll, setHideSelectAll] = useState(false);
  const [disablePaused, setDisablePaused] = useState(true);
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);
  const [lastType, setLastType] = useState<string | null>(null);

  const switchType = (t: "checkbox" | "radio") => {
    setType(t);
    setSelectedKeys([]);
    setLastType(null);
  };

  const keysText =
    selectedKeys.length === 0
      ? "none"
      : selectedKeys.slice(0, 4).join(", ") + (selectedKeys.length > 4 ? ` +${selectedKeys.length - 4} more` : "");

  return (
    <ExampleSection
      id="example-row-selection"
      title="Row selection"
      isNew
      description={
        <>
          <C>rowSelection</C> prepends a checkbox (or radio) column; you own <C>selectedRowKeys</C> and update it from{" "}
          <C>onChange</C>. Paused monitors are disabled with <C>getCheckboxProps</C>. Type in the search box, then tick the
          header checkbox: since 0.3, "select all" selects every row matching the search/filters (on all pages), skips
          disabled rows and keeps selections that are filtered out.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={type === "checkbox"} onClick={() => switchType("checkbox")}>
            Checkbox
          </ToggleButton>
          <ToggleButton active={type === "radio"} onClick={() => switchType("radio")}>
            Radio
          </ToggleButton>
          <ToggleButton active={disablePaused} onClick={() => setDisablePaused(!disablePaused)}>
            Disable paused
          </ToggleButton>
          {type === "checkbox" && (
            <ToggleButton active={hideSelectAll} onClick={() => setHideSelectAll(!hideSelectAll)}>
              hideSelectAll
            </ToggleButton>
          )}
          {selectedKeys.length > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => setSelectedKeys([])}>
              <X size={12} /> Clear
            </Button>
          )}
          <Status>
            {selectedKeys.length} selected: {keysText}
            {lastType && ` (info.type = "${lastType}")`}
          </Status>
        </>
      }
      code={fullCode(
        `  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowSelection={{
        type: "${type}",${type === "checkbox" && hideSelectAll ? "\n        hideSelectAll: true," : ""}
        selectedRowKeys: selectedKeys,
        onChange: (keys, rows, info) => {
          // info.type: "single" | "multiple" | "all"
          setSelectedKeys(keys);
        },${
          disablePaused
            ? `
        // Disabled rows can't be toggled and are skipped by "select all".
        getCheckboxProps: (record) => ({ disabled: record.status === "paused" }),`
            : ""
        }
      }}
    />
  );`,
        { reactImports: "useState, type Key" },
      )}
    >
      <DemoFrame height={520}>
        <BoltTable<Monitor>
          columns={columns}
          data={allData}
          rowKey="id"
          theme={theme}
          pagination={{ pageSize: 10 }}
          rowSelection={{
            type,
            hideSelectAll,
            selectedRowKeys: selectedKeys,
            onChange: (keys, _rows, info) => {
              setSelectedKeys(keys);
              setLastType(info.type);
            },
            getCheckboxProps: disablePaused ? (record) => ({ disabled: isPaused(record) }) : undefined,
          }}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 2. Expandable rows ──────────────────────────────────────────────────────

const expandableKeys = data50.filter((r) => !isPaused(r)).map((r) => r.id);

function ExpandableExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [mode, setMode] = useState<"uncontrolled" | "controlled">("uncontrolled");
  const [expandedKeys, setExpandedKeys] = useState<Key[]>([data50[0].id]);
  const [lastChange, setLastChange] = useState<Key[] | null>(null);

  const expandedRowRender = (record: Monitor) => <ExpandedRowContent record={record} />;

  return (
    <ExampleSection
      id="example-expandable"
      title="Expandable rows"
      isNew
      description={
        <>
          <C>expandable.expandedRowRender</C> renders a panel under the row; <C>rowExpandable</C> hides the toggle for
          paused monitors. <C>expandedRowHeight</C> is the estimate used before a panel is measured and{" "}
          <C>maxExpandedRowHeight</C> caps it (the panel scrolls). Switch to <em>Controlled</em> to drive{" "}
          <C>expandedRowKeys</C> yourself, e.g. with "Expand all".
        </>
      }
      toolbar={
        <>
          <ToggleButton active={mode === "uncontrolled"} onClick={() => setMode("uncontrolled")}>
            Uncontrolled
          </ToggleButton>
          <ToggleButton active={mode === "controlled"} onClick={() => setMode("controlled")}>
            Controlled
          </ToggleButton>
          {mode === "controlled" ? (
            <>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setExpandedKeys(expandableKeys)}>
                <ChevronsUpDown size={12} /> Expand all
              </Button>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setExpandedKeys([])}>
                <ChevronsDownUp size={12} /> Collapse all
              </Button>
              <Status>{expandedKeys.length} expanded</Status>
            </>
          ) : (
            <Status>
              onExpandedRowsChange: {lastChange ? `[${lastChange.join(", ")}]` : "—"}
            </Status>
          )}
        </>
      }
      code={
        mode === "uncontrolled"
          ? fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      expandedRowHeight={120}    // estimate until the panel is measured
      maxExpandedRowHeight={240} // taller panels scroll
      expandable={{
        expandedRowRender: (record) => <MonitorDetails record={record} />,
        rowExpandable: (record) => record.status !== "paused",
        defaultExpandedRowKeys: ["${data50[0].id}"],
        onExpandedRowsChange: (keys) => console.log("expanded", keys),
      }}
    />
  );`)
          : fullCode(
              `  const [expandedKeys, setExpandedKeys] = useState<Key[]>([]);
  const expandable = data.filter((r) => r.status !== "paused");

  return (
    <>
      <button onClick={() => setExpandedKeys(expandable.map((r) => r.id))}>Expand all</button>
      <button onClick={() => setExpandedKeys([])}>Collapse all</button>
      <BoltTable<Monitor>
        columns={columns}
        data={data}
        rowKey="id"
        expandedRowHeight={120}
        maxExpandedRowHeight={240}
        expandable={{
          expandedRowRender: (record) => <MonitorDetails record={record} />,
          rowExpandable: (record) => record.status !== "paused",
          expandedRowKeys: expandedKeys,
          onExpandedRowsChange: setExpandedKeys,
        }}
      />
    </>
  );`,
              { reactImports: "useState, type Key" },
            )
      }
    >
      <DemoFrame height={520}>
        {mode === "uncontrolled" ? (
          <BoltTable<Monitor>
            key="uncontrolled"
            columns={columns}
            data={data50}
            rowKey="id"
            theme={theme}
            expandedRowHeight={120}
            maxExpandedRowHeight={240}
            expandable={{
              expandedRowRender,
              rowExpandable: (record) => !isPaused(record),
              defaultExpandedRowKeys: [data50[0].id],
              onExpandedRowsChange: (keys) => setLastChange(keys),
            }}
          />
        ) : (
          <BoltTable<Monitor>
            key="controlled"
            columns={columns}
            data={data50}
            rowKey="id"
            theme={theme}
            expandedRowHeight={120}
            maxExpandedRowHeight={240}
            expandable={{
              expandedRowRender,
              rowExpandable: (record) => !isPaused(record),
              expandedRowKeys: expandedKeys,
              onExpandedRowsChange: setExpandedKeys,
            }}
          />
        )}
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 3. Master–detail ────────────────────────────────────────────────────────

function MonitorDetailPanel({ record, close }: { record: Monitor; close: () => void }) {
  return (
    <div className="space-y-3 pr-8">
      <ExpandedRowContent record={record} />
      <div className="flex gap-2">
        <Button size="sm" variant="outline" className="h-7 text-xs">
          Run check now
        </Button>
        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={close}>
          Close
        </Button>
      </div>
    </div>
  );
}

function MasterDetailExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  return (
    <ExampleSection
      id="example-master-detail"
      title="Master–detail"
      description={
        <>
          Click any row: <C>masterDetail(record, close)</C> renders a panel below the table for the clicked row. Call{" "}
          <C>close()</C> from your own button (or use the built-in ×). The panel follows the row by key, so it shows the
          latest version after an edit and closes when the row is removed from <C>data</C>.
        </>
      }
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      masterDetail={(record, close) => (
        <div>
          <MonitorDetails record={record} />
          <button onClick={close}>Close</button>
        </div>
      )}
    />
  );`)}
    >
      <DemoFrame height={560}>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          theme={theme}
          masterDetail={(record, close) => <MonitorDetailPanel record={record} close={close} />}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 4. Row click ────────────────────────────────────────────────────────────

function RowClickExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns({ withActions: true }), []);
  const [last, setLast] = useState<{ record: Monitor; index: number; mods: string } | null>(null);
  return (
    <ExampleSection
      id="example-row-click"
      title="Row click"
      description={
        <>
          <C>onRowClick(record, index, event)</C> fires when a row is clicked; rows get a pointer cursor. Clicks on
          buttons, inputs, links and checkboxes inside a cell (try "Details") and drag-selecting text don't count.{" "}
          <C>index</C> is the row's position on the current page, so use the record (or its key) to look rows up.
        </>
      }
      toolbar={
        <Status>
          {last
            ? `clicked ${last.record.id} "${last.record.name}" · index ${last.index}${last.mods ? ` · ${last.mods}` : ""}`
            : "Click a row (try Shift/Cmd+click too)"}
        </Status>
      }
      code={fullCode(
        `  const [selected, setSelected] = useState<Monitor | null>(null);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      onRowClick={(record, index, event) => {
        if (event.metaKey || event.ctrlKey) window.open(record.url, "_blank");
        else setSelected(record);
      }}
    />
  );`,
        { reactImports: "useState" },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          theme={theme}
          onRowClick={(record, index, event) => {
            const mods = [event.shiftKey && "shift", event.metaKey && "meta", event.ctrlKey && "ctrl", event.altKey && "alt"]
              .filter(Boolean)
              .join("+");
            setLast({ record, index, mods });
          }}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 5. Row pinning ──────────────────────────────────────────────────────────

const PIN_PAGE_SIZE = 20;

function RowPinningExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [mode, setMode] = useState<"internal" | "server">("internal");
  const [log, setLog] = useState<string | null>(null);
  // Controlled / server-paginated mode.
  const [pinning, setPinning] = useState<RowPinningConfig>({ top: [allData[2].id], bottom: [] });
  const [page, setPage] = useState(1);
  const [keepAcrossPages, setKeepAcrossPages] = useState(true);
  const pageData = useMemo(() => allData.slice((page - 1) * PIN_PAGE_SIZE, page * PIN_PAGE_SIZE), [page]);

  const handlePin = (key: Key, pinned: "top" | "bottom" | false) => {
    setLog(`onRowPin("${String(key)}", ${pinned === false ? "false" : `"${pinned}"`})`);
    if (mode !== "server") return;
    setPinning((prev) => {
      const top = (prev.top ?? []).filter((k) => k !== key);
      const bottom = (prev.bottom ?? []).filter((k) => k !== key);
      if (pinned === "top") top.push(key);
      if (pinned === "bottom") bottom.push(key);
      return { top, bottom };
    });
  };

  return (
    <ExampleSection
      id="example-row-pinning"
      title="Row pinning"
      isNew
      description={
        <>
          Right-click any cell and choose <em>Pin to top</em> / <em>Pin to bottom</em>; pinned rows stay put while the
          body scrolls. <C>{`rowPinning={true}`}</C> keeps the state inside the table; pass{" "}
          <C>{`{ top, bottom }`}</C> and update it from <C>onRowPin</C> to control it. With server pagination your{" "}
          <C>data</C> only holds the current page, so a pinned row would vanish on the next page —{" "}
          <C>keepPinnedRowsAcrossPages</C> keeps showing it (toggle it, pin a row, then change page).
        </>
      }
      toolbar={
        <>
          <ToggleButton
            active={mode === "internal"}
            onClick={() => {
              setMode("internal");
              setLog(null);
            }}
          >
            rowPinning=true
          </ToggleButton>
          <ToggleButton
            active={mode === "server"}
            onClick={() => {
              setMode("server");
              setLog(null);
            }}
          >
            Controlled + server pages
          </ToggleButton>
          {mode === "server" && (
            <ToggleButton active={keepAcrossPages} onClick={() => setKeepAcrossPages(!keepAcrossPages)}>
              keepPinnedRowsAcrossPages
            </ToggleButton>
          )}
          <Status>
            {mode === "server" && `top=[${(pinning.top ?? []).join(", ")}] bottom=[${(pinning.bottom ?? []).join(", ")}] `}
            {log ?? "Right-click a cell to pin its row"}
          </Status>
        </>
      }
      code={
        mode === "internal"
          ? fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowPinning // the table keeps the pinned keys itself
      onRowPin={(key, pinned) => console.log(key, pinned)} // "top" | "bottom" | false
    />
  );`)
          : fullCode(
              `  // \`data\` is one page fetched from your server (pageSize 20, 200 rows in total).
  const [page, setPage] = useState(1);
  const [pinning, setPinning] = useState<RowPinningConfig>({ top: ["${allData[2].id}"], bottom: [] });

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      paginationMode="server"
      pagination={{ current: page, pageSize: 20, total: 200, hidePageSelector: true }}
      onPaginationChange={(p) => setPage(p)}
      rowPinning={pinning}
      onRowPin={(key, pinned) =>
        setPinning((prev) => {
          const top = (prev.top ?? []).filter((k) => k !== key);
          const bottom = (prev.bottom ?? []).filter((k) => k !== key);
          if (pinned === "top") top.push(key);
          if (pinned === "bottom") bottom.push(key);
          return { top, bottom };
        })
      }
      // Without this, a pinned row disappears on pages whose \`data\` doesn't contain it.
      keepPinnedRowsAcrossPages${keepAcrossPages ? "" : "={false}"}
    />
  );`,
              { reactImports: "useState", imports: `import { BoltTable, type ColumnType, type RowPinningConfig } from "bolt-table";` },
            )
      }
    >
      <DemoFrame height={520}>
        {mode === "internal" ? (
          <BoltTable<Monitor>
            key="internal"
            columns={columns}
            data={data50}
            rowKey="id"
            theme={theme}
            rowPinning
            onRowPin={handlePin}
          />
        ) : (
          <BoltTable<Monitor>
            key="server"
            columns={columns}
            data={pageData}
            rowKey="id"
            theme={theme}
            paginationMode="server"
            pagination={{ current: page, pageSize: PIN_PAGE_SIZE, total: allData.length, hidePageSelector: true }}
            onPaginationChange={(p) => setPage(p)}
            rowPinning={pinning}
            onRowPin={handlePin}
            keepPinnedRowsAcrossPages={keepAcrossPages}
          />
        )}
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 6. Row drag & drop ──────────────────────────────────────────────────────

const dragInitial = allData.slice(0, 25);

function RowDragExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [rows, setRows] = useState(dragInitial);
  const [last, setLast] = useState<string | null>(null);
  return (
    <ExampleSection
      id="example-row-drag"
      title="Row drag & drop"
      isNew
      description={
        <>
          <C>rowDragEnabled</C> adds a grip column; drag a row (the body auto-scrolls near the edges) and{" "}
          <C>onRowReorder(from, to)</C> reports indices into <em>your</em> <C>data</C> array, so{" "}
          <C>arrayMove(data, from, to)</C> is always right — even when filtered or paginated. Sort a column and the grips
          disappear: since 0.3.1 rows can't be dragged while the table is sorted.
        </>
      }
      toolbar={
        <>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => {
              setRows(dragInitial);
              setLast(null);
            }}
          >
            <RotateCcw size={12} /> Reset order
          </Button>
          <Status>{last ?? "Drag a row by its grip"}</Status>
        </>
      }
      code={fullCode(
        `  const [rows, setRows] = useState(data);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={rows}
      rowKey="id"
      pagination={false}
      rowDragEnabled
      onRowReorder={(from, to) => setRows((prev) => arrayMove(prev, from, to))}
    />
  );`,
        {
          reactImports: "useState",
          extra: `function arrayMove<T>(arr: T[], from: number, to: number): T[] {
  const next = arr.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}`,
        },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={rows}
          rowKey="id"
          theme={theme}
          pagination={false}
          rowDragEnabled
          onRowReorder={(from, to) => {
            setLast(`onRowReorder(${from}, ${to}) — moved "${rows[from]?.name}" (${rows[from]?.id})`);
            setRows((prev) => arrayMove(prev, from, to));
          }}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 7. Row grouping & aggregations ──────────────────────────────────────────

type GroupKey = "status" | "region" | "method" | "interval";

const GROUP_OPTIONS: { value: GroupKey; label: string }[] = [
  { value: "status", label: "Status" },
  { value: "region", label: "Region" },
  { value: "method", label: "Method" },
  { value: "interval", label: "Interval" },
];

const GROUP_AGGREGATIONS = { latency: "avg", uptime: "min", interval: "max" } as const;

function GroupHeader({
  groupBy,
  groupKey,
  value,
  rows,
  aggregates,
}: {
  groupBy: GroupKey;
  groupKey: string;
  value: unknown;
  rows: Monitor[];
  aggregates: Record<string, unknown>;
}) {
  const avg = aggregates.latency as number | undefined;
  const min = aggregates.uptime as number | undefined;
  return (
    <div className="flex items-center gap-3 text-xs min-w-0">
      {groupBy === "status" ? (
        <StatusCell status={value as Monitor["status"]} />
      ) : (
        <span className="font-semibold text-sm">{groupBy === "interval" ? `every ${groupKey}s` : groupKey}</span>
      )}
      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
        {rows.length} monitors
      </Badge>
      <span className="text-muted-foreground">
        avg latency <span className="text-foreground font-medium">{avg != null ? formatLatency(Math.round(avg)) : "–"}</span>
      </span>
      <span className="text-muted-foreground flex items-center gap-1">
        worst uptime {min != null ? <UptimeBadge value={min} /> : "–"}
      </span>
    </div>
  );
}

function RowGroupingExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [groupBy, setGroupBy] = useState<GroupKey>("status");
  const [defaultCollapsed, setDefaultCollapsed] = useState(false);
  const [customHeader, setCustomHeader] = useState(false);
  const [last, setLast] = useState<string | null>(null);

  return (
    <ExampleSection
      id="example-row-grouping"
      title="Row grouping & aggregations"
      isNew
      description={
        <>
          <C>rowGrouping.groupBy</C> takes a column key; each group gets a collapsible header with its row count and the{" "}
          <C>aggregations</C> you ask for (<C>"sum" | "avg" | "count" | "min" | "max"</C> or a function). Pick another
          column, collapse a group, or switch on <C>groupHeaderRender</C> to format the header yourself.
        </>
      }
      toolbar={
        <>
          <SelectControl label="groupBy" value={groupBy} options={GROUP_OPTIONS} onChange={setGroupBy} />
          <ToggleButton active={defaultCollapsed} onClick={() => setDefaultCollapsed(!defaultCollapsed)}>
            defaultCollapsed
          </ToggleButton>
          <ToggleButton active={customHeader} onClick={() => setCustomHeader(!customHeader)}>
            groupHeaderRender
          </ToggleButton>
          <Status>{last ?? "Click a group header to toggle it"}</Status>
        </>
      }
      code={fullCode(
        `  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      pagination={false}
      rowGrouping={{
        groupBy: "${groupBy}",${defaultCollapsed ? "\n        defaultCollapsed: true," : ""}
        // Keys are column keys; shown in each group header.
        aggregations: { latency: "avg", uptime: "min", interval: "max" },
        onGroupToggle: (groupKey, collapsed) => console.log(groupKey, collapsed),${
          customHeader
            ? `
        groupHeaderRender: (groupKey, _value, rows, aggregates) => (
          <div>
            <strong>{groupKey}</strong> · {rows.length} monitors ·
            avg latency {Math.round(aggregates.latency as number)}ms ·
            worst uptime {(aggregates.uptime as number).toFixed(2)}%
          </div>
        ),`
            : ""
        }
      }}
    />
  );`,
      )}
    >
      <DemoFrame height={520}>
        <BoltTable<Monitor>
          columns={columns}
          data={allData}
          rowKey="id"
          theme={theme}
          pagination={false}
          rowGrouping={{
            groupBy,
            defaultCollapsed,
            aggregations: GROUP_AGGREGATIONS,
            onGroupToggle: (groupKey, collapsed) => setLast(`onGroupToggle("${groupKey}", ${collapsed})`),
            groupHeaderRender: customHeader
              ? (groupKey, value, rows, aggregates) => (
                  <GroupHeader groupBy={groupBy} groupKey={groupKey} value={value} rows={rows} aggregates={aggregates} />
                )
              : undefined,
          }}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 8. Tree data ────────────────────────────────────────────────────────────

interface FileNode {
  id: string;
  name: string;
  kind: "folder" | "file";
  size: number; // bytes
  modified: string; // ISO date
  children?: FileNode[];
}

function file(id: string, name: string, size: number, daysAgo: number): FileNode {
  return { id, name, kind: "file", size, modified: new Date(Date.UTC(2026, 11, 18 - daysAgo)).toISOString() };
}

function folder(id: string, name: string, children: FileNode[]): FileNode {
  return {
    id,
    name,
    kind: "folder",
    children,
    size: children.reduce((s, c) => s + c.size, 0),
    modified: children.reduce((m, c) => (c.modified > m ? c.modified : m), ""),
  };
}

const fileTree: FileNode[] = [
  folder("src", "src", [
    folder("src/components", "components", [
      file("src/components/Button.tsx", "Button.tsx", 4_210, 2),
      file("src/components/Dialog.tsx", "Dialog.tsx", 9_830, 6),
      file("src/components/Table.tsx", "Table.tsx", 21_400, 1),
      folder("src/components/icons", "icons", [
        file("src/components/icons/index.ts", "index.ts", 1_120, 30),
        file("src/components/icons/ButtonIcon.tsx", "ButtonIcon.tsx", 640, 30),
      ]),
    ]),
    folder("src/hooks", "hooks", [
      file("src/hooks/useDebounce.ts", "useDebounce.ts", 820, 45),
      file("src/hooks/useMediaQuery.ts", "useMediaQuery.ts", 1_310, 12),
    ]),
    file("src/App.tsx", "App.tsx", 3_560, 0),
    file("src/main.tsx", "main.tsx", 410, 90),
  ]),
  folder("public", "public", [
    file("public/favicon.svg", "favicon.svg", 1_740, 120),
    file("public/og-image.png", "og-image.png", 184_220, 60),
  ]),
  folder("docs", "docs", [
    file("docs/getting-started.md", "getting-started.md", 6_020, 3),
    file("docs/theming.md", "theming.md", 4_480, 8),
  ]),
  file("package.json", "package.json", 1_920, 1),
  file("README.md", "README.md", 7_310, 4),
];

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

const treeColumns: ColumnType<FileNode>[] = [
  {
    key: "name",
    dataIndex: "name",
    title: "Name",
    width: 300,
    render: (_, record) => (
      <span className="flex items-center gap-1.5 min-w-0">
        {record.kind === "folder" ? (
          <Folder size={14} className="shrink-0 text-sky-500" />
        ) : (
          <FileText size={14} className="shrink-0 text-muted-foreground" />
        )}
        <span className="truncate">{record.name}</span>
      </span>
    ),
  },
  {
    key: "kind",
    dataIndex: "kind",
    title: "Kind",
    width: 100,
    render: (value) => <span className="text-xs text-muted-foreground">{String(value)}</span>,
  },
  {
    key: "size",
    dataIndex: "size",
    title: "Size",
    width: 110,
    align: "right",
    filterType: "numberRange",
    render: (value) => <span className="text-xs tabular-nums">{formatBytes(value as number)}</span>,
  },
  {
    key: "modified",
    dataIndex: "modified",
    title: "Modified",
    width: 140,
    filterType: "dateRange",
    render: (value) => (
      <span className="text-xs text-muted-foreground">{new Date(value as string).toLocaleDateString()}</span>
    ),
  },
];

const TREE_CODE = `import { BoltTable, type ColumnType } from "bolt-table";

interface FileNode {
  id: string;
  name: string;
  kind: "folder" | "file";
  size: number;
  modified: string;
  children?: FileNode[];
}

const data: FileNode[] = [
  {
    id: "src", name: "src", kind: "folder", size: 55_000, modified: "2026-12-18",
    children: [
      {
        id: "src/components", name: "components", kind: "folder", size: 37_200, modified: "2026-12-17",
        children: [
          { id: "src/components/Button.tsx", name: "Button.tsx", kind: "file", size: 4_210, modified: "2026-12-16" },
          // …
        ],
      },
      { id: "src/App.tsx", name: "App.tsx", kind: "file", size: 3_560, modified: "2026-12-18" },
    ],
  },
  { id: "package.json", name: "package.json", kind: "file", size: 1_920, modified: "2026-12-17" },
];

const columns: ColumnType<FileNode>[] = [
  { key: "name",     dataIndex: "name",     title: "Name",     width: 300 }, // first column gets the toggle
  { key: "kind",     dataIndex: "kind",     title: "Kind",     width: 100 },
  { key: "size",     dataIndex: "size",     title: "Size",     width: 110, align: "right", filterType: "numberRange" },
  { key: "modified", dataIndex: "modified", title: "Modified", width: 140, filterType: "dateRange" },
];

export default function FileTree() {
  return (
    <BoltTable<FileNode>
      columns={columns}
      data={data}
      rowKey="id"
      pagination={false}
      treeData={{
        childrenKey: "children",
        indentSize: 20,
        defaultExpandAll: __EXPAND_ALL__,
        onExpandChange: (keys) => console.log(keys), // every expanded key, at any depth
      }}
    />
  );
}`;

function TreeDataExample() {
  const theme = useTableTheme();
  const [expandAll, setExpandAll] = useState(false);
  const [expanded, setExpanded] = useState<Key[] | null>(null);
  return (
    <ExampleSection
      id="example-tree-data"
      title="Tree data"
      isNew
      description={
        <>
          <C>treeData</C> renders nested rows from each record's <C>childrenKey</C> (default <C>"children"</C>), with
          a toggle and <C>indentSize</C> px of indent per level in the first data column. Since 0.3.1 search, column
          filters and sorting apply to every level: search for <C>button</C> and the folders leading to each match open
          (you can still collapse them); sort by Size and each folder's children sort too.
        </>
      }
      toolbar={
        <>
          <ToggleButton
            active={expandAll}
            onClick={() => {
              setExpandAll(!expandAll);
              setExpanded(null);
            }}
          >
            defaultExpandAll
          </ToggleButton>
          <Status>
            onExpandChange: {expanded ? (expanded.length ? `[${expanded.join(", ")}]` : "[]") : "—"}
          </Status>
        </>
      }
      code={TREE_CODE.replace("__EXPAND_ALL__", String(expandAll))}
    >
      <DemoFrame>
        <BoltTable<FileNode>
          key={expandAll ? "expanded" : "collapsed"}
          columns={treeColumns}
          data={fileTree}
          rowKey="id"
          theme={theme}
          pagination={false}
          treeData={{
            childrenKey: "children",
            indentSize: 20,
            defaultExpandAll: expandAll,
            onExpandChange: setExpanded,
          }}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 9. Dynamic row heights ──────────────────────────────────────────────────

interface Incident {
  id: string;
  monitor: string;
  status: Monitor["status"];
  region: string;
  notes: string;
}

const NOTE_SENTENCES = [
  "Elevated p95 latency after the 14:02 deploy.",
  "Rolled back to the previous build; error rate back to baseline within ten minutes.",
  "Upstream DNS provider reported intermittent SERVFAIL responses in this region.",
  "Certificate renewal job retried twice before succeeding.",
  "Connection pool exhausted under the nightly batch import; raised max connections from 50 to 120 and added a circuit breaker.",
  "No customer impact.",
  "Paging on-call was suppressed by the maintenance window.",
];

const incidents: Incident[] = data50.map((m, i) => ({
  id: m.id,
  monitor: m.name,
  status: m.status,
  region: m.region,
  notes: Array.from({ length: (i * 7) % 5 }, (_, j) => NOTE_SENTENCES[(i + j * 3) % NOTE_SENTENCES.length])
    .concat(NOTE_SENTENCES[i % NOTE_SENTENCES.length])
    .join(" "),
}));

const incidentColumns: ColumnType<Incident>[] = [
  { key: "monitor", dataIndex: "monitor", title: "Monitor", width: 170 },
  {
    key: "status",
    dataIndex: "status",
    title: "Status",
    width: 120,
    render: (value) => <StatusCell status={value as Monitor["status"]} />,
  },
  { key: "notes", dataIndex: "notes", title: "Notes", width: 420 },
  {
    key: "region",
    dataIndex: "region",
    title: "Region",
    width: 130,
    render: (value) => <span className="text-xs font-mono text-muted-foreground">{String(value)}</span>,
  },
];

function DynamicHeightExample() {
  const theme = useTableTheme();
  const [dynamic, setDynamic] = useState(true);
  return (
    <ExampleSection
      id="example-dynamic-row-height"
      title="Dynamic row heights"
      isNew
      description={
        <>
          With <C>enableDynamicRowHeight</C> each row grows to fit its content and cell text wraps instead of
          truncating; <C>rowHeight</C> becomes the minimum. Resize the Notes column and watch rows re-measure. Since
          0.3.1 unmeasured rows are estimated from the average, so the scrollbar is accurate and End jumps to the last
          row. Column virtualization stays off in this mode.
        </>
      }
      toolbar={
        <ToggleButton active={dynamic} onClick={() => setDynamic(!dynamic)}>
          enableDynamicRowHeight
        </ToggleButton>
      }
      code={`import { BoltTable, type ColumnType } from "bolt-table";

interface Incident {
  id: string;
  monitor: string;
  status: "active" | "degraded" | "down" | "paused";
  region: string;
  notes: string; // free text of any length
}

const columns: ColumnType<Incident>[] = [
  { key: "monitor", dataIndex: "monitor", title: "Monitor", width: 170 },
  { key: "status",  dataIndex: "status",  title: "Status",  width: 120 },
  { key: "notes",   dataIndex: "notes",   title: "Notes",   width: 420 },
  { key: "region",  dataIndex: "region",  title: "Region",  width: 130 },
];

export default function Example({ data }: { data: Incident[] }) {
  return (
    <BoltTable<Incident>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={40} // minimum height
      ${dynamic ? "enableDynamicRowHeight" : "// enableDynamicRowHeight  (off: text truncates at 40px)"}
    />
  );
}`}
    >
      <DemoFrame height={480}>
        <BoltTable<Incident>
          key={dynamic ? "dynamic" : "fixed"}
          columns={incidentColumns}
          data={incidents}
          rowKey="id"
          theme={theme}
          rowHeight={40}
          enableDynamicRowHeight={dynamic}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 10. Row styling ─────────────────────────────────────────────────────────

const ROW_TINT: Partial<Record<Monitor["status"], string>> = {
  down: "rgba(239, 68, 68, 0.12)",
  degraded: "rgba(234, 179, 8, 0.12)",
};

function RowStylingExample() {
  const theme = useTableTheme();
  const columns = useMemo(
    () => buildColumns().map((c) => (c.key === "name" ? { ...c, pinned: "left" as const } : c)),
    [],
  );
  const [useStyle, setUseStyle] = useState(true);
  const [useClass, setUseClass] = useState(true);
  return (
    <ExampleSection
      id="example-row-styling"
      title="Row styling"
      isNew
      description={
        <>
          <C>rowStyle(record, index)</C> returns inline styles per row; a plain background color also tints pinned cells
          (scroll right — the pinned Monitor column stays red/yellow) and keeps the hover/selected tint on top.{" "}
          <C>rowClassName(record, index)</C> adds classes — here paused monitors are faded.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={useStyle} onClick={() => setUseStyle(!useStyle)}>
            rowStyle
          </ToggleButton>
          <ToggleButton active={useClass} onClick={() => setUseClass(!useClass)}>
            rowClassName
          </ToggleButton>
        </>
      }
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns.map((c) => (c.key === "name" ? { ...c, pinned: "left" as const } : c))}
      data={data}
      rowKey="id"${
        useStyle
          ? `
      // A plain color (not a gradient) is also applied to pinned cells.
      rowStyle={(record) =>
        record.status === "down"
          ? { backgroundColor: "rgba(239, 68, 68, 0.12)" }
          : record.status === "degraded"
            ? { backgroundColor: "rgba(234, 179, 8, 0.12)" }
            : {}
      }`
          : ""
      }${
        useClass
          ? `
      rowClassName={(record) => (record.status === "paused" ? "opacity-50 italic" : "")}`
          : ""
      }
    />
  );`)}
    >
      <Callout type="tip">
        Put row <em>colors</em> in <C>rowStyle</C>. The table's own row background is an unlayered CSS rule, so utility
        classes that live in a cascade layer (Tailwind v4's <C>bg-*</C>) lose to it; classes are best for opacity, font
        and text decoration.
      </Callout>
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          theme={theme}
          rowStyle={useStyle ? (record) => (ROW_TINT[record.status] ? { backgroundColor: ROW_TINT[record.status] } : {}) : undefined}
          rowClassName={useClass ? (record) => (isPaused(record) ? "opacity-50 italic" : "") : undefined}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 11. Row keys ────────────────────────────────────────────────────────────

/** Ten monitors, one duplicated id (different region) and a `null` entry. */
const keyRows = [
  ...allData.slice(0, 6),
  { ...allData[0], region: "eu-north-1" },
  ...allData.slice(6, 9),
  null,
] as Monitor[];

const keyById = (r: Monitor) => `${r.id}@${r.region}`;

function RowKeysExample() {
  const theme = useTableTheme();
  const [mode, setMode] = useState<"string" | "function">("string");
  const columns = useMemo<ColumnType<Monitor>[]>(
    () => [
      {
        key: "__key",
        title: "Row key",
        width: 200,
        sortable: false,
        filterable: false,
        render: (_, record) => (
          <span className="text-xs font-mono">{mode === "string" ? record.id : keyById(record)}</span>
        ),
      },
      ...buildColumns().slice(0, 4),
    ],
    [mode],
  );
  return (
    <ExampleSection
      id="example-row-keys"
      title="Row keys"
      isNew
      description={
        <>
          <C>rowKey</C> (default <C>"id"</C>) is a property name or a function returning a string; selection, expansion,
          pinning and the master-detail panel all track rows by it. This data has two rows with id <C>mon-001</C> and a{" "}
          <C>null</C> entry. Since 0.3.1 the second duplicate gets an internal <C>__dup1</C> suffix and a development
          warning (check the console) instead of colliding; <C>null</C> entries are skipped. A function key fixes the
          duplicate.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={mode === "string"} onClick={() => setMode("string")}>
            rowKey="id"
          </ToggleButton>
          <ToggleButton active={mode === "function"} onClick={() => setMode("function")}>
            rowKey={"{fn}"}
          </ToggleButton>
          <Status>
            {mode === "string"
              ? 'console: Duplicate row key "mon-001". Row keys must be unique; check the `rowKey` prop.'
              : "every key is unique"}
          </Status>
        </>
      }
      code={fullCode(
        `  // \`data\` may contain null entries — they are skipped.
  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
${
  mode === "string"
    ? `      rowKey="id" // duplicate ids work (suffixed internally) but warn in development`
    : `      rowKey={(record) => \`\${record.id}@\${record.region}\`} // must return a string`
}
    />
  );`,
      )}
    >
      <DemoFrame height={420}>
        <BoltTable<Monitor>
          columns={columns}
          data={keyRows}
          rowKey={mode === "string" ? "id" : keyById}
          theme={theme}
          pagination={false}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 12. Row animation ───────────────────────────────────────────────────────

const animInitial = allData.slice(0, 12);

function shuffle<T>(arr: T[]): T[] {
  const next = arr.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function RowAnimationExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [rows, setRows] = useState(animInitial);
  const [animate, setAnimate] = useState(true);
  return (
    <ExampleSection
      id="example-row-animation"
      title="Row animation"
      description={
        <>
          <C>enableRowAnimation</C> slides rows to their new position when the order changes — after a sort, a filter, a
          drag or new <C>data</C>. Press Shuffle, sort by Latency, or turn it off to compare. Rows that enter the
          viewport from far away simply appear.
        </>
      }
      toolbar={
        <>
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setRows((r) => shuffle(r))}>
            <Shuffle size={12} /> Shuffle
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => setRows((r) => r.slice().sort((a, b) => a.latency - b.latency))}
          >
            <ArrowDownUp size={12} /> Order by latency
          </Button>
          <ToggleButton active={animate} onClick={() => setAnimate(!animate)}>
            enableRowAnimation
          </ToggleButton>
        </>
      }
      code={fullCode(
        `  const [rows, setRows] = useState(data);

  return (
    <>
      <button onClick={() => setRows((r) => shuffle(r))}>Shuffle</button>
      <BoltTable<Monitor>
        columns={columns}
        data={rows}
        rowKey="id" // rows are matched by key, so they can move
        pagination={false}
        enableRowAnimation${animate ? "" : "={false}"}
      />
    </>
  );`,
        {
          reactImports: "useState",
          extra: `function shuffle<T>(arr: T[]): T[] {
  const next = arr.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}`,
        },
      )}
    >
      <DemoFrame height={520}>
        <BoltTable<Monitor>
          columns={columns}
          data={rows}
          rowKey="id"
          theme={theme}
          pagination={false}
          enableRowAnimation={animate}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

export const rowExamples: ExampleDef[] = [
  { id: "example-row-selection", label: "Row selection", isNew: true, Component: SelectionExample },
  { id: "example-expandable", label: "Expandable rows", isNew: true, Component: ExpandableExample },
  { id: "example-master-detail", label: "Master–detail", Component: MasterDetailExample },
  { id: "example-row-click", label: "Row click", Component: RowClickExample },
  { id: "example-row-pinning", label: "Row pinning", isNew: true, Component: RowPinningExample },
  { id: "example-row-drag", label: "Row drag & drop", isNew: true, Component: RowDragExample },
  { id: "example-row-grouping", label: "Grouping & aggregations", isNew: true, Component: RowGroupingExample },
  { id: "example-tree-data", label: "Tree data", isNew: true, Component: TreeDataExample },
  { id: "example-dynamic-row-height", label: "Dynamic row heights", isNew: true, Component: DynamicHeightExample },
  { id: "example-row-styling", label: "Row styling", isNew: true, Component: RowStylingExample },
  { id: "example-row-keys", label: "Row keys", isNew: true, Component: RowKeysExample },
  { id: "example-row-animation", label: "Row animation", Component: RowAnimationExample },
];
