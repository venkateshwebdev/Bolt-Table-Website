import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { BoltTable, type BoltTableThemeOverrides, type ColumnType, type StylesTypes } from "bolt-table";
import { Check, ChevronDown, ChevronRight, Code2, Copy, Eye, EyeOff, Maximize2, Minimize2, RotateCcw, Table2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { generateMonitors, type Monitor } from "./data";
import { ExpandedRowContent, LatencyBar, StatusCell, TagList, UptimeBadge } from "@/site/monitor";
import { useTableTheme } from "@/site/theme";

// ─── Settings ────────────────────────────────────────────────────────────────

type Pin = "left" | "right" | false;
type OverrideKey = "headerBg" | "rowHoverBg" | "rowSelectedBg" | "pinnedColumnBg" | "border";

interface Settings {
  rows: number;
  theme: "site" | "auto" | "light" | "dark";
  accentColor: string;
  rowHeight: number;
  dynamicRowHeight: boolean;
  headerFontSize: number;
  cellFontSize: number;
  radius: number;
  overrides: Partial<Record<OverrideKey, string>>;
  pagination: boolean;
  pageSize: number;
  hidePageSelector: boolean;
  selection: "none" | "checkbox" | "radio";
  multiSort: boolean;
  disabledFilters: boolean;
  filterBuilder: boolean;
  globalSearch: boolean;
  columnSettings: boolean;
  statusBar: boolean;
  rowPinning: boolean;
  expandable: boolean;
  rowDrag: boolean;
  rowAnimation: boolean;
  groupBy: "" | "status" | "region" | "method";
  loading: boolean;
  empty: boolean;
  hidden: Record<string, boolean>;
  pinned: Record<string, Pin>;
}

const DEFAULT_ACCENT = "#1890ff";
const PAGE_SIZE_OPTIONS = [10, 15, 20, 25, 50, 100];

const DEFAULTS: Settings = {
  rows: 200,
  theme: "site",
  accentColor: DEFAULT_ACCENT,
  rowHeight: 40,
  dynamicRowHeight: false,
  headerFontSize: 12,
  cellFontSize: 13,
  radius: 6,
  overrides: {},
  pagination: true,
  pageSize: 15,
  hidePageSelector: false,
  selection: "none",
  multiSort: true,
  disabledFilters: false,
  filterBuilder: false,
  globalSearch: true,
  columnSettings: true,
  statusBar: false,
  rowPinning: false,
  expandable: false,
  rowDrag: false,
  rowAnimation: false,
  groupBy: "",
  loading: false,
  empty: false,
  hidden: {},
  pinned: { name: "left" },
};

const OVERRIDE_LABELS: Record<OverrideKey, string> = {
  headerBg: "headerBg",
  rowHoverBg: "rowHoverBg",
  rowSelectedBg: "rowSelectedBg",
  pinnedColumnBg: "pinnedColumnBg",
  border: "border",
};

// ─── Columns ─────────────────────────────────────────────────────────────────

const BASE_COLUMNS: ColumnType<Monitor>[] = [
  { key: "name", dataIndex: "name", title: "Monitor", width: 180, copy: true },
  { key: "status", dataIndex: "status", title: "Status", width: 120, render: (v) => <StatusCell status={v as Monitor["status"]} /> },
  { key: "region", dataIndex: "region", title: "Region", width: 130 },
  { key: "latency", dataIndex: "latency", title: "Latency", width: 150, filterType: "numberRange", render: (v) => <LatencyBar value={v as number} /> },
  { key: "uptime", dataIndex: "uptime", title: "Uptime", width: 100, align: "right", filterType: "numberRange", render: (v) => <UptimeBadge value={v as number} /> },
  { key: "method", dataIndex: "method", title: "Method", width: 90 },
  { key: "interval", dataIndex: "interval", title: "Interval", width: 90, align: "right" },
  { key: "tags", dataIndex: "tags", title: "Tags", width: 200, sortable: false, render: (v) => <TagList tags={v as string[]} /> },
];

/** Plain-text columns for dynamic row heights, so wrapped text actually changes row heights. */
const TEXT_RENDER_KEYS = new Set(["status", "latency", "uptime", "tags"]);

function arrayMove<T>(arr: T[], from: number, to: number) {
  const next = arr.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

// ─── Controls (all controlled, so Reset and table-driven changes show up) ───

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 min-h-6">
      <label className="text-xs text-muted-foreground shrink-0 font-mono">{label}</label>
      <div className="flex items-center gap-1.5">{children}</div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row label={label}>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
        className={`relative w-8 h-[18px] rounded-full transition-colors cursor-pointer ${value ? "bg-foreground" : "bg-muted-foreground/30"}`}
      >
        <span className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-background transition-[left] ${value ? "left-[16px]" : "left-[2px]"}`} />
      </button>
    </Row>
  );
}

function Range({ label, value, min, max, step = 1, suffix = "", onChange }: { label: string; value: number; min: number; max: number; step?: number; suffix?: string; onChange: (v: number) => void }) {
  return (
    <Row label={label}>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-20 h-1 cursor-pointer" />
      <span className="text-[11px] font-mono text-muted-foreground w-10 text-right tabular-nums">
        {value}
        {suffix}
      </span>
    </Row>
  );
}

function Select<V extends string | number>({ label, value, options, onChange }: { label: string; value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <Row label={label}>
      <select
        aria-label={label}
        value={String(value)}
        onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value)!.value)}
        className="h-6 rounded-md border border-border bg-background px-1.5 text-[11px] text-foreground cursor-pointer"
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </Row>
  );
}

/** Color picker for an optional value: empty string means "not set". */
function Color({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (v: string) => void }) {
  return (
    <Row label={label}>
      <div className="relative w-6 h-6">
        <input type="color" aria-label={`${label} color`} value={value || placeholder} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
        <div className="w-6 h-6 rounded-md border border-border" style={{ background: value || "repeating-conic-gradient(var(--color-muted) 0 25%, transparent 0 50%) 50% / 8px 8px" }} />
      </div>
      <input
        type="text"
        aria-label={label}
        value={value}
        placeholder="default"
        onChange={(e) => onChange(e.target.value)}
        className="w-[76px] h-6 rounded-md border border-border bg-transparent px-1.5 text-[11px] font-mono text-foreground"
      />
    </Row>
  );
}

function Section({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border last:border-b-0">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center justify-between w-full px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted/50 transition-colors cursor-pointer">
        {title}
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
      </button>
      {open && <div className="px-4 pb-3 space-y-2">{children}</div>}
    </div>
  );
}

// ─── Code generator ──────────────────────────────────────────────────────────

function generateCode(s: Settings, overrides: BoltTableThemeOverrides): string {
  const state: string[] = [];
  const props: string[] = [`columns={columns}`, `data={data}`, `rowKey="id"`];

  if (s.theme !== "site" && s.theme !== "auto") props.push(`theme="${s.theme}"`);
  if (s.accentColor !== DEFAULT_ACCENT) props.push(`accentColor="${s.accentColor}"`);
  if (Object.keys(overrides).length) {
    props.push(`themeOverrides={{\n${Object.entries(overrides).map(([k, v]) => `        ${k}: "${v}",`).join("\n")}\n      }}`);
  }
  if (s.rowHeight !== 40) props.push(`rowHeight={${s.rowHeight}}`);
  if (s.dynamicRowHeight) props.push(`enableDynamicRowHeight`);
  const styleParts: string[] = [];
  if (s.headerFontSize !== DEFAULTS.headerFontSize) styleParts.push(`header: { fontSize: ${s.headerFontSize} }`);
  if (s.cellFontSize !== DEFAULTS.cellFontSize) styleParts.push(`cell: { fontSize: ${s.cellFontSize} }`);
  if (styleParts.length) props.push(`styles={{ ${styleParts.join(", ")} }}`);

  if (s.pagination) {
    state.push(`const [page, setPage] = useState(1);`, `const [pageSize, setPageSize] = useState(${s.pageSize});`);
    props.push(
      `pagination={{ current: page, pageSize${s.hidePageSelector ? ", hidePageSelector: true" : ""} }}`,
      `onPaginationChange={(p, size) => {\n        setPage(p);\n        setPageSize(size);\n      }}`,
    );
  } else {
    props.push(`pagination={false}`);
  }

  if (s.selection !== "none") {
    state.push(`const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);`);
    props.push(`rowSelection={{\n        type: "${s.selection}",\n        selectedRowKeys,\n        onChange: (keys) => setSelectedRowKeys(keys),\n      }}`);
  }
  if (s.multiSort) props.push(`multiSort`);
  if (s.disabledFilters) props.push(`disabledFilters`);
  if (s.filterBuilder) props.push(`enableFilterBuilder`);
  if (!s.globalSearch) props.push(`hideGlobalSearch`);
  if (!s.columnSettings) props.push(`showColumnSettings={false}`);
  if (s.statusBar) props.push(`showStatusBar`);
  if (s.rowPinning) props.push(`rowPinning`);
  if (s.expandable) props.push(`expandable={{ expandedRowRender: (record) => <Details record={record} /> }}`);
  if (s.rowDrag) {
    props.push(`rowDragEnabled`, `onRowReorder={(from, to) => setData((d) => arrayMove(d, from, to))}`);
  }
  if (s.rowAnimation) props.push(`enableRowAnimation`);
  if (s.groupBy) props.push(`rowGrouping={{ groupBy: "${s.groupBy}", aggregations: { latency: "avg", uptime: "min" } }}`);
  if (s.loading) props.push(`isLoading`);

  const colLines = BASE_COLUMNS.map((c) => {
    const extra: string[] = [];
    if (s.hidden[c.key]) extra.push(`hidden: true`);
    if (s.pinned[c.key]) extra.push(`pinned: "${s.pinned[c.key]}"`);
    return `  { key: "${c.key}", dataIndex: "${c.dataIndex}", title: "${c.title as string}", width: ${c.width}${extra.length ? `, ${extra.join(", ")}` : ""} },`;
  });

  const lines = [
    `import { useState } from "react";`,
    `import { BoltTable, type ColumnType } from "bolt-table";`,
    ``,
    `const columns: ColumnType<Monitor>[] = [`,
    ...colLines,
    `];`,
    ``,
    `export default function MonitorsTable({ initialData }: { initialData: Monitor[] }) {`,
    s.rowDrag ? `  const [data, setData] = useState(initialData);` : `  const data = initialData;`,
    ...state.map((l) => `  ${l}`),
    ``,
    `  return (`,
    `    <div style={{ height: 560 }}>`,
    `      <BoltTable<Monitor>`,
    ...props.map((p) => `        ${p.replace(/\n/g, "\n  ")}`),
    `      />`,
    `    </div>`,
    `  );`,
    `}`,
  ];
  return lines.join("\n");
}

// ─── Playground ──────────────────────────────────────────────────────────────

export default function Playground() {
  const siteTheme = useTableTheme();
  const [s, setS] = useState<Settings>(DEFAULTS);
  const set = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => setS((prev) => ({ ...prev, [key]: value })), []);

  const [data, setData] = useState(() => generateMonitors(DEFAULTS.rows));
  const changeRows = (rows: number) => {
    set("rows", rows);
    setData(generateMonitors(rows));
  };

  const [page, setPage] = useState(1);
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
  const [fullscreen, setFullscreen] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tableKey, setTableKey] = useState(0);

  const reset = () => {
    setS(DEFAULTS);
    setData(generateMonitors(DEFAULTS.rows));
    setPage(1);
    setSelectedKeys([]);
    setShowCode(false);
    // Remount the table to drop state the user changed inside it (sorts, filters, widths, order…).
    setTableKey((k) => k + 1);
  };

  const columns = useMemo<ColumnType<Monitor>[]>(
    () =>
      BASE_COLUMNS.map((c) => ({
        ...c,
        ...(s.dynamicRowHeight && TEXT_RENDER_KEYS.has(c.key) ? { render: undefined } : null),
        hidden: !!s.hidden[c.key],
        pinned: s.pinned[c.key] ?? false,
      })),
    [s.hidden, s.pinned, s.dynamicRowHeight],
  );

  const overrides = useMemo<BoltTableThemeOverrides>(() => {
    const o: BoltTableThemeOverrides = {};
    for (const [k, v] of Object.entries(s.overrides)) if (v) o[k as OverrideKey] = v;
    if (s.radius !== DEFAULTS.radius) o.radius = `${s.radius}px`;
    return o;
  }, [s.overrides, s.radius]);

  const styles = useMemo<StylesTypes>(
    () => ({ header: { fontSize: s.headerFontSize }, cell: { fontSize: s.cellFontSize } }),
    [s.headerFontSize, s.cellFontSize],
  );

  const expandable = useMemo(
    () => (s.expandable ? { expandedRowRender: (record: Monitor) => <ExpandedRowContent record={record} /> } : undefined),
    [s.expandable],
  );

  const rowGrouping = useMemo(
    () => (s.groupBy ? { groupBy: s.groupBy, aggregations: { latency: "avg" as const, uptime: "min" as const } } : undefined),
    [s.groupBy],
  );

  const rowSelection = useMemo(
    () => (s.selection !== "none" ? { type: s.selection, selectedRowKeys: selectedKeys, onChange: (keys: React.Key[]) => setSelectedKeys(keys) } : undefined),
    [s.selection, selectedKeys],
  );

  const onRowReorder = useCallback((from: number, to: number) => setData((d) => arrayMove(d, from, to)), []);
  // Keep the panel in sync with choices made inside the table (footer dropdown, header menu).
  const onPaginationChange = useCallback((p: number, size: number) => {
    setPage(p);
    setS((prev) => (prev.pageSize === size ? prev : { ...prev, pageSize: size }));
  }, []);
  const onColumnHide = useCallback((key: string, hidden: boolean) => setS((prev) => ({ ...prev, hidden: { ...prev.hidden, [key]: hidden } })), []);
  const onColumnPin = useCallback((key: string, pinned: Pin) => setS((prev) => ({ ...prev, pinned: { ...prev.pinned, [key]: pinned } })), []);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const code = useMemo(() => (showCode ? generateCode(s, overrides) : ""), [showCode, s, overrides]);
  const copyCode = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const tableData = s.empty ? EMPTY : data;

  return (
    <div className={`flex rounded-md overflow-hidden border bg-background ${fullscreen ? "fixed inset-0 z-[9999] rounded-none" : "h-[calc(100vh-180px)] min-h-[560px]"}`}>
      {/* ── Controls ─────────────────────────────────────────── */}
      <div className="w-[300px] shrink-0 border-r overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">Props</h3>
          <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 px-2 text-muted-foreground" onClick={reset}>
            <RotateCcw size={10} /> Reset
          </Button>
        </div>

        <Section title="Data">
          <Select label="rows" value={s.rows} options={[50, 200, 1000, 10000, 50000].map((n) => ({ value: n, label: n.toLocaleString() }))} onChange={changeRows} />
          <Toggle label="isLoading" value={s.loading} onChange={(v) => set("loading", v)} />
          <Toggle label="empty data" value={s.empty} onChange={(v) => set("empty", v)} />
        </Section>

        <Section title="Pagination">
          <Toggle label="pagination" value={s.pagination} onChange={(v) => set("pagination", v)} />
          <Select
            label="pageSize"
            value={s.pageSize}
            options={Array.from(new Set([...PAGE_SIZE_OPTIONS, s.pageSize])).sort((a, b) => a - b).map((n) => ({ value: n, label: String(n) }))}
            onChange={(v) => {
              set("pageSize", v);
              setPage(1);
            }}
          />
          <Toggle label="hidePageSelector" value={s.hidePageSelector} onChange={(v) => set("hidePageSelector", v)} />
          {s.pagination && <p className="text-[10px] text-muted-foreground">The footer dropdown and this control stay in sync.</p>}
        </Section>

        <Section title="Theme">
          <Select
            label="theme"
            value={s.theme}
            options={[
              { value: "site", label: "Follow site" },
              { value: "auto", label: "auto" },
              { value: "light", label: "light" },
              { value: "dark", label: "dark" },
            ]}
            onChange={(v) => set("theme", v)}
          />
          <Color label="accentColor" value={s.accentColor} placeholder={DEFAULT_ACCENT} onChange={(v) => set("accentColor", v || DEFAULT_ACCENT)} />
          {(Object.keys(OVERRIDE_LABELS) as OverrideKey[]).map((k) => (
            <Color key={k} label={OVERRIDE_LABELS[k]} value={s.overrides[k] ?? ""} placeholder="#888888" onChange={(v) => set("overrides", { ...s.overrides, [k]: v })} />
          ))}
          <Range label="radius" value={s.radius} min={0} max={14} suffix="px" onChange={(v) => set("radius", v)} />
        </Section>

        <Section title="Layout">
          <Range label="rowHeight" value={s.rowHeight} min={28} max={64} suffix="px" onChange={(v) => set("rowHeight", v)} />
          <Toggle label="enableDynamicRowHeight" value={s.dynamicRowHeight} onChange={(v) => set("dynamicRowHeight", v)} />
          <Range label="header fontSize" value={s.headerFontSize} min={10} max={16} suffix="px" onChange={(v) => set("headerFontSize", v)} />
          <Range label="cell fontSize" value={s.cellFontSize} min={10} max={16} suffix="px" onChange={(v) => set("cellFontSize", v)} />
        </Section>

        <Section title="Features">
          <Select
            label="rowSelection"
            value={s.selection}
            options={[
              { value: "none", label: "off" },
              { value: "checkbox", label: "checkbox" },
              { value: "radio", label: "radio" },
            ]}
            onChange={(v) => {
              set("selection", v);
              setSelectedKeys([]);
            }}
          />
          <Select
            label="rowGrouping"
            value={s.groupBy}
            options={[
              { value: "", label: "off" },
              { value: "status", label: "status" },
              { value: "region", label: "region" },
              { value: "method", label: "method" },
            ]}
            onChange={(v) => set("groupBy", v)}
          />
          <Toggle label="multiSort" value={s.multiSort} onChange={(v) => set("multiSort", v)} />
          <Toggle label="disabledFilters" value={s.disabledFilters} onChange={(v) => set("disabledFilters", v)} />
          <Toggle label="enableFilterBuilder" value={s.filterBuilder} onChange={(v) => set("filterBuilder", v)} />
          <Toggle label="global search" value={s.globalSearch} onChange={(v) => set("globalSearch", v)} />
          <Toggle label="showColumnSettings" value={s.columnSettings} onChange={(v) => set("columnSettings", v)} />
          <Toggle label="showStatusBar" value={s.statusBar} onChange={(v) => set("statusBar", v)} />
          <Toggle label="rowPinning" value={s.rowPinning} onChange={(v) => set("rowPinning", v)} />
          <Toggle label="expandable" value={s.expandable} onChange={(v) => set("expandable", v)} />
          <Toggle label="rowDragEnabled" value={s.rowDrag} onChange={(v) => set("rowDrag", v)} />
          <Toggle label="enableRowAnimation" value={s.rowAnimation} onChange={(v) => set("rowAnimation", v)} />
        </Section>

        <Section title="Columns" defaultOpen={false}>
          {BASE_COLUMNS.map((c) => {
            const hidden = !!s.hidden[c.key];
            return (
              <Row key={c.key} label={c.key}>
                <select
                  aria-label={`${c.key} pinned`}
                  value={String(s.pinned[c.key] ?? false)}
                  onChange={(e) => set("pinned", { ...s.pinned, [c.key]: e.target.value === "false" ? false : (e.target.value as Pin) })}
                  className="h-6 rounded-md border border-border bg-background px-1 text-[11px] text-foreground cursor-pointer"
                >
                  <option value="false">unpinned</option>
                  <option value="left">left</option>
                  <option value="right">right</option>
                </select>
                <button
                  type="button"
                  aria-label={hidden ? `Show ${c.key}` : `Hide ${c.key}`}
                  onClick={() => set("hidden", { ...s.hidden, [c.key]: !hidden })}
                  className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </Row>
            );
          })}
        </Section>
      </div>

      {/* ── Preview / code ───────────────────────────────────── */}
      <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">{showCode ? "Code" : "Preview"}</span>
            <Badge variant="secondary" className="text-[10px] font-mono">
              {tableData.length.toLocaleString()} rows
            </Badge>
            {s.pagination && (
              <Badge variant="outline" className="text-[10px] font-mono">
                page {page} · {s.pageSize}/page
              </Badge>
            )}
            {selectedKeys.length > 0 && (
              <Badge variant="outline" className="text-[10px]">
                {selectedKeys.length} selected
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button variant={showCode ? "secondary" : "ghost"} size="sm" className="h-6 text-[10px] gap-1 px-2" onClick={() => setShowCode(!showCode)}>
              {showCode ? <Table2 size={10} /> : <Code2 size={10} />}
              {showCode ? "Preview" : "Code"}
            </Button>
            {showCode && (
              <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 px-2 text-muted-foreground" onClick={copyCode}>
                {copied ? <Check size={10} /> : <Copy size={10} />}
                {copied ? "Copied" : "Copy"}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-muted-foreground"
              onClick={() => setFullscreen(!fullscreen)}
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
            >
              {fullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            </Button>
          </div>
        </div>

        {showCode ? (
          <div className="flex-1 overflow-auto p-4 bg-muted/20">
            <pre className="text-xs font-mono leading-relaxed text-foreground whitespace-pre">
              <code>{code}</code>
            </pre>
          </div>
        ) : (
          <div className="flex-1 min-h-0">
            <BoltTable<Monitor>
              key={tableKey}
              columns={columns}
              data={tableData}
              rowKey="id"
              theme={s.theme === "site" ? siteTheme : s.theme}
              accentColor={s.accentColor}
              themeOverrides={overrides}
              styles={styles}
              rowHeight={s.rowHeight}
              enableDynamicRowHeight={s.dynamicRowHeight}
              pagination={s.pagination ? { current: page, pageSize: s.pageSize, hidePageSelector: s.hidePageSelector } : false}
              onPaginationChange={onPaginationChange}
              rowSelection={rowSelection}
              multiSort={s.multiSort}
              disabledFilters={s.disabledFilters}
              enableFilterBuilder={s.filterBuilder}
              hideGlobalSearch={!s.globalSearch}
              showColumnSettings={s.columnSettings}
              showStatusBar={s.statusBar}
              rowPinning={s.rowPinning}
              expandable={expandable}
              rowDragEnabled={s.rowDrag}
              onRowReorder={onRowReorder}
              enableRowAnimation={s.rowAnimation}
              rowGrouping={rowGrouping}
              isLoading={s.loading}
              onColumnHide={onColumnHide}
              onColumnPin={onColumnPin}
            />
          </div>
        )}
      </div>
    </div>
  );
}

const EMPTY: Monitor[] = [];
