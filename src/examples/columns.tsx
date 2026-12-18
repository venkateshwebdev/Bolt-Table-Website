import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BoltTable, type ColumnContextMenuItem, type ColumnType } from "bolt-table";
import { Bell, ChartColumn, Copy, FileDown, Hash, RotateCcw, Trash2, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoFrame, ExampleSection, C, ToggleButton } from "@/site/ui";
import { useTableTheme } from "@/site/theme";
import { buildColumns, data50, fullCode, CODE_TYPES, type Monitor } from "@/site/monitor";
import type { ExampleDef } from "./types";

// ─── Small shared bits ───────────────────────────────────────────────────────

/** Monospaced "last event" readout shown in demo toolbars. */
function EventLog({ children }: { children: ReactNode }) {
  return <span className="text-xs text-muted-foreground font-mono truncate max-w-full">{children}</span>;
}

function ResetButton({ onClick, children = "Reset" }: { onClick: () => void; children?: ReactNode }) {
  return (
    <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={onClick}>
      <RotateCcw size={12} />
      {children}
    </Button>
  );
}

/** Leaf columns from `buildColumns()`, by key, so demos can rearrange them without repeating renderers. */
function monitorColumnsByKey(opts?: Parameters<typeof buildColumns>[0]) {
  return Object.fromEntries(buildColumns(opts).map((c) => [c.key, c])) as Record<string, ColumnType<Monitor>>;
}

// ─── 1. Pinning ──────────────────────────────────────────────────────────────

function PinningExample() {
  const theme = useTableTheme();
  const [pinActions, setPinActions] = useState(true);
  const [lastPin, setLastPin] = useState<string | null>(null);
  const columns = useMemo<ColumnType<Monitor>[]>(
    () =>
      buildColumns({ withActions: true }).map((col) => {
        if (col.key === "name") return { ...col, defaultPinned: "left" };
        if (col.key === "actions") return { ...col, pinned: pinActions ? "right" : false };
        return col;
      }),
    [pinActions],
  );
  return (
    <ExampleSection
      id="example-column-pinning"
      title="Column pinning"
      isNew
      description={
        <>
          Scroll sideways: <strong>Monitor</strong> starts pinned left (<C>defaultPinned</C>, a starting point the user
          can change) and <strong>Actions</strong> is pinned right by the app (<C>pinned</C>). Right-click any header to
          pin it left/right, or click the pin icon on a pinned header to unpin. Whenever the <C>pinned</C> prop changes
          it wins over the user's choice again — try the toolbar button. Pinned columns are opaque and a divider marks
          their edge.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={pinActions} onClick={() => setPinActions((p) => !p)}>
            App: pin Actions right
          </ToggleButton>
          <EventLog>{lastPin ?? "onColumnPin: —"}</EventLog>
        </>
      }
      code={fullCode(
        `  const [pinActions, setPinActions] = useState(true);

  const pinnedColumns = useMemo<ColumnType<Monitor>[]>(
    () => [
      // Starting side only — the user can unpin or move it.
      { ...columns[0], defaultPinned: "left" },
      ...columns.slice(1),
      // Controlled by the app: whenever \`pinActions\` changes it takes precedence again.
      {
        key: "actions",
        title: "Actions",
        width: 100,
        sortable: false,
        filterable: false,
        pinned: pinActions ? "right" : false,
        render: () => <button>Details</button>,
      },
    ],
    [pinActions],
  );

  return (
    <>
      <button onClick={() => setPinActions((p) => !p)}>Toggle Actions pin</button>
      <BoltTable<Monitor>
        columns={pinnedColumns}
        data={data}
        rowKey="id"
        rowHeight={48}
        onColumnPin={(key, pinned) => console.log(key, pinned)} // "left" | "right" | false
      />
    </>
  );`,
        { reactImports: "useMemo, useState" },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          onColumnPin={(key, pinned) => setLastPin(`onColumnPin("${key}", ${pinned === false ? "false" : `"${pinned}"`})`)}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 2. Resizing ─────────────────────────────────────────────────────────────

function ResizeExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [mount, setMount] = useState(0);
  const changed = Object.entries(widths);
  return (
    <ExampleSection
      id="example-column-resize"
      title="Resizing & auto-fit"
      description={
        <>
          Drag the right edge of a header to resize (a guide line follows the pointer; the width applies on release,
          minimum 40px). Double-click the edge to auto-fit the column to its title and the rows currently on screen.
          Each column starts at its <C>width</C> (150px when omitted; the last column stretches to fill), and{" "}
          <C>onColumnResize</C> reports the final width.
        </>
      }
      toolbar={
        <>
          <ResetButton
            onClick={() => {
              setWidths({});
              setMount((m) => m + 1);
            }}
          >
            Reset widths
          </ResetButton>
          <EventLog>
            {changed.length === 0
              ? "onColumnResize: —"
              : changed.map(([key, w]) => `${key}: ${w}px`).join("  ·  ")}
          </EventLog>
        </>
      }
      code={fullCode(
        `  return (
    <BoltTable<Monitor>
      columns={columns} // each column's \`width\` is its starting width
      data={data}
      rowKey="id"
      rowHeight={48}
      onColumnResize={(columnKey, newWidth) => {
        // Fires once when the drag ends (or after a double-click auto-fit).
        console.log(columnKey, newWidth);
      }}
    />
  );`,
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          key={mount}
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          onColumnResize={(key, w) => setWidths((prev) => ({ ...prev, [key]: w }))}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 3. Reordering ───────────────────────────────────────────────────────────

function ReorderExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [hideGrip, setHideGrip] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const [mount, setMount] = useState(0);
  return (
    <ExampleSection
      id="example-column-reorder"
      title="Reordering columns"
      isNew
      description={
        <>
          Drag a header sideways to move it; a click still sorts, because dragging only starts once the pointer has
          moved 4px. Since 0.3.1 the grip sits in its own space before the title instead of over the column edge —
          toggle <C>hideGripIcon</C> to drop it (headers stay draggable). <C>onColumnOrderChange</C> receives every
          column key in the new order. Pinned columns don't drag.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={hideGrip} onClick={() => setHideGrip((h) => !h)}>
            hideGripIcon
          </ToggleButton>
          <ResetButton
            onClick={() => {
              setOrder(null);
              setMount((m) => m + 1);
            }}
          >
            Reset order
          </ResetButton>
          <EventLog>{order ? `[${order.join(", ")}]` : "onColumnOrderChange: —"}</EventLog>
        </>
      }
      code={fullCode(
        `  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      hideGripIcon={${hideGrip}}
      onColumnOrderChange={(newOrder) => {
        // Every column key in its new order, e.g. ["status", "name", "region", ...]
        console.log(newOrder);
      }}
    />
  );`,
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          key={mount}
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          hideGripIcon={hideGrip}
          onColumnOrderChange={setOrder}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 4. Hiding & column picker ───────────────────────────────────────────────

function HidingExample() {
  const theme = useTableTheme();
  const [hideLatency, setHideLatency] = useState(false);
  const [showPicker, setShowPicker] = useState(true);
  const [customLabel, setCustomLabel] = useState(false);
  const [lastHide, setLastHide] = useState<string | null>(null);
  const columns = useMemo<ColumnType<Monitor>[]>(
    () =>
      buildColumns().map((col) => {
        if (col.key === "interval" || col.key === "tags") return { ...col, defaultHidden: true };
        if (col.key === "latency") return { ...col, hidden: hideLatency };
        return col;
      }),
    [hideLatency],
  );
  return (
    <ExampleSection
      id="example-column-hiding"
      title="Hiding columns & column picker"
      isNew
      description={
        <>
          <strong>Interval</strong> and <strong>Tags</strong> start hidden (<C>defaultHidden</C>) — bring them back from
          the toolbar's column picker. <strong>Latency</strong> follows the app's <C>hidden</C> prop: the user can still
          toggle it, but each time the prop changes it takes over again. Right-click a header and choose "Hide Column",
          or use the picker. <C>showColumnSettings</C> and <C>columnSettingsLabel</C> control the picker button;{" "}
          <C>onColumnHide</C> reports changes. Pinned columns can't be hidden.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={hideLatency} onClick={() => setHideLatency((h) => !h)}>
            App: hide Latency
          </ToggleButton>
          <ToggleButton active={showPicker} onClick={() => setShowPicker((s) => !s)}>
            showColumnSettings
          </ToggleButton>
          <ToggleButton active={customLabel} onClick={() => setCustomLabel((c) => !c)}>
            columnSettingsLabel="Fields"
          </ToggleButton>
          <EventLog>{lastHide ?? "onColumnHide: —"}</EventLog>
        </>
      }
      code={fullCode(
        `  const [hideLatency, setHideLatency] = useState(false);

  const visibleColumns = useMemo<ColumnType<Monitor>[]>(
    () =>
      columns.map((col) => {
        // Start hidden; the user can show them from the column picker.
        if (col.key === "interval" || col.key === "tags") return { ...col, defaultHidden: true };
        // App-controlled: whenever \`hideLatency\` changes it wins over the user's choice.
        if (col.key === "latency") return { ...col, hidden: hideLatency };
        return col;
      }),
    [hideLatency],
  );

  return (
    <>
      <button onClick={() => setHideLatency((h) => !h)}>Toggle Latency</button>
      <BoltTable<Monitor>
        columns={visibleColumns}
        data={data}
        rowKey="id"
        rowHeight={48}
        showColumnSettings={${showPicker}}${customLabel ? `\n        columnSettingsLabel="Fields"` : ""}
        onColumnHide={(columnKey, hidden) => console.log(columnKey, hidden)}
      />
    </>
  );`,
        { reactImports: "useMemo, useState" },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          showColumnSettings={showPicker}
          columnSettingsLabel={customLabel ? "Fields" : undefined}
          onColumnHide={(key, hidden) => setLastHide(`onColumnHide("${key}", ${hidden})`)}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 5. Persistence ──────────────────────────────────────────────────────────

const PERSIST_KEY = "docs-monitors";
/** BoltTable stores the layout under `bt_<storageKey>`. */
const PERSIST_STORAGE_KEY = `bt_${PERSIST_KEY}`;

function readSavedLayout(): string | null {
  try {
    return localStorage.getItem(PERSIST_STORAGE_KEY);
  } catch {
    return null;
  }
}

function PersistenceExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [mount, setMount] = useState(0);
  const [saved, setSaved] = useState<string | null>(readSavedLayout);
  // The table writes to localStorage right after it re-renders, so read it back on the next frame.
  const refresh = () => requestAnimationFrame(() => setSaved(readSavedLayout()));
  const reset = () => {
    try {
      localStorage.removeItem(PERSIST_STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    setSaved(null);
    setMount((m) => m + 1); // remount so the table starts from the column props again
  };
  return (
    <ExampleSection
      id="example-column-persistence"
      title="Column persistence"
      isNew
      description={
        <>
          Resize, reorder, pin or hide some columns, then reload the page — the layout comes back.{" "}
          <C>columnPersistence</C> saves it to <C>localStorage</C> under <C>{`bt_<storageKey>`}</C> and restores it before
          the first paint. Each <C>persist*</C> flag defaults to <C>true</C>. Since 0.3.1 saved layouts survive{" "}
          <C>columns</C> that arrive after mount, and changing <C>storageKey</C> no longer carries the previous layout
          over.
        </>
      }
      toolbar={
        <>
          <ResetButton onClick={reset}>Reset layout</ResetButton>
          <span className="text-xs text-muted-foreground">
            Stored under <C>{PERSIST_STORAGE_KEY}</C>
          </span>
        </>
      }
      code={fullCode(
        `  const [version, setVersion] = useState(0);

  return (
    <>
      <button
        onClick={() => {
          // BoltTable saves under "bt_" + storageKey.
          localStorage.removeItem("bt_${PERSIST_KEY}");
          setVersion((v) => v + 1); // remount to start from the column props
        }}
      >
        Reset layout
      </button>
      <BoltTable<Monitor>
        key={version}
        columns={columns}
        data={data}
        rowKey="id"
        rowHeight={48}
        columnPersistence={{
          storageKey: "${PERSIST_KEY}",
          persistOrder: true,
          persistWidths: true,
          persistVisibility: true,
          persistPinned: true,
        }}
      />
    </>
  );`,
        { reactImports: "useState" },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          key={mount}
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          columnPersistence={{
            storageKey: PERSIST_KEY,
            persistOrder: true,
            persistWidths: true,
            persistVisibility: true,
            persistPinned: true,
          }}
          onColumnResize={refresh}
          onColumnOrderChange={refresh}
          onColumnPin={refresh}
          onColumnHide={refresh}
        />
      </DemoFrame>
      <div className="rounded-lg border bg-muted/50 px-3 py-2 text-xs font-mono text-muted-foreground overflow-x-auto whitespace-nowrap">
        <span className="text-foreground">localStorage["{PERSIST_STORAGE_KEY}"]</span> ={" "}
        {saved ?? "null — change the layout to save it"}
      </div>
    </ExampleSection>
  );
}

// ─── 6. Column groups ────────────────────────────────────────────────────────

function ColumnGroupsExample() {
  const theme = useTableTheme();
  const [pinService, setPinService] = useState(true);
  const [hideConfig, setHideConfig] = useState(false);
  const columns = useMemo<ColumnType<Monitor>[]>(() => {
    const c = monitorColumnsByKey();
    return [
      {
        key: "service",
        title: "Service",
        pinned: pinService ? "left" : false, // applies to every leaf below
        children: [c.name, c.region],
      },
      {
        key: "health",
        title: "Health",
        children: [
          c.status,
          { key: "performance", title: "Performance", children: [c.latency, c.uptime] },
        ],
      },
      {
        key: "config",
        title: "Check config",
        hidden: hideConfig, // hides all three leaves
        children: [
          { key: "request", title: "Request", children: [c.method, c.interval] },
          c.lastChecked,
        ],
      },
      c.tags, // a top-level leaf spans every header row
    ];
  }, [pinService, hideConfig]);
  return (
    <ExampleSection
      id="example-column-groups"
      title="Column groups (multi-level headers)"
      isNew
      description={
        <>
          Give a column <C>children</C> to turn it into a group header — nest groups as deep as you need (three header
          rows here). Only leaf columns render cells and need a <C>dataIndex</C>. Since 0.3.1 <C>hidden</C>,{" "}
          <C>pinned</C>, <C>defaultHidden</C> and <C>defaultPinned</C> set on a group apply to its leaves (a leaf's own
          value wins). Dragging reorders columns within their group; a group header splits where its leaves are pinned
          or moved apart.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={pinService} onClick={() => setPinService((p) => !p)}>
            Pin "Service" group left
          </ToggleButton>
          <ToggleButton active={hideConfig} onClick={() => setHideConfig((h) => !h)}>
            Hide "Check config" group
          </ToggleButton>
        </>
      }
      code={`import { useMemo } from "react";
import { BoltTable, type ColumnType } from "bolt-table";

${CODE_TYPES}

export default function Example({
  data,
  pinService,
  hideConfig,
}: {
  data: Monitor[];
  pinService: boolean;
  hideConfig: boolean;
}) {
  const columns = useMemo<ColumnType<Monitor>[]>(
    () => [
      {
        key: "service",
        title: "Service",
        pinned: pinService ? "left" : false, // applies to every leaf below
        children: [
          { key: "name", dataIndex: "name", title: "Monitor", width: 200 },
          { key: "region", dataIndex: "region", title: "Region", width: 140 },
        ],
      },
      {
        key: "health",
        title: "Health",
        children: [
          { key: "status", dataIndex: "status", title: "Status", width: 120 },
          {
            key: "performance",
            title: "Performance",
            children: [
              { key: "latency", dataIndex: "latency", title: "Latency", width: 160 },
              { key: "uptime", dataIndex: "uptime", title: "Uptime", width: 100, align: "right" },
            ],
          },
        ],
      },
      {
        key: "config",
        title: "Check config",
        hidden: hideConfig, // hides all three leaves
        children: [
          {
            key: "request",
            title: "Request",
            children: [
              { key: "method", dataIndex: "method", title: "Method", width: 90 },
              { key: "interval", dataIndex: "interval", title: "Interval", width: 90, align: "right" },
            ],
          },
          { key: "lastChecked", dataIndex: "lastChecked", title: "Last Checked", width: 130 },
        ],
      },
      { key: "tags", dataIndex: "tags", title: "Tags", width: 200, sortable: false },
    ],
    [pinService, hideConfig],
  );

  return <BoltTable<Monitor> columns={columns} data={data} rowKey="id" rowHeight={48} />;
}`}
    >
      <DemoFrame height={480}>
        <BoltTable<Monitor> columns={columns} data={data50} rowKey="id" rowHeight={48} theme={theme} />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 7. Alignment ────────────────────────────────────────────────────────────

const ALIGNMENT: Record<string, Pick<ColumnType<Monitor>, "align" | "headerAlign">> = {
  status: { align: "center" },
  latency: { align: "right" },
  uptime: { align: "right" },
  method: { align: "center" },
  interval: { align: "right" },
  lastChecked: { align: "right", headerAlign: "center" },
  tags: { headerAlign: "center" },
};

function AlignmentExample() {
  const theme = useTableTheme();
  const [aligned, setAligned] = useState(true);
  const columns = useMemo<ColumnType<Monitor>[]>(
    () =>
      buildColumns().map((col) => {
        // Strip buildColumns' own alignment for the "all left" comparison.
        const base: ColumnType<Monitor> = { ...col, align: undefined, headerAlign: undefined };
        return aligned ? { ...base, ...ALIGNMENT[col.key] } : base;
      }),
    [aligned],
  );
  return (
    <ExampleSection
      id="example-column-alignment"
      title="Alignment"
      isNew
      description={
        <>
          <C>align</C> lines up cell content — including custom <C>render</C> output — and the header with it, so
          numbers can sit flush right under their title. <C>headerAlign</C> overrides the header alone: here{" "}
          <strong>Last Checked</strong> is right-aligned with a centered title and <strong>Tags</strong> has a centered
          title over left-aligned badges. Toggle to compare with the default (left).
        </>
      }
      toolbar={
        <>
          <ToggleButton active={aligned} onClick={() => setAligned(true)}>
            align / headerAlign
          </ToggleButton>
          <ToggleButton active={!aligned} onClick={() => setAligned(false)}>
            Default (left)
          </ToggleButton>
        </>
      }
      code={`import { BoltTable, type ColumnType } from "bolt-table";

${CODE_TYPES}

const columns: ColumnType<Monitor>[] = [
  { key: "name",        dataIndex: "name",        title: "Monitor",      width: 200 },
  { key: "status",      dataIndex: "status",      title: "Status",       width: 120, align: "center" },
  { key: "region",      dataIndex: "region",      title: "Region",       width: 140 },
  { key: "latency",     dataIndex: "latency",     title: "Latency",      width: 160, align: "right" },
  { key: "uptime",      dataIndex: "uptime",      title: "Uptime",       width: 100, align: "right" },
  { key: "method",      dataIndex: "method",      title: "Method",       width: 90,  align: "center" },
  { key: "interval",    dataIndex: "interval",    title: "Interval",     width: 90,  align: "right" },
  // Cells flush right, title centered
  { key: "lastChecked", dataIndex: "lastChecked", title: "Last Checked", width: 130, align: "right", headerAlign: "center" },
  // Cells left (default), title centered
  { key: "tags",        dataIndex: "tags",        title: "Tags",         width: 200, headerAlign: "center", sortable: false },
];

export default function Example({ data }: { data: Monitor[] }) {
  return <BoltTable<Monitor> columns={columns} data={data} rowKey="id" rowHeight={48} />;
}`}
    >
      <DemoFrame>
        <BoltTable<Monitor> columns={columns} data={data50} rowKey="id" rowHeight={48} theme={theme} />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 8. Many columns ─────────────────────────────────────────────────────────

interface WideRow {
  id: number;
  host: string;
  [metric: string]: number | string;
}

const WIDE_COLUMN_COUNT = 80;
const WIDE_ROW_COUNT = 5_000;

function buildWideColumns(): ColumnType<WideRow>[] {
  const cols: ColumnType<WideRow>[] = [{ key: "host", dataIndex: "host", title: "Host", width: 160, pinned: "left" }];
  for (let i = 1; i < WIDE_COLUMN_COUNT; i++) {
    const key = `m${i}`;
    cols.push({ key, dataIndex: key, title: `Metric ${i}`, width: 110, align: "right", filterType: "numberRange" });
  }
  return cols;
}

/** Deterministic pseudo-random values so the demo looks the same on every load. */
function buildWideData(): WideRow[] {
  const rows: WideRow[] = [];
  for (let r = 0; r < WIDE_ROW_COUNT; r++) {
    const row: WideRow = { id: r, host: `node-${String(r + 1).padStart(4, "0")}` };
    for (let i = 1; i < WIDE_COLUMN_COUNT; i++) {
      row[`m${i}`] = ((r + 1) * 9301 + i * 49297) % 1000;
    }
    rows.push(row);
  }
  return rows;
}

function ManyColumnsExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildWideColumns(), []);
  const data = useMemo(() => buildWideData(), []);
  const [virtualize, setVirtualize] = useState(true);
  const [cellCount, setCellCount] = useState<number | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  // Count rendered body cells so the difference is visible.
  useEffect(() => {
    const id = setInterval(() => {
      const el = frameRef.current;
      if (el) setCellCount(el.querySelectorAll("[data-bt-cell]").length);
    }, 500);
    return () => clearInterval(id);
  }, []);

  return (
    <ExampleSection
      id="example-column-virtualization"
      title="Many columns (column virtualization)"
      isNew
      description={
        <>
          {WIDE_COLUMN_COUNT} columns × {WIDE_ROW_COUNT.toLocaleString()} rows. Rows are always virtualized; since 0.3.1
          columns are too, automatically, once more than 30 are visible (not with <C>enableDynamicRowHeight</C>) — only
          the cells scrolled into view are rendered while every header stays in place. Scroll in both directions, then
          switch to <C>{`enableColumnVirtualization={false}`}</C> and watch the cell count.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={virtualize} onClick={() => setVirtualize(true)}>
            Auto (on)
          </ToggleButton>
          <ToggleButton active={!virtualize} onClick={() => setVirtualize(false)}>
            enableColumnVirtualization=false
          </ToggleButton>
          <span className="text-xs text-muted-foreground font-mono">
            cells in DOM: {cellCount == null ? "—" : cellCount.toLocaleString()}
          </span>
        </>
      }
      code={`import { BoltTable, type ColumnType } from "bolt-table";

interface WideRow {
  id: number;
  host: string;
  [metric: string]: number | string;
}

const columns: ColumnType<WideRow>[] = [
  { key: "host", dataIndex: "host", title: "Host", width: 160, pinned: "left" },
  ...Array.from({ length: ${WIDE_COLUMN_COUNT - 1} }, (_, i): ColumnType<WideRow> => ({
    key: \`m\${i + 1}\`,
    dataIndex: \`m\${i + 1}\`,
    title: \`Metric \${i + 1}\`,
    width: 110,
    align: "right",
    filterType: "numberRange",
  })),
];

export default function Example({ data }: { data: WideRow[] }) {
  return (
    <BoltTable<WideRow>
      columns={columns}
      data={data} // ${WIDE_ROW_COUNT.toLocaleString()} rows
      rowKey="id"
      pagination={false}${virtualize ? `
      // Column virtualization is on automatically above 30 visible columns.` : `
      enableColumnVirtualization={false} // render every column`}
    />
  );
}`}
    >
      <DemoFrame height={480}>
        <div ref={frameRef} className="h-full">
          <BoltTable<WideRow>
            columns={columns}
            data={data}
            rowKey="id"
            pagination={false}
            theme={theme}
            enableColumnVirtualization={virtualize ? undefined : false}
          />
        </div>
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 9. Header context menu items ────────────────────────────────────────────

const NUMERIC_KEYS = new Set(["latency", "uptime", "interval"]);

function HeaderMenuExample() {
  const theme = useTableTheme();
  const [message, setMessage] = useState<string | null>(null);

  const tableItems = useMemo<ColumnContextMenuItem[]>(
    () => [
      {
        key: "copy-key",
        icon: <Copy size={12} />,
        label: (columnKey) => `Copy key "${columnKey}"`,
        onClick: (columnKey) => {
          navigator.clipboard?.writeText(columnKey).catch(() => {});
          setMessage(`Copied "${columnKey}" to the clipboard`);
        },
      },
      {
        key: "summarize",
        // Label and icon can depend on the column.
        icon: (columnKey) => (NUMERIC_KEYS.has(columnKey) ? <ChartColumn size={12} /> : <Hash size={12} />),
        label: (columnKey) => (NUMERIC_KEYS.has(columnKey) ? "Chart this column" : "Count distinct values"),
        onClick: (columnKey) => {
          if (NUMERIC_KEYS.has(columnKey)) {
            setMessage(`Chart requested for "${columnKey}"`);
          } else {
            const distinct = new Set(data50.map((r) => String(r[columnKey as keyof Monitor]))).size;
            setMessage(`"${columnKey}" has ${distinct} distinct values in these 50 rows`);
          }
        },
      },
      {
        key: "export",
        icon: <FileDown size={12} />,
        label: "Export column (Pro)",
        disabled: true,
        onClick: () => setMessage("This never fires: the item is disabled"),
      },
    ],
    [],
  );

  const columns = useMemo<ColumnType<Monitor>[]>(
    () =>
      buildColumns().map((col) => {
        if (col.key === "status") {
          return {
            ...col,
            columnHeaderContextMenuItems: [
              {
                key: "alert",
                icon: <Bell size={12} />,
                label: "Alert me when a monitor goes down",
                onClick: () => setMessage("Alert rule created for status = down"),
              },
            ],
          };
        }
        if (col.key === "name") {
          return {
            ...col,
            columnHeaderContextMenuItems: [
              {
                key: "rename",
                icon: <Type size={12} />,
                label: "Rename monitors…",
                onClick: () => setMessage("Rename dialog would open here"),
              },
              {
                key: "delete-all",
                icon: <Trash2 size={12} />,
                label: "Delete all monitors",
                danger: true,
                onClick: () => setMessage("Danger item clicked (nothing was deleted)"),
              },
            ],
          };
        }
        return col;
      }),
    [],
  );

  return (
    <ExampleSection
      id="example-column-context-menu"
      title="Header context menu items"
      description={
        <>
          Right-click any header: the items from <C>columnContextMenuItems</C> appear on every column after the built-in
          sort / filter / pin / hide entries. <strong>Monitor</strong> and <strong>Status</strong> add their own via{" "}
          <C>columnHeaderContextMenuItems</C>. <C>label</C> and <C>icon</C> can be functions of the column key (compare
          the second item on Latency vs Region); <C>danger</C> renders red and <C>disabled</C> items can't be clicked.
        </>
      }
      toolbar={<EventLog>{message ?? "Right-click a header and pick a custom item"}</EventLog>}
      code={fullCode(
        `  const columnsWithItems = useMemo<ColumnType<Monitor>[]>(
    () =>
      columns.map((col) =>
        col.key === "name"
          ? {
              ...col,
              // Only on this column, after the table-level items.
              columnHeaderContextMenuItems: [
                { key: "rename", icon: <Type size={12} />, label: "Rename monitors…", onClick: () => openRenameDialog() },
                { key: "delete-all", icon: <Trash2 size={12} />, label: "Delete all monitors", danger: true, onClick: () => confirmDeleteAll() },
              ],
            }
          : col,
      ),
    [],
  );

  return (
    <BoltTable<Monitor>
      columns={columnsWithItems}
      data={data}
      rowKey="id"
      rowHeight={48}
      columnContextMenuItems={headerItems} // on every column
    />
  );`,
        {
          reactImports: "useMemo",
          imports: `import { BoltTable, type ColumnContextMenuItem, type ColumnType } from "bolt-table";
import { ChartColumn, Copy, FileDown, Hash, Trash2, Type } from "lucide-react";`,
          extra: `const NUMERIC = new Set(["latency", "uptime", "interval"]);

declare function openRenameDialog(): void;
declare function confirmDeleteAll(): void;

// Module-level (or memoized) so the menu items stay referentially stable.
const headerItems: ColumnContextMenuItem[] = [
  {
    key: "copy-key",
    icon: <Copy size={12} />,
    label: (columnKey) => \`Copy key "\${columnKey}"\`,
    onClick: (columnKey) => navigator.clipboard.writeText(columnKey),
  },
  {
    key: "summarize",
    // label and icon can be computed from the column key
    icon: (columnKey) => (NUMERIC.has(columnKey) ? <ChartColumn size={12} /> : <Hash size={12} />),
    label: (columnKey) => (NUMERIC.has(columnKey) ? "Chart this column" : "Count distinct values"),
    onClick: (columnKey) => console.log("summarize", columnKey),
  },
  { key: "export", icon: <FileDown size={12} />, label: "Export column (Pro)", disabled: true },
];`,
        },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          columnContextMenuItems={tableItems}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

export const columnExamples: ExampleDef[] = [
  { id: "example-column-pinning", label: "Column pinning", isNew: true, Component: PinningExample },
  { id: "example-column-resize", label: "Resizing & auto-fit", Component: ResizeExample },
  { id: "example-column-reorder", label: "Reordering columns", isNew: true, Component: ReorderExample },
  { id: "example-column-hiding", label: "Hiding & column picker", isNew: true, Component: HidingExample },
  { id: "example-column-persistence", label: "Column persistence", isNew: true, Component: PersistenceExample },
  { id: "example-column-groups", label: "Column groups", isNew: true, Component: ColumnGroupsExample },
  { id: "example-column-alignment", label: "Alignment", isNew: true, Component: AlignmentExample },
  { id: "example-column-virtualization", label: "Many columns", isNew: true, Component: ManyColumnsExample },
  { id: "example-column-context-menu", label: "Header context menu", Component: HeaderMenuExample },
];
