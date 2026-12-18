import config from "../bolt-table.config";

import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { Github, Linkedin, Mail } from "lucide-react";
import Playground from "./Playground";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { generateMonitors, type Monitor } from "./data";
import { BoltTable, type ColumnType, type SortDirection } from "bolt-table";

const allData = generateMonitors(200);

const statusColor: Record<Monitor["status"], string> = {
  active:
    "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950",
  degraded:
    "text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-950",
  down: "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950",
  paused: "text-muted-foreground bg-muted",
};

const statusDot: Record<Monitor["status"], string> = {
  active: "bg-emerald-500",
  degraded: "bg-yellow-500",
  down: "bg-red-500",
  paused: "bg-muted-foreground",
};

function formatLatency(ms: number) {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

function StatusCell({ status }: { status: Monitor["status"] }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${statusColor[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${statusDot[status]}`} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function LatencyBar({ value }: { value: number }) {
  const pct = Math.min(value / 500, 1) * 100;
  const color =
    value < 100
      ? "bg-emerald-500"
      : value < 300
        ? "bg-yellow-500"
        : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground">
        {formatLatency(value)}
      </span>
    </div>
  );
}

function UptimeBadge({ value }: { value: number }) {
  const color =
    value >= 99.9
      ? "text-emerald-600"
      : value >= 99
        ? "text-yellow-600"
        : "text-red-600";
  return (
    <span className={`text-xs font-mono font-medium tabular-nums ${color}`}>
      {value.toFixed(2)}%
    </span>
  );
}

function buildColumns(opts?: { pinActions?: boolean }): ColumnType<Monitor>[] {
  return [
    {
      key: "name",
      dataIndex: "name",
      title: "Monitor",
      width: 180,
      sortable: true,
      copy: true,
      sorter: (a: Monitor, b: Monitor) => a.name.localeCompare(b.name),
      render: (_: unknown, record: Monitor) => (
        <div className="flex flex-col">
          <span className="text-sm font-medium text-foreground truncate">
            {record.name}
          </span>
          <span className="text-xs text-muted-foreground truncate">
            {record.url}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      dataIndex: "status",
      title: "Status",
      width: 120,
      sortable: true,
      filterable: true,
      filterFn: (val: string, record: Monitor) =>
        record.status === val.toLowerCase(),
      render: (value: unknown) => (
        <StatusCell status={value as Monitor["status"]} />
      ),
    },
    {
      key: "region",
      dataIndex: "region",
      title: "Region",
      width: 140,
      sortable: true,
      render: (value: unknown) => (
        <span className="text-xs font-mono text-muted-foreground">
          {String(value)}
        </span>
      ),
    },
    {
      key: "latency",
      dataIndex: "latency",
      title: "Latency",
      width: 160,
      sortable: true,
      sorter: (a: Monitor, b: Monitor) => a.latency - b.latency,
      render: (value: unknown) => <LatencyBar value={value as number} />,
    },
    {
      key: "uptime",
      dataIndex: "uptime",
      title: "Uptime",
      width: 100,
      sortable: true,
      sorter: (a: Monitor, b: Monitor) => a.uptime - b.uptime,
      render: (value: unknown) => <UptimeBadge value={value as number} />,
    },
    {
      key: "method",
      dataIndex: "method",
      title: "Method",
      width: 90,
      render: (value: unknown) => (
        <Badge
          variant="secondary"
          className="font-mono text-[10px] px-1.5 py-0"
        >
          {String(value)}
        </Badge>
      ),
    },
    {
      key: "interval",
      dataIndex: "interval",
      title: "Interval",
      width: 90,
      sortable: true,
      render: (value: unknown) => (
        <span className="text-xs text-muted-foreground">
          {value as number}s
        </span>
      ),
    },
    {
      key: "lastChecked",
      dataIndex: "lastChecked",
      title: "Last Checked",
      width: 120,
      sortable: true,
      sorter: (a: Monitor, b: Monitor) =>
        new Date(a.lastChecked).getTime() - new Date(b.lastChecked).getTime(),
      render: (value: unknown) => (
        <span className="text-xs text-muted-foreground">
          {timeAgo(value as string)}
        </span>
      ),
    },
    {
      key: "tags",
      dataIndex: "tags",
      title: "Tags",
      width: 200,
      sortable: false,
      filterable: false,
      render: (value: unknown) => {
        const tags = value as string[];
        if (!tags?.length)
          return <span className="text-xs text-muted-foreground">—</span>;
        return (
          <div className="flex gap-1 flex-wrap">
            {tags.map((t) => (
              <Badge
                key={t}
                variant="outline"
                className="text-[10px] px-1.5 py-0"
              >
                {t}
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      key: "actions",
      dataIndex: "id",
      title: "Actions",
      width: 100,
      sortable: false,
      filterable: false,
      ...(opts?.pinActions ? { pinned: "right" as const } : {}),
      render: () => (
        <Button variant="ghost" size="sm" className="h-6 text-xs px-2">
          Details
        </Button>
      ),
    },
  ];
}

function ExpandedRowContent({ record }: { record: Monitor }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-foreground">{record.name}</span>
        <StatusCell status={record.status} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <div className="text-xs text-muted-foreground">Endpoint</div>
          <div className="font-mono text-xs truncate">{record.url}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Region</div>
          <div className="font-mono text-xs">{record.region}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">P95 Latency</div>
          <div className="font-mono text-xs">
            {formatLatency(record.latency)}
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">30-day Uptime</div>
          <div className="font-mono text-xs">{record.uptime.toFixed(2)}%</div>
        </div>
      </div>
      {record.tags.length > 0 && (
        <div className="flex gap-1">
          {record.tags.map((t) => (
            <Badge key={t} variant="outline" className="text-[10px]">
              {t}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function SectionHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-1">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="rounded-lg border bg-muted/50 p-4 text-xs overflow-x-auto font-mono leading-relaxed">
      <code>{children}</code>
    </pre>
  );
}

function ExampleSection({
  id,
  title,
  description,
  code,
  toolbar,
  children,
}: {
  id?: string;
  title: string;
  description: string;
  code: string;
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  const [showCode, setShowCode] = useState(false);
  // Only keep the demo mounted while it is near the viewport; ~40 tables
  // mounted together make the page slow to load, scroll and re-render.
  // Off-screen, a placeholder holds the demo's last height so nothing jumps.
  const [inView, setInView] = useState(false);
  const [height, setHeight] = useState(595); // height of most demos
  const demoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = demoRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setHeight(entry.boundingClientRect.height);
        setInView(entry.isIntersecting);
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div id={id} className="space-y-4 scroll-mt-24">
      <div className="flex items-start justify-between gap-4">
        <SectionHeader title={title} description={description} />
        <Button
          variant={showCode ? "secondary" : "outline"}
          size="sm"
          className="shrink-0 text-xs gap-1.5 mt-1"
          onClick={() => setShowCode(!showCode)}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
          {showCode ? "Hide Code" : "View Code"}
        </Button>
      </div>
      {toolbar}
      {showCode && <CodeBlock>{code}</CodeBlock>}
      <div
        ref={demoRef}
        className={inView ? "space-y-4" : "rounded-lg border bg-muted/30"}
        style={inView ? undefined : { height }}
      >
        {inView && children}
      </div>
    </div>
  );
}

// ─── Shared code preamble for "View Code" snippets ──────────────────────────

const CODE_IMPORTS = `import { BoltTable, ColumnType } from "bolt-table";`;
const CODE_TYPES = `interface Monitor {
  id: string;
  name: string;
  url: string;
  status: "active" | "degraded" | "down" | "paused";
  region: string;
  latency: number;
  uptime: number;
  lastChecked: string;
  method: string;
  interval: number;
  tags: string[];
}`;

const CODE_COLUMNS = `const columns: ColumnType<Monitor>[] = [
  { key: "name",        dataIndex: "name",        title: "Monitor",      width: 180, sortable: true },
  { key: "status",      dataIndex: "status",      title: "Status",       width: 120, sortable: true, filterable: true },
  { key: "region",      dataIndex: "region",      title: "Region",       width: 140, sortable: true },
  { key: "latency",     dataIndex: "latency",     title: "Latency",      width: 160, sortable: true },
  { key: "uptime",      dataIndex: "uptime",      title: "Uptime",       width: 100, sortable: true },
  { key: "method",      dataIndex: "method",      title: "Method",       width: 90 },
  { key: "interval",    dataIndex: "interval",    title: "Interval",     width: 90,  sortable: true },
  { key: "lastChecked", dataIndex: "lastChecked", title: "Last Checked", width: 120, sortable: true },
  { key: "tags",        dataIndex: "tags",        title: "Tags",         width: 200 },
  { key: "actions",     dataIndex: "id",          title: "Actions",      width: 100 },
];`;

const CODE_DATA = `const data: Monitor[] = [ /* your data array */ ];`;

function fullCode(body: string) {
  return `${CODE_IMPORTS}\n\n${CODE_TYPES}\n\n${CODE_COLUMNS}\n\n${CODE_DATA}\n\nexport default function Example() {\n${body}\n}`;
}

// ─── Examples ────────────────────────────────────────────────────────────────

function BasicExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 50), []);
  const [rowPinning, setRowPinning] = useState<{
    top: React.Key[];
    bottom: React.Key[];
  }>({ top: [], bottom: [] });
  return (
    <ExampleSection
      id="example-basic"
      title="Basic Table"
      description="A simple table with sorting, filtering, column reordering (drag headers), column resizing (drag edges), and right-click context menu. Try it out."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      aiMode
      aiConfig={config.ai}
    />
  );`)}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          autoHeight
          data={data}
          aiMode
          aiConfig={config.ai}
          hideGlobalSearch
          showColumnSettings={false}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          rowHeight={48}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
          rowPinning={rowPinning}
          onRowPin={(key, pinned) => {
            setRowPinning((prev) => {
              const top = (prev.top ?? []).filter(
                (k) => String(k) !== String(key),
              );
              const bottom = (prev.bottom ?? []).filter(
                (k) => String(k) !== String(key),
              );
              if (pinned === "top") top.push(key);
              if (pinned === "bottom") bottom.push(key);
              return { top, bottom };
            });
          }}
        />
      </div>
    </ExampleSection>
  );
}

function PaginationExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 100), []);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  return (
    <ExampleSection
      id="example-pagination"
      title="Pagination"
      description="Client-side pagination with configurable page size. BoltTable slices the data automatically."
      code={fullCode(`  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}       // pass ALL data — BoltTable slices it
      rowKey="id"
      rowHeight={48}
      pagination={{ current: page, pageSize, total: data.length }}
      onPaginationChange={(p, s) => {
        setPage(p);
        setPageSize(s);
      }}
    />
  );`)}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ current: page, pageSize, total: data.length }}
          onPaginationChange={(p, s) => {
            setPage(p);
            setPageSize(s);
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function SelectionExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 30), []);
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);

  return (
    <ExampleSection
      id="example-selection"
      title="Row Selection"
      description="Checkbox selection with select-all, indeterminate state, and controlled selection. Supports radio mode too."
      code={fullCode(`  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      rowSelection={{
        type: "checkbox",  // or "radio"
        selectedRowKeys: selectedKeys,
        onChange: (keys) => setSelectedKeys(keys),
        getCheckboxProps: (record) => ({
          disabled: record.status === "locked",
        }),
      }}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>
            {selectedKeys.length} of {data.length} selected
          </span>
          {selectedKeys.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => setSelectedKeys([])}
            >
              Clear
            </Button>
          )}
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          rowSelection={{
            type: "checkbox",
            selectedRowKeys: selectedKeys,
            onChange: (keys) => setSelectedKeys(keys),
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function ExpandableExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);

  return (
    <ExampleSection
      id="example-expandable"
      title="Expandable Rows"
      description="Click the chevron to expand a row and see detailed information. Content height is auto-measured by ResizeObserver."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      expandable={{
        rowExpandable: (record) => record.status !== "paused",
        expandedRowRender: (record) => (
          <div style={{ padding: 16 }}>
            <h4>{record.name} — Details</h4>
            <p>Region: {record.region}</p>
            <p>Latency: {record.latency}ms</p>
            <p>Uptime: {record.uptime}%</p>
          </div>
        ),
      }}
      expandedRowHeight={150}
      maxExpandedRowHeight={400}
    />
  );`)}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          expandable={{
            rowExpandable: () => true,
            expandedRowRender: (record: Monitor) => (
              <ExpandedRowContent record={record} />
            ),
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
            expandedRow: "bg-muted/30",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function PinningExample() {
  const columns = useMemo(() => buildColumns({ pinActions: true }), []);
  const data = useMemo(() => allData.slice(0, 30), []);

  return (
    <ExampleSection
      id="example-column-pinning"
      title="Column Pinning"
      description='The "Actions" column is pinned to the right. Right-click any header to pin/unpin columns. Scroll horizontally to see the sticky effect.'
      code={`${CODE_IMPORTS}\n\n${CODE_TYPES}\n\nconst columns: ColumnType<Monitor>[] = [
  { key: "name",    dataIndex: "name",    title: "Name",    width: 180, pinned: "left" },
  { key: "status",  dataIndex: "status",  title: "Status",  width: 120 },
  { key: "region",  dataIndex: "region",  title: "Region",  width: 140 },
  // ... more columns ...
  { key: "actions", dataIndex: "id",      title: "Actions", width: 100, pinned: "right" },
];

${CODE_DATA}

export default function Example() {
  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      styles={{ pinnedBg: "var(--color-background)" }}
      onColumnPin={(key, pinned) => console.log(key, pinned)}
    />
  );
}`}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function RowPinningExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 30), []);
  const [rowPinning, setRowPinning] = useState<{
    top: React.Key[];
    bottom: React.Key[];
  }>({ top: [], bottom: [] });
  const [keepAcrossPages, setKeepAcrossPages] = useState(false);

  const handleRowPin = useCallback(
    (key: React.Key, pinned: "top" | "bottom" | false) => {
      setRowPinning((prev) => {
        const top = (prev.top ?? []).filter((k) => String(k) !== String(key));
        const bottom = (prev.bottom ?? []).filter(
          (k) => String(k) !== String(key),
        );
        if (pinned === "top") top.push(key);
        if (pinned === "bottom") bottom.push(key);
        return { top, bottom };
      });
    },
    [],
  );

  return (
    <ExampleSection
      id="example-row-pinning"
      title="Row Pinning"
      description="Pin rows to the top or bottom so they stay visible while scrolling. Right-click any cell to pin/unpin rows. Pinned rows transcend pagination. Toggle keepPinnedRowsAcrossPages to keep pinned rows visible after navigating to a different page."
      code={fullCode(`  const [rowPinning, setRowPinning] = useState({ top: [], bottom: [] });

  const handleRowPin = (key, pinned) => {
    setRowPinning(prev => {
      const top = (prev.top ?? []).filter(k => String(k) !== String(key));
      const bottom = (prev.bottom ?? []).filter(k => String(k) !== String(key));
      if (pinned === 'top') top.push(key);
      if (pinned === 'bottom') bottom.push(key);
      return { top, bottom };
    });
  };

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      rowPinning={rowPinning}
      onRowPin={handleRowPin}
      keepPinnedRowsAcrossPages={true}
      styles={{
        pinnedRowBg: "rgba(255, 255, 255, 0.95)",
      }}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2 flex-wrap">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={keepAcrossPages}
              onChange={(e) => setKeepAcrossPages(e.target.checked)}
              className="accent-primary"
              style={{ colorScheme: "light dark" }}
            />
            <span className="text-xs text-muted-foreground">
              keepPinnedRowsAcrossPages
            </span>
          </label>
          {(rowPinning.top.length > 0 || rowPinning.bottom.length > 0) && (
            <>
              <Separator orientation="vertical" className="h-4" />
              {rowPinning.top.length > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  {rowPinning.top.length} pinned top
                </Badge>
              )}
              {rowPinning.bottom.length > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  {rowPinning.bottom.length} pinned bottom
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => setRowPinning({ top: [], bottom: [] })}
              >
                Unpin all
              </Button>
            </>
          )}
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          rowPinning={rowPinning}
          onRowPin={handleRowPin}
          keepPinnedRowsAcrossPages={keepAcrossPages}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
            pinnedRowBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function CellCopyExample() {
  const columns = useMemo(
    () =>
      buildColumns().map((col) => {
        if (col.key === "name") return { ...col, copy: true };
        if (col.key === "region")
          return {
            ...col,
            copy: (_: unknown, record: Monitor) =>
              `${record.name} — ${record.region}`,
          };
        return col;
      }),
    [],
  );
  const data = useMemo(() => allData.slice(0, 20), []);
  const [rowPinning, setRowPinning] = useState<{
    top: React.Key[];
    bottom: React.Key[];
  }>({ top: [], bottom: [] });

  const handleRowPin = useCallback(
    (key: React.Key, pinned: "top" | "bottom" | false) => {
      setRowPinning((prev) => {
        const top = (prev.top ?? []).filter((k) => String(k) !== String(key));
        const bottom = (prev.bottom ?? []).filter(
          (k) => String(k) !== String(key),
        );
        if (pinned === "top") top.push(key);
        if (pinned === "bottom") bottom.push(key);
        return { top, bottom };
      });
    },
    [],
  );

  return (
    <ExampleSection
      id="example-cell-copy"
      title="Cell Context Menu & Copy"
      description='Right-click (or long-press on mobile) any cell to see a context menu with copy and row pinning. The "Monitor" column copies raw value; "Region" copies a formatted string.'
      code={fullCode(`  const columns = [
    { key: "name", dataIndex: "name", title: "Name", copy: true },
    {
      key: "region", dataIndex: "region", title: "Region",
      copy: (value, record) => \`\${record.name} — \${record.region}\`,
    },
    // ... other columns
  ];

  const [rowPinning, setRowPinning] = useState({ top: [], bottom: [] });

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowPinning={rowPinning}
      onRowPin={(key, pinned) => {
        setRowPinning(prev => {
          const top = prev.top.filter(k => String(k) !== String(key));
          const bottom = prev.bottom.filter(k => String(k) !== String(key));
          if (pinned === 'top') top.push(key);
          if (pinned === 'bottom') bottom.push(key);
          return { top, bottom };
        });
      }}
    />
  );`)}
    >
      <div className="rounded-lg border bg-muted/30 p-3 mb-2">
        <p className="text-xs text-muted-foreground">
          <strong>Try it:</strong> Right-click any cell (or long-press on
          mobile) to see "Copy" and "Pin to Top/Bottom" options.
        </p>
      </div>
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          rowPinning={rowPinning}
          onRowPin={handleRowPin}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function LoadingExample() {
  const columns = useMemo(() => buildColumns(), []);
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<Monitor[]>(allData.slice(0, 20));

  const simulateLoad = useCallback(() => {
    setIsLoading(true);
    setData([]);
    setTimeout(() => {
      setData(allData.slice(0, 20));
      setIsLoading(false);
    }, 2500);
  }, []);

  return (
    <ExampleSection
      id="example-loading"
      title="Loading / Shimmer"
      description="Animated skeleton rows while data is loading. Click reload to see it again."
      code={fullCode(`  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<Monitor[]>([]);

  useEffect(() => {
    setIsLoading(true);
    fetchData().then((rows) => {
      setData(rows);
      setIsLoading(false);
    });
  }, []);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      isLoading={isLoading}
      pagination={{ pageSize: 10 }}
    />
  );`)}
      toolbar={
        <Button
          variant="outline"
          size="sm"
          onClick={simulateLoad}
          disabled={isLoading}
        >
          {isLoading ? "Loading..." : "Reload Data"}
        </Button>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          isLoading={isLoading}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function InfiniteScrollExample() {
  const columns = useMemo(() => buildColumns(), []);
  const [data, setData] = useState<Monitor[]>(() => allData.slice(0, 20));
  const [loading, setLoading] = useState(false);
  const total = 200;

  const loadMore = useCallback(() => {
    if (loading || data.length >= total) return;
    setLoading(true);
    setTimeout(() => {
      setData((prev) => allData.slice(0, prev.length + 20));
      setLoading(false);
    }, 1500);
  }, [loading, data.length]);

  return (
    <ExampleSection
      id="example-infinite-scroll"
      title="Infinite Scroll"
      description="Scroll to the bottom to load more rows. Shimmer rows appear at the bottom while loading."
      code={fullCode(`  const [data, setData] = useState<Monitor[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadMore = async () => {
    setIsLoading(true);
    const newRows = await fetchNextPage();
    setData((prev) => [...prev, ...newRows]);
    setIsLoading(false);
  };

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      isLoading={isLoading}
      onEndReached={loadMore}
      onEndReachedThreshold={5}
      pagination={false}
      autoHeight={false}
    />
  );`)}
      toolbar={
        <p className="text-xs text-muted-foreground">
          Loaded {data.length} of {total} rows
        </p>
      }
    >
      <div className="rounded-lg border overflow-hidden h-[480px]">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          isLoading={loading}
          onEndReached={loadMore}
          onEndReachedThreshold={5}
          pagination={false}
          autoHeight={false}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function VirtualizationExample() {
  const columns = useMemo(() => buildColumns(), []);
  const largeData = useMemo(() => generateMonitors(10000), []);

  return (
    <ExampleSection
      id="example-virtualized"
      title="10,000 Rows — Virtualized"
      description="All 10,000 rows rendered with virtualization. Only the visible rows are in the DOM. Scroll is buttery smooth."
      code={fullCode(`  const largeData = generateData(10_000);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={largeData}
      rowKey="id"
      rowHeight={48}
      pagination={false}
      autoHeight={false}
    />
  );`)}
    >
      <div className="rounded-lg border overflow-hidden h-[480px]">
        <BoltTable<Monitor>
          columns={columns}
          data={largeData}
          rowKey="id"
          rowHeight={48}
          pagination={false}
          autoHeight={false}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function StylingExample() {
  const [accentColor, setAccentColor] = useState("#8b5cf6");
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);

  return (
    <ExampleSection
      id="example-styling"
      title="Custom Accent Color"
      description="Use the accentColor prop to theme interactive elements — sort indicators, filter icons, resize line, selected rows, and pagination."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      accentColor="#8b5cf6"
      pagination={{ pageSize: 10 }}
      classNames={{
        header: "text-xs uppercase tracking-wider",
        cell: "text-sm",
        pinnedHeader: "border-r border-indigo-200",
      }}
      styles={{
        rowHover: { backgroundColor: "#f0f9ff" },
        rowSelected: { backgroundColor: "#e0e7ff" },
        pinnedBg: "rgba(238, 242, 255, 0.95)",
      }}
    />
  );`)}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 bg-muted/30 p-4 rounded-lg border border-border/50">
          <label htmlFor="accent-color-picker" className="text-sm font-medium">
            Pick an Accent Color:
          </label>
          <div className="flex items-center gap-2">
            <input
              id="accent-color-picker"
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer border-0 p-0 bg-transparent"
            />
            <code className="px-2 py-1 rounded bg-muted font-mono text-xs">
              {accentColor}
            </code>
          </div>
        </div>

        <div className="rounded-lg border overflow-hidden">
          <BoltTable<Monitor>
            columns={columns}
            data={data}
            rowKey="id"
            rowHeight={48}
            accentColor={accentColor}
            pagination={{ pageSize: 10 }}
            classNames={{
              header: "text-xs font-medium text-muted-foreground",
              cell: "text-sm",
            }}
            styles={{
              rowHover: { backgroundColor: "var(--color-muted)" },
              pinnedBg: "var(--color-background)",
            }}
          />
        </div>
      </div>
    </ExampleSection>
  );
}

function EmptyStateExample() {
  const columns = useMemo(() => buildColumns(), []);

  return (
    <ExampleSection
      id="example-empty-state"
      title="Empty State"
      description="Custom empty renderer when there is no data to display."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={[]}
      rowKey="id"
      rowHeight={48}
      emptyRenderer={
        <div className="flex flex-col items-center gap-3 py-12">
          <SearchXIcon className="h-8 w-8 opacity-40" />
          <p className="text-sm font-medium">No monitors found</p>
          <p className="text-xs">Try adjusting your filters.</p>
        </div>
      }
    />
  );`)}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={[]}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          emptyRenderer={
            <div className="flex flex-col items-center gap-3 py-12 text-muted-foreground">
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="opacity-40"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
                <path d="M8 11h6" />
              </svg>
              <div className="text-center">
                <p className="text-sm font-medium">No monitors found</p>
                <p className="text-xs mt-1">
                  Try adjusting your filters or add a new monitor.
                </p>
              </div>
            </div>
          }
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function ServerSideExample() {
  const columns = useMemo(() => buildColumns(), []);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortKey, setSortKey] = useState("");
  const [sortDir, setSortDir] = useState<SortDirection>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [data, setData] = useState<Monitor[]>([]);
  const [total, setTotal] = useState(0);
  const query = useMemo(
    () => ({ page, pageSize, sortKey, sortDir, filters }),
    [page, pageSize, sortKey, sortDir, filters],
  );
  const [loadedQuery, setLoadedQuery] = useState<typeof query>();
  const loading = loadedQuery !== query;

  useEffect(() => {
    // Simulated server request; dropped if the query changes before it returns.
    const timer = setTimeout(() => {
      let result = [...allData];

      Object.entries(query.filters).forEach(([key, val]) => {
        if (val) {
          result = result.filter((row) => {
            const cell = String(
              row[key as keyof Monitor] ?? "",
            ).toLowerCase();
            return cell.includes(val.toLowerCase());
          });
        }
      });

      const { sortKey: sk, sortDir: sd } = query;
      if (sk && sd) {
        result.sort((a, b) => {
          const av = a[sk as keyof Monitor];
          const bv = b[sk as keyof Monitor];
          if (typeof av === "number" && typeof bv === "number")
            return sd === "asc" ? av - bv : bv - av;
          return sd === "asc"
            ? String(av).localeCompare(String(bv))
            : String(bv).localeCompare(String(av));
        });
      }

      setTotal(result.length);
      const start = (query.page - 1) * query.pageSize;
      setData(result.slice(start, start + query.pageSize));
      setLoadedQuery(query);
    }, 600);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <ExampleSection
      id="example-server-side"
      title="Server-Side Operations"
      description="Sort, filter, and paginate callbacks delegate to your server. This simulates a 600ms API delay."
      code={fullCode(`  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Monitor[]>([]);
  const [total, setTotal] = useState(0);

  const fetchPage = async (p: number, s: number) => {
    setLoading(true);
    const res = await api.getMonitors({ page: p, pageSize: s });
    setData(res.rows);
    setTotal(res.total);
    setLoading(false);
  };

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}           // only current page from server
      rowKey="id"
      rowHeight={48}
      isLoading={loading}
      pagination={{ current: page, pageSize, total }}
      onPaginationChange={(p, s) => { setPage(p); setPageSize(s); }}
      onSortChange={(key, dir) => {
        fetchPage(1, pageSize);  // re-fetch sorted
      }}
      onFilterChange={(filters) => {
        fetchPage(1, pageSize);  // re-fetch filtered
      }}
    />
  );`)}
      toolbar={
        Object.keys(filters).length > 0 ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            Active filters:
            {Object.entries(filters).map(([k, v]) => (
              <Badge key={k} variant="secondary" className="text-[10px]">
                {k}: {v}
              </Badge>
            ))}
          </div>
        ) : undefined
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          isLoading={loading}
          pagination={{ current: page, pageSize, total }}
          onPaginationChange={(p, s) => {
            setPage(p);
            setPageSize(s);
          }}
          onSortChange={(key, dir) => {
            setSortKey(key);
            setSortDir(dir);
            setPage(1);
          }}
          onFilterChange={(f) => {
            setFilters(f);
            setPage(1);
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function CombinedExample() {
  const columns = useMemo((): ColumnType<Monitor>[] => {
    const base = buildColumns({ pinActions: true }).map((col) => {
      if (col.key === "name") return { ...col, copy: true, editable: true };
      if (col.key === "region")
        return {
          ...col,
          editable: true,
          copy: (_: unknown, record: Monitor) =>
            `${record.name} — ${record.region}`,
        };
      if (col.key === "latency" || col.key === "uptime")
        return { ...col, editable: true };
      return col;
    });

    const healthKeys = new Set(["status", "latency", "uptime"]);
    const configKeys = new Set(["region", "method", "interval"]);

    const healthChildren = base.filter((c) => healthKeys.has(c.key));
    const configChildren = base.filter((c) => configKeys.has(c.key));
    const rest = base.filter(
      (c) => !healthKeys.has(c.key) && !configKeys.has(c.key),
    );

    const nameIdx = rest.findIndex((c) => c.key === "name");
    const before = rest.slice(0, nameIdx + 1);
    const after = rest.slice(nameIdx + 1);

    return [
      ...before,
      {
        key: "healthGroup",
        title: "Health",
        children: healthChildren,
      } as ColumnType<Monitor>,
      {
        key: "configGroup",
        title: "Configuration",
        children: configChildren,
      } as ColumnType<Monitor>,
      ...after,
    ];
  }, []);
  const [data, setData] = useState(() => allData.slice(0, 50));
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
  const [rowPinning, setRowPinning] = useState<{
    top: React.Key[];
    bottom: React.Key[];
  }>({ top: [], bottom: [] });

  const handleRowPin = useCallback(
    (key: React.Key, pinned: "top" | "bottom" | false) => {
      setRowPinning((prev) => {
        const top = (prev.top ?? []).filter((k) => String(k) !== String(key));
        const bottom = (prev.bottom ?? []).filter(
          (k) => String(k) !== String(key),
        );
        if (pinned === "top") top.push(key);
        if (pinned === "bottom") bottom.push(key);
        return { top, bottom };
      });
    },
    [],
  );

  const rowClassName = useCallback((record: Monitor) => {
    if (record.status === "down") return "bg-red-50 dark:bg-red-950/20";
    if (record.status === "degraded")
      return "bg-yellow-50 dark:bg-yellow-950/20";
    return "";
  }, []);

  return (
    <ExampleSection
      id="example-full-featured"
      title="Full Featured Table"
      description="Everything at once — row selection, expandable rows, nested column groups, pinned columns, row pinning, cell copy, conditional row styling, inline editing (right-click → Edit), sorting, filtering, column resizing, drag reorder, pagination, and context menus."
      code={fullCode(`  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
  const [rowPinning, setRowPinning] = useState({ top: [], bottom: [] });
  const [data, setData] = useState(initialData);

  const cols = columns.map((c) => {
    if (c.key === "actions") return { ...c, pinned: "right" };
    if (c.key === "name") return { ...c, copy: true, editable: true };
    return c;
  });

  return (
    <BoltTable<Monitor>
      columns={cols}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 15 }}
      rowSelection={{
        type: "checkbox",
        selectedRowKeys: selectedKeys,
        onChange: (keys) => setSelectedKeys(keys),
      }}
      expandable={{
        rowExpandable: () => true,
        expandedRowRender: (record) => <ExpandedContent record={record} />,
      }}
      rowPinning={rowPinning}
      onRowPin={(key, pinned) => { /* update rowPinning state */ }}
      rowClassName={(record) => {
        if (record.status === "down") return "bg-red-50";
        if (record.status === "degraded") return "bg-yellow-50";
        return "";
      }}
      onEdit={(value, record, dataIndex, rowIndex) => {
        setData(prev => prev.map((r, i) =>
          i === rowIndex ? { ...r, [dataIndex]: value } : r
        ));
      }}
      styles={{ pinnedBg: "var(--color-background)" }}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2 flex-wrap">
          {selectedKeys.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm">
              <span className="font-medium">
                {selectedKeys.length} selected
              </span>
              <Separator orientation="vertical" className="h-4" />
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => setSelectedKeys([])}
              >
                Deselect all
              </Button>
            </div>
          )}
          {(rowPinning.top.length > 0 || rowPinning.bottom.length > 0) && (
            <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm">
              {rowPinning.top.length > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  {rowPinning.top.length} pinned top
                </Badge>
              )}
              {rowPinning.bottom.length > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  {rowPinning.bottom.length} pinned bottom
                </Badge>
              )}
              <Separator orientation="vertical" className="h-4" />
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => setRowPinning({ top: [], bottom: [] })}
              >
                Unpin all
              </Button>
            </div>
          )}
        </div>
      }
    >
      <div className="rounded-lg border bg-muted/30 p-3 mb-2">
        <p className="text-xs text-muted-foreground">
          <strong>Try it:</strong> Right-click cells for copy & row pinning.
          Right-click headers for sort, filter, pin, hide. Right-click a
          "Monitor" cell and select "Edit" to edit inline. Drag headers to
          reorder. Drag header edges to resize.
        </p>
      </div>
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 15 }}
          rowSelection={{
            type: "checkbox",
            selectedRowKeys: selectedKeys,
            onChange: (keys) => setSelectedKeys(keys),
          }}
          expandable={{
            rowExpandable: () => true,
            expandedRowRender: (record: Monitor) => (
              <ExpandedRowContent record={record} />
            ),
          }}
          rowPinning={rowPinning}
          onRowPin={handleRowPin}
          keepPinnedRowsAcrossPages
          rowClassName={rowClassName}
          onEdit={(value, _record, dataIndex, rowIndex) => {
            setData((prev) =>
              prev.map((r, i) =>
                i === rowIndex ? { ...r, [dataIndex]: value as string } : r,
              ),
            );
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
            expandedRow: "bg-muted/30",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
            pinnedRowBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function RadioSelectionExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);

  return (
    <ExampleSection
      id="example-radio-selection"
      title="Radio Selection (Single Select)"
      description='Radio buttons allow selecting exactly one row at a time. Set type to "radio" in rowSelection config.'
      code={fullCode(`  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      rowSelection={{
        type: "radio",
        selectedRowKeys: selectedKeys,
        onChange: (keys) => setSelectedKeys(keys),
      }}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>
            {selectedKeys.length > 0
              ? `Selected: ${selectedKeys[0]}`
              : "No row selected"}
          </span>
          {selectedKeys.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => setSelectedKeys([])}
            >
              Clear
            </Button>
          )}
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          rowSelection={{
            type: "radio",
            selectedRowKeys: selectedKeys,
            onChange: (keys) => setSelectedKeys(keys),
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function NestedColumnsExample() {
  const nestedColumns = useMemo(
    (): ColumnType<Monitor>[] => [
      {
        key: "name",
        dataIndex: "name",
        title: "Monitor",
        width: 180,
        sortable: true,
        render: (_: unknown, record: Monitor) => (
          <div className="flex flex-col">
            <span className="text-sm font-medium text-foreground truncate">
              {record.name}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {record.url}
            </span>
          </div>
        ),
      },
      {
        key: "healthGroup",
        title: "Health",
        children: [
          {
            key: "status",
            dataIndex: "status",
            title: "Status",
            width: 120,
            sortable: true,
            render: (value: unknown) => (
              <StatusCell status={value as Monitor["status"]} />
            ),
          },
          {
            key: "uptime",
            dataIndex: "uptime",
            title: "Uptime",
            width: 100,
            sortable: true,
            render: (value: unknown) => <UptimeBadge value={value as number} />,
          },
          {
            key: "latency",
            dataIndex: "latency",
            title: "Latency",
            width: 160,
            sortable: true,
            render: (value: unknown) => <LatencyBar value={value as number} />,
          },
        ],
      },
      {
        key: "configGroup",
        title: "Configuration",
        children: [
          {
            key: "region",
            dataIndex: "region",
            title: "Region",
            width: 140,
            render: (value: unknown) => (
              <span className="text-xs font-mono text-muted-foreground">
                {String(value)}
              </span>
            ),
          },
          {
            key: "method",
            dataIndex: "method",
            title: "Method",
            width: 90,
            render: (value: unknown) => (
              <Badge
                variant="secondary"
                className="font-mono text-[10px] px-1.5 py-0"
              >
                {String(value)}
              </Badge>
            ),
          },
          {
            key: "interval",
            dataIndex: "interval",
            title: "Interval",
            width: 90,
            render: (value: unknown) => (
              <span className="text-xs text-muted-foreground">
                {value as number}s
              </span>
            ),
          },
        ],
      },
      {
        key: "lastChecked",
        dataIndex: "lastChecked",
        title: "Last Checked",
        width: 120,
        sortable: true,
        render: (value: unknown) => (
          <span className="text-xs text-muted-foreground">
            {timeAgo(value as string)}
          </span>
        ),
      },
    ],
    [],
  );
  const data = useMemo(() => allData.slice(0, 20), []);

  return (
    <ExampleSection
      id="example-nested-columns"
      title="Nested / Grouped Columns"
      description='Group related columns under a shared header. "Health" and "Configuration" span multiple sub-columns. The header renders two rows.'
      code={`${CODE_IMPORTS}\n\nconst columns: ColumnType<Monitor>[] = [
  { key: "name", dataIndex: "name", title: "Monitor", width: 180 },
  {
    key: "healthGroup",
    title: "Health",
    children: [
      { key: "status",  dataIndex: "status",  title: "Status",  width: 120 },
      { key: "uptime",  dataIndex: "uptime",  title: "Uptime",  width: 100 },
      { key: "latency", dataIndex: "latency", title: "Latency", width: 160 },
    ],
  },
  {
    key: "configGroup",
    title: "Configuration",
    children: [
      { key: "region",   dataIndex: "region",   title: "Region",   width: 140 },
      { key: "method",   dataIndex: "method",   title: "Method",   width: 90  },
      { key: "interval", dataIndex: "interval", title: "Interval", width: 90  },
    ],
  },
  { key: "lastChecked", dataIndex: "lastChecked", title: "Last Checked", width: 120 },
];

${CODE_DATA}

export default function Example() {
  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
    />
  );
}`}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={nestedColumns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function CustomContextMenuExample() {
  const columns = useMemo(
    (): ColumnType<Monitor>[] =>
      buildColumns().map((col) => {
        if (col.key === "name") {
          return {
            ...col,
            copy: true,
            columnHeaderContextMenuItems: [
              {
                key: "export-col",
                label: "Export Column",
                icon: (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                ),
                onClick: (columnKey: string) =>
                  alert(`Export column: ${columnKey}`),
              },
            ],
            columnCellContextMenuItems: [
              {
                key: "view-details",
                label: "View Details",
                icon: (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                ),
                onClick: (_columnKey: string, record: Monitor) =>
                  alert(`Details for: ${record.name}`),
              },
              {
                key: "delete-row",
                label: "Delete Row",
                danger: true,
                icon: (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                ),
                onClick: (_columnKey: string, record: Monitor) =>
                  alert(`Delete: ${record.name}`),
              },
            ],
          };
        }
        return col;
      }),
    [],
  );
  const data = useMemo(() => allData.slice(0, 20), []);

  return (
    <ExampleSection
      id="example-context-menus"
      title="Custom Context Menu Items"
      description='Add custom actions to header and cell context menus. Right-click the "Monitor" header to see "Export Column". Right-click a Monitor cell to see "View Details" and "Delete Row" (red/danger).'
      code={fullCode(`  const columns = buildColumns().map((col) => {
    if (col.key === "name") {
      return {
        ...col,
        columnHeaderContextMenuItems: [
          {
            key: "export-col",
            label: "Export Column",
            icon: <DownloadIcon size={12} />,
            onClick: (columnKey) => exportColumn(columnKey),
          },
        ],
        columnCellContextMenuItems: [
          {
            key: "view-details",
            label: "View Details",
            icon: <InfoIcon size={12} />,
            onClick: (columnKey, record) => viewDetails(record),
          },
          {
            key: "delete-row",
            label: "Delete Row",
            danger: true,
            onClick: (columnKey, record) => deleteRow(record),
          },
        ],
      };
    }
    return col;
  });

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      columnContextMenuItems={[
        {
          key: "log",
          label: "Log Column Key",
          onClick: (key) => console.log(key),
        },
      ]}
    />
  );`)}
    >
      <div className="rounded-lg border bg-muted/30 p-3 mb-2">
        <p className="text-xs text-muted-foreground">
          <strong>Try it:</strong> Right-click the "Monitor" column header for a
          custom "Export Column" item. Right-click a "Monitor" cell for "View
          Details" and "Delete Row" actions.
        </p>
      </div>
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function LayoutLoadingExample() {
  const columns = useMemo(() => buildColumns(), []);
  const [layoutLoading, setLayoutLoading] = useState(true);
  const [data, setData] = useState<Monitor[]>([]);

  const simulateLoad = useCallback(() => {
    setLayoutLoading(true);
    setData([]);
    setTimeout(() => {
      setData(allData.slice(0, 20));
      setLayoutLoading(false);
    }, 2500);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setData(allData.slice(0, 20));
      setLayoutLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ExampleSection
      id="example-layout-loading"
      title="Layout Loading (Full Skeleton)"
      description="Shows a full shimmer skeleton including headers and rows — use when column widths are unknown at mount time. Differs from isLoading which shows real headers."
      code={fullCode(`  const [layoutLoading, setLayoutLoading] = useState(true);
  const [data, setData] = useState<Monitor[]>([]);

  useEffect(() => {
    fetchData().then((rows) => {
      setData(rows);
      setLayoutLoading(false);
    });
  }, []);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      layoutLoading={layoutLoading}
      pagination={{ pageSize: 10 }}
    />
  );`)}
      toolbar={
        <Button
          variant="outline"
          size="sm"
          onClick={simulateLoad}
          disabled={layoutLoading}
        >
          {layoutLoading ? "Loading layout..." : "Reload Layout"}
        </Button>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          layoutLoading={layoutLoading}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function CustomIconsExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);

  const customIcons = useMemo(
    () => ({
      gripVertical: (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="8" cy="4" r="2" />
          <circle cx="16" cy="4" r="2" />
          <circle cx="8" cy="12" r="2" />
          <circle cx="16" cy="12" r="2" />
          <circle cx="8" cy="20" r="2" />
          <circle cx="16" cy="20" r="2" />
        </svg>
      ),
      sortAsc: (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 19V5" />
          <path d="m5 12 7-7 7 7" />
        </svg>
      ),
      sortDesc: (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 5v14" />
          <path d="m19 12-7 7-7-7" />
        </svg>
      ),
    }),
    [],
  );

  return (
    <ExampleSection
      id="example-custom-icons"
      title="Custom Icons"
      description="Override any built-in icon via the icons prop. This example replaces the drag grip and sort icons with custom SVGs. Available keys: gripVertical, sortAsc, sortDesc, filter, filterClear, pin, pinOff, eyeOff, chevronDown, chevronLeft, chevronRight, chevronsLeft, chevronsRight, copy."
      code={fullCode(`  const customIcons = {
    gripVertical: <MyGripIcon size={12} />,
    sortAsc: <MySortUpIcon size={12} />,
    sortDesc: <MySortDownIcon size={12} />,
  };

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      icons={customIcons}
      pagination={{ pageSize: 10 }}
    />
  );`)}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          icons={customIcons}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function RowStyleExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 30), []);

  const rowClassName = useCallback((record: Monitor) => {
    if (record.status === "down") return "bg-red-50 dark:bg-red-950/20";
    if (record.status === "degraded")
      return "bg-yellow-50 dark:bg-yellow-950/20";
    return "";
  }, []);

  const rowStyle = useCallback(() => {
    return {} as React.CSSProperties;
  }, []);

  return (
    <ExampleSection
      id="example-row-styling"
      title="Conditional Row Styling"
      description='Use rowClassName and rowStyle to conditionally style rows. Here, "down" rows get a red background and "degraded" rows get a yellow background.'
      code={fullCode(`  const rowClassName = (record: Monitor) => {
    if (record.status === "down") return "bg-red-50 dark:bg-red-950/20";
    if (record.status === "degraded") return "bg-yellow-50 dark:bg-yellow-950/20";
    return "";
  };

  const rowStyle = (record: Monitor) => {
    return {};
  };

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      rowClassName={rowClassName}
      rowStyle={rowStyle}
    />
  );`)}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          rowClassName={rowClassName}
          rowStyle={rowStyle}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function AutoHeightExample() {
  const columns = useMemo(() => buildColumns(), []);
  const fewRows = useMemo(() => allData.slice(0, 4), []);
  const manyRows = useMemo(() => allData.slice(0, 50), []);

  return (
    <ExampleSection
      id="example-auto-height"
      title="Auto Height vs Fixed Height"
      description="autoHeight=true (default): table shrinks to fit its content, capped at 10 rows. autoHeight=false: table fills its parent container — required for infinite scroll."
      code={fullCode(`  // Auto height — shrinks to fit content
  <BoltTable columns={columns} data={data} autoHeight={true} />

  // Fixed height — fills a 400px container
  <div style={{ height: 400 }}>
    <BoltTable columns={columns} data={data} autoHeight={false} />
  </div>`)}
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            autoHeight=true (4 rows — table shrinks)
          </p>
          <div className="rounded-lg border overflow-hidden">
            <BoltTable<Monitor>
              columns={columns}
              data={fewRows}
              rowKey="id"
              rowHeight={48}
              autoHeight={true}
              pagination={false}
              classNames={{
                header: "text-xs font-medium text-muted-foreground",
                cell: "text-sm",
              }}
              styles={{
                rowHover: { backgroundColor: "var(--color-muted)" },
                pinnedBg: "var(--color-background)",
              }}
            />
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            autoHeight=false (50 rows — fixed 400px viewport, scrollable)
          </p>
          <div className="rounded-lg border overflow-hidden h-[400px]">
            <BoltTable<Monitor>
              columns={columns}
              data={manyRows}
              rowKey="id"
              rowHeight={48}
              autoHeight={false}
              pagination={false}
              classNames={{
                header: "text-xs font-medium text-muted-foreground",
                cell: "text-sm",
              }}
              styles={{
                rowHover: { backgroundColor: "var(--color-muted)" },
                pinnedBg: "var(--color-background)",
              }}
            />
          </div>
        </div>
      </div>
    </ExampleSection>
  );
}

function ColumnHidingExample() {
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(
    new Set(["interval", "tags"]),
  );

  const columns = useMemo(
    () =>
      buildColumns().map((col) => ({
        ...col,
        hidden: hiddenColumns.has(col.key),
      })),
    [hiddenColumns],
  );

  const allColumnKeys = useMemo(
    () => buildColumns().map((c) => ({ key: c.key, title: c.title })),
    [],
  );

  const data = useMemo(() => allData.slice(0, 20), []);

  return (
    <ExampleSection
      id="example-column-hiding"
      title="Column Hiding"
      description='Hide/show columns via the right-click context menu ("Hide Column") or programmatically with the hidden prop. Pinned columns cannot be hidden. Use onColumnHide to persist changes.'
      code={fullCode(`  const [hiddenColumns, setHiddenColumns] = useState(
    new Set(["interval", "tags"])
  );

  const columns = buildColumns().map((col) => ({
    ...col,
    hidden: hiddenColumns.has(col.key),
  }));

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      onColumnHide={(key, hidden) => {
        setHiddenColumns((prev) => {
          const next = new Set(prev);
          hidden ? next.add(key) : next.delete(key);
          return next;
        });
      }}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground font-medium">
            Toggle columns:
          </span>
          {allColumnKeys.map(({ key, title }) => (
            <button
              key={key}
              className={`px-2 py-1 text-[10px] rounded border transition-colors ${
                hiddenColumns.has(key)
                  ? "bg-muted text-muted-foreground border-border line-through"
                  : "bg-background text-foreground border-border"
              }`}
              onClick={() =>
                setHiddenColumns((prev) => {
                  const next = new Set(prev);
                  if (next.has(key)) next.delete(key);
                  else next.add(key);
                  return next;
                })
              }
            >
              {typeof title === "string" ? title : key}
            </button>
          ))}
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          onColumnHide={(key, hidden) => {
            setHiddenColumns((prev) => {
              const next = new Set(prev);
              if (hidden) next.add(key);
              else next.delete(key);
              return next;
            });
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function EditableCellsExample() {
  const columns = useMemo(
    (): ColumnType<Monitor>[] => [
      {
        key: "name",
        dataIndex: "name",
        title: "Monitor",
        width: 180,
        editable: true,
        sortable: true,
      },
      {
        key: "status",
        dataIndex: "status",
        title: "Status",
        width: 120,
        editable: true,
        render: (value: unknown) => (
          <StatusCell status={value as Monitor["status"]} />
        ),
      },
      {
        key: "region",
        dataIndex: "region",
        title: "Region",
        width: 140,
        editable: true,
      },
      {
        key: "latency",
        dataIndex: "latency",
        title: "Latency",
        width: 100,
        editable: true,
      },
      {
        key: "uptime",
        dataIndex: "uptime",
        title: "Uptime",
        width: 100,
        editable: true,
      },
      {
        key: "method",
        dataIndex: "method",
        title: "Method",
        width: 90,
        editable: true,
      },
      {
        key: "interval",
        dataIndex: "interval",
        title: "Interval",
        width: 90,
        editable: true,
      },
    ],
    [],
  );
  const [data, setData] = useState<Monitor[]>(() => allData.slice(0, 15));
  const [lastEdit, setLastEdit] = useState<string | null>(null);

  return (
    <ExampleSection
      id="example-editable"
      title="Editable Cells"
      description='Right-click any editable cell and select "Edit" to edit inline. Press Enter or click away to commit, Escape to cancel. Columns with a custom render function (like "Status") are not editable even if editable is set — handle editing in your render instead.'
      code={fullCode(`  const [data, setData] = useState<Monitor[]>(initialData);

  const columns: ColumnType<Monitor>[] = [
    { key: "name",   dataIndex: "name",   title: "Monitor", editable: true, width: 180 },
    { key: "region", dataIndex: "region", title: "Region",  editable: true, width: 140 },
    {
      key: "status",
      dataIndex: "status",
      title: "Status",
      editable: true,      // ignored — custom render takes precedence
      render: (value) => <StatusBadge status={value} />,
    },
  ];

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      onEdit={(value, record, dataIndex, rowIndex) => {
        setData(prev =>
          prev.map((r, i) =>
            i === rowIndex ? { ...r, [dataIndex]: value } : r
          )
        );
      }}
    />
  );`)}
      toolbar={
        lastEdit ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Last edit: {lastEdit}</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => {
                setData(allData.slice(0, 15));
                setLastEdit(null);
              }}
            >
              Reset data
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="rounded-lg border bg-muted/30 p-3 mb-2">
        <p className="text-xs text-muted-foreground">
          <strong>Try it:</strong> Right-click any cell in "Monitor", "Region",
          "Latency", "Uptime", "Method", or "Interval" and select "Edit".
          "Status" has a custom render so editing is skipped there.
        </p>
      </div>
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          onEdit={(value, _record, dataIndex, rowIndex) => {
            setData((prev) =>
              prev.map((r, i) =>
                i === rowIndex ? { ...r, [dataIndex]: value as string } : r,
              ),
            );
            setLastEdit(
              `Row ${rowIndex + 1}, column "${dataIndex}" → "${String(value)}"`,
            );
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function DisabledFiltersExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);
  const [filtersDisabled, setFiltersDisabled] = useState(true);

  return (
    <ExampleSection
      id="example-disabled-filters"
      title="Disabled Filters"
      description="Set disabledFilters={true} to remove the filter option from all header context menus. Useful when you want sorting and pinning but not filtering."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      disabledFilters={true}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={filtersDisabled}
              onChange={(e) => setFiltersDisabled(e.target.checked)}
              className="accent-primary"
              style={{ colorScheme: "light dark" }}
            />
            <span className="text-xs text-muted-foreground">
              disabledFilters={filtersDisabled ? "true" : "false"}
            </span>
          </label>
          <span className="text-xs text-muted-foreground">
            (right-click a header to see the difference)
          </span>
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          pagination={{ pageSize: 10 }}
          disabledFilters={filtersDisabled}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function GlobalSearchExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 30), []);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"uncontrolled" | "hidden" | "controlled">(
    "uncontrolled",
  );

  return (
    <ExampleSection
      id="example-global-search"
      title="Global Search"
      description="BoltTable renders a search bar above the table by default. It searches across all columns using a case-insensitive substring match. You can hide it or control it externally."
      code={fullCode(`  // Uncontrolled — BoltTable manages the search value internally
  <BoltTable columns={columns} data={data} />

  // Hide it entirely
  <BoltTable columns={columns} data={data} hideGlobalSearch />

  // Controlled — drive the search value from outside
  const [search, setSearch] = useState('');

  <BoltTable
    columns={columns}
    data={data}
    globalSearchValue={search}
    onGlobalSearchChange={setSearch}
  />`)}
      toolbar={
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-muted-foreground font-medium">
            Mode:
          </span>
          {(["uncontrolled", "hidden", "controlled"] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setSearch("");
              }}
              className={`px-2 py-1 text-[10px] rounded border transition-colors ${mode === m ? "bg-foreground text-background border-foreground" : "bg-background text-foreground border-border"}`}
            >
              {m}
            </button>
          ))}
          {mode === "controlled" && (
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="External search input..."
              className="h-7 rounded-md border border-border bg-transparent px-2 text-xs text-foreground w-48"
            />
          )}
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          {...(mode === "hidden" ? { hideGlobalSearch: true } : {})}
          {...(mode === "controlled"
            ? { globalSearchValue: search, onGlobalSearchChange: setSearch }
            : {})}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function ColumnPickerExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);
  const [showPicker, setShowPicker] = useState(true);

  return (
    <ExampleSection
      id="example-column-picker"
      title="Column Picker"
      description='The column picker button ("Columns") is shown in the toolbar by default. Click it to toggle any non-pinned column on or off. Pinned columns cannot be hidden from the picker.'
      code={fullCode(`  // Shown by default — no configuration needed
  <BoltTable columns={columns} data={data} />

  // Hide the column picker button
  <BoltTable columns={columns} data={data} showColumnSettings={false} />`)}
      toolbar={
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={showPicker}
            onChange={(e) => setShowPicker(e.target.checked)}
            className="accent-primary"
            style={{ colorScheme: "light dark" }}
          />
          <span className="text-xs text-muted-foreground">
            showColumnSettings={showPicker ? "true" : "false"}
          </span>
        </label>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          showColumnSettings={showPicker}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function ColumnPersistenceExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);
  const [persistenceKey, setPersistenceKey] = useState("demo-monitors");

  return (
    <ExampleSection
      id="example-column-persistence"
      title="Column Persistence"
      description="Save column order, widths, visibility, and pinned state to localStorage. Resize or reorder columns, then refresh the page — the layout is restored automatically."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      columnPersistence={{
        storageKey: 'demo-monitors',
        persistOrder: true,
        persistWidths: true,
        persistVisibility: true,
        persistPinned: true,
      }}
      pagination={{ pageSize: 10 }}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground">
            Storage key:{" "}
            <code className="bg-muted px-1 rounded">bt_{persistenceKey}</code>
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-6 text-xs"
            onClick={() => {
              localStorage.removeItem(`bt_${persistenceKey}`);
              localStorage.removeItem(`bt_${persistenceKey}_order`);
              localStorage.removeItem(`bt_${persistenceKey}_widths`);
              localStorage.removeItem(`bt_${persistenceKey}_visibility`);
              localStorage.removeItem(`bt_${persistenceKey}_pinned`);
              setPersistenceKey("demo-monitors-" + Date.now());
              setTimeout(() => setPersistenceKey("demo-monitors"), 50);
            }}
          >
            Clear saved state
          </Button>
        </div>
      }
    >
      <div className="rounded-lg border bg-muted/30 p-3 mb-2">
        <p className="text-xs text-muted-foreground">
          <strong>Try it:</strong> Resize a column, reorder columns by dragging,
          or hide a column via right-click. Refresh the page — the layout
          persists.
        </p>
      </div>
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          columnPersistence={{
            storageKey: persistenceKey,
            persistOrder: true,
            persistWidths: true,
            persistVisibility: true,
            persistPinned: true,
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function HorizontalVirtualizationExample() {
  const manyColumns = useMemo((): ColumnType<Monitor>[] => {
    const base = buildColumns();
    const extra: ColumnType<Monitor>[] = Array.from({ length: 50 }, (_, i) => ({
      key: `extra-${i}`,
      dataIndex: "latency",
      title: `Metric ${i + 1}`,
      width: 100 + (i % 3) * 20,
      sortable: true,
      render: (value: unknown) => (
        <span className="text-xs tabular-nums text-muted-foreground">
          {Math.round((value as number) * (0.5 + (i % 5) * 0.3))}ms
        </span>
      ),
    }));
    return [...base, ...extra];
  }, []);
  const data = useMemo(() => allData.slice(0, 30), []);
  const [virtualize, setVirtualize] = useState(true);

  return (
    <ExampleSection
      id="example-horizontal-virtualization"
      title="Horizontal Virtualization"
      description={`${manyColumns.length} columns — only the visible ones are rendered. Toggle virtualization to compare. Pinned columns always render regardless.`}
      code={fullCode(`  const manyColumns = generateManyColumns(60);

  return (
    <BoltTable<Monitor>
      columns={manyColumns}
      data={data}
      rowKey="id"
      rowHeight={48}
      enableColumnVirtualization={true}
      pagination={{ pageSize: 10 }}
      autoHeight={false}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={virtualize}
              onChange={(e) => setVirtualize(e.target.checked)}
              className="accent-primary"
              style={{ colorScheme: "light dark" }}
            />
            <span className="text-xs text-muted-foreground">
              enableColumnVirtualization={virtualize ? "true" : "false"}
            </span>
          </label>
          <Badge variant="secondary" className="text-[10px]">
            {manyColumns.length} columns
          </Badge>
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden h-[480px]">
        <BoltTable<Monitor>
          columns={manyColumns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight={false}
          enableColumnVirtualization={virtualize}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function DuplicateKeysExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo((): Monitor[] => {
    const base = allData.slice(0, 5);
    return [
      ...base,
      { ...base[0], name: base[0].name + " (copy)" },
      { ...base[1], name: base[1].name + " (copy)" },
      { ...base[2], name: base[2].name + " (copy)" },
    ];
  }, []);

  return (
    <ExampleSection
      id="example-duplicate-keys"
      title="Duplicate Row Keys"
      description="BoltTable handles duplicate IDs automatically — no extra config needed. Internally it deduplicates keys for the virtualizer while preserving original keys for callbacks."
      code={fullCode(`  const data = [
    { id: "1", name: "Alice" },
    { id: "1", name: "Alice (copy)" },   // same id — renders correctly
    { id: "2", name: "Bob" },
    { id: "2", name: "Bob (copy)" },
  ];

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-[10px]">
            {data.length} rows
          </Badge>
          <span className="text-xs text-muted-foreground">
            {data.length - new Set(data.map((d) => d.id)).size} duplicate IDs
            handled automatically
          </span>
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function PaginationStylesExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 50), []);
  const [styled, setStyled] = useState(true);

  return (
    <ExampleSection
      id="example-pagination-styles"
      title="Pagination Styles"
      description="Customize every part of the pagination footer via styles and classNames. Available keys: pagination, paginationButton, paginationActiveButton, paginationSelect, paginationInfo."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      classNames={{
        pagination: "bg-muted/50 border-t",
        paginationButton: "rounded hover:bg-muted",
        paginationActiveButton: "font-bold",
        paginationInfo: "text-muted-foreground text-xs",
      }}
      styles={{
        pagination: { height: 44 },
        paginationButton: { borderRadius: 6 },
        paginationActiveButton: { fontWeight: 700 },
        paginationInfo: { fontSize: 11 },
      }}
    />
  );`)}
      toolbar={
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={styled}
            onChange={(e) => setStyled(e.target.checked)}
            className="accent-primary"
            style={{ colorScheme: "light dark" }}
          />
          <span className="text-xs text-muted-foreground">
            Custom pagination styles
          </span>
        </label>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
            ...(styled
              ? {
                  pagination: "bg-muted/50 border-t",
                  paginationButton: "rounded-lg hover:bg-accent",
                  paginationActiveButton: "font-bold",
                  paginationInfo: "text-muted-foreground",
                }
              : {}),
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
            ...(styled
              ? {
                  pagination: { height: 44 },
                  paginationButton: { borderRadius: 6 },
                  paginationActiveButton: { fontWeight: 700 },
                  paginationInfo: { fontSize: 11 },
                }
              : {}),
          }}
        />
      </div>
    </ExampleSection>
  );
}

function RowClickExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);
  const [clicked, setClicked] = useState<{
    name: string;
    index: number;
  } | null>(null);

  return (
    <ExampleSection
      id="example-row-click"
      title="Row Click"
      description="Use onRowClick to handle clicks on any row. Adds a pointer cursor to all cells automatically. Great for navigation or drill-down UIs."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      onRowClick={(record, index, event) => {
        console.log('Clicked row:', record.name, 'at index', index);
      }}
    />
  );`)}
      toolbar={
        clicked ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            Last clicked:{" "}
            <Badge variant="secondary" className="text-[10px]">
              {clicked.name}
            </Badge>
            <span>(row {clicked.index + 1})</span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Click any row to see the callback in action.
          </p>
        )
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          onRowClick={(record: Monitor, index: number) => {
            setClicked({ name: record.name, index });
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function RowDragExample() {
  const columns = useMemo(() => buildColumns(), []);
  const [data, setData] = useState(() => allData.slice(0, 10));

  return (
    <ExampleSection
      id="example-row-drag"
      title="Row Drag & Drop Reordering"
      description="Enable row reordering with a drag grip handle on each row. Users can drag rows to new positions. A blue indicator line shows where the row will land."
      code={fullCode(`  const [data, setData] = useState<Monitor[]>(initialData);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      rowDragEnabled
      onRowReorder={(fromIndex, toIndex) => {
        setData(prev => {
          const next = [...prev];
          const [moved] = next.splice(fromIndex, 1);
          next.splice(toIndex, 0, moved);
          return next;
        });
      }}
      pagination={{ pageSize: 10 }}
    />
  );`)}
      toolbar={
        <p className="text-xs text-muted-foreground">
          Drag any row by its grip handle on the left and drop it onto another
          row to reorder.
        </p>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          rowDragEnabled
          onRowReorder={(fromIndex: number, toIndex: number) => {
            setData((prev) => {
              const next = [...prev];
              const [moved] = next.splice(fromIndex, 1);
              next.splice(toIndex, 0, moved);
              return next;
            });
          }}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function ColumnAutoFitExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 15), []);
  const [lastFit, setLastFit] = useState<{
    key: string;
    width: number;
  } | null>(null);

  return (
    <ExampleSection
      id="example-column-autofit"
      title="Column Auto-Fit Width"
      description="Double-click the resize handle (right edge) of any column header to automatically fit the column width to its content. The table measures the header and all visible cells, then sets the optimal width (clamped between 60px and 800px)."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      onColumnResize={(columnKey, newWidth) => {
        console.log(\`Column \${columnKey} auto-fitted to \${newWidth}px\`);
      }}
    />
  );`)}
      toolbar={
        lastFit ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            Last auto-fit:{" "}
            <Badge variant="secondary" className="text-[10px]">
              {lastFit.key}
            </Badge>
            <span>→ {lastFit.width}px</span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Double-click the right edge of any column header to auto-fit its
            width.
          </p>
        )
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          onColumnResize={(columnKey: string, newWidth: number) => {
            setLastFit({ key: columnKey, width: newWidth });
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function AIModeExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 30), []);

  return (
    <ExampleSection
      id="example-ai-mode"
      title="AI Mode"
      description='Enable the AI assistant to interact with the table using natural language. The AI can filter, sort, style, resize, reorder, pin columns, and navigate pages. Try asking "show only active monitors" or "sort by latency".'
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      aiMode
      aiConfig={{
        provider: 'openai',
        apiKey: 'sk-...',
        model: 'gpt-4o-mini',
      }}
    />
  );`)}
      toolbar={
        <p className="text-xs text-muted-foreground">
          Type a natural-language query in the AI input bar above the table.
          Supports OpenAI, Anthropic, or a custom backend via{" "}
          <code className="text-xs bg-muted px-1 rounded">onAIQuery</code>.
        </p>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          aiMode
          aiConfig={config.ai}
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function SafeRowKeysExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo((): Monitor[] => {
    const base = allData.slice(0, 4);
    return [
      ...base,
      { ...base[0], id: undefined as unknown as string, name: "Missing ID" },
      {
        ...base[1],
        id: NaN as unknown as string,
        name: "NaN ID",
      },
      { ...base[2], id: "" as string, name: "Empty String ID" },
      { ...base[0], name: base[0].name + " (duplicate)" },
    ];
  }, []);

  return (
    <ExampleSection
      id="example-safe-row-keys"
      title="Safe Row Keys"
      description="BoltTable handles edge cases in row keys automatically. If your rowKey field contains undefined, null, NaN, or empty strings, the table falls back to index-based keys. Duplicate IDs are also deduplicated — no crashes, no warnings."
      code={fullCode(`  const data = [
    { id: undefined, name: "Missing ID" },
    { id: NaN,       name: "NaN ID" },
    { id: "",        name: "Empty String ID" },
    { id: "1",       name: "Alice" },
    { id: "1",       name: "Alice (duplicate)" },  // same id
  ];

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-[10px]">
            {data.length} rows
          </Badge>
          <span className="text-xs text-muted-foreground">
            Includes undefined, NaN, empty string, and duplicate IDs — all
            handled automatically
          </span>
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function ConditionalFormattingExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 30), []);

  return (
    <ExampleSection
      id="example-conditional-formatting"
      title="Conditional Formatting"
      description="Apply styles to cells or entire rows based on data values using declarative rules. Cell-level rules target specific columns; row-level rules highlight the entire row."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      conditionalFormatting={[
        {
          columns: ['latency'],
          condition: (value) => (value as number) > 300,
          style: { backgroundColor: '#fee2e2', color: '#dc2626' },
        },
        {
          condition: (_, record) => (record as Monitor).status === 'down',
          style: { backgroundColor: '#fef3c7' },
          applyToRow: true,
        },
      ]}
    />
  );`)}
      toolbar={
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-[10px]">
            {data.length} rows
          </Badge>
          <span className="text-xs text-muted-foreground">
            High latency cells turn red, "down" rows get yellow background
          </span>
        </div>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          conditionalFormatting={[
            {
              columns: ["latency"],
              condition: (value) => (value as number) > 300,
              style: { backgroundColor: "#fee2e2", color: "#dc2626" },
            },
            {
              condition: (_, record) =>
                (record as Monitor).status === "down",
              style: { backgroundColor: "#fef3c7" },
              applyToRow: true,
            },
          ]}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function MultiSortExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 30), []);

  return (
    <ExampleSection
      id="example-multi-sort"
      title="Multi-Sort"
      description="Hold Shift while clicking column headers to sort by multiple columns simultaneously. A sort badge shows the priority order."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      multiSort
      onMultiSortChange={(sorts) => console.log('Sorts:', sorts)}
    />
  );`)}
      toolbar={
        <span className="text-xs text-muted-foreground">
          Hold <kbd className="px-1.5 py-0.5 rounded border bg-muted text-[10px]">Shift</kbd> + click headers to multi-sort
        </span>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          multiSort
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function StatusBarExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 30), []);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);

  return (
    <ExampleSection
      id="example-status-bar"
      title="Status Bar"
      description="Show a status bar at the bottom of the table with row counts, filtered count, and selection info. Provide a custom renderer for full control."
      code={fullCode(`  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      showStatusBar
      rowSelection={{
        type: 'checkbox',
        selectedRowKeys,
        onChange: (keys) => setSelectedRowKeys(keys),
      }}
    />
  );`)}
      toolbar={
        <span className="text-xs text-muted-foreground">
          Select rows and watch the status bar update
        </span>
      }
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          showStatusBar
          rowSelection={{
            type: "checkbox",
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys as string[]),
          }}
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

function ToolbarCustomizationExample() {
  const columns = useMemo(() => buildColumns(), []);
  const data = useMemo(() => allData.slice(0, 20), []);

  return (
    <ExampleSection
      id="example-toolbar-customization"
      title="Toolbar Customization"
      description="Inject custom content into the toolbar using toolbarContent (between search and settings) and toolbarRight (after all buttons)."
      code={fullCode(`  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      pagination={{ pageSize: 10 }}
      toolbarContent={
        <button style={{ fontSize: 12, padding: '4px 8px' }}>
          Export CSV
        </button>
      }
      toolbarRight={
        <span style={{ fontSize: 11, opacity: 0.6 }}>
          Last updated: 5 min ago
        </span>
      }
    />
  );`)}
    >
      <div className="rounded-lg border overflow-hidden">
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          autoHeight
          pagination={{ pageSize: 10 }}
          toolbarContent={
            <button
              style={{
                fontSize: 12,
                padding: "4px 8px",
                borderRadius: 4,
                border: "1px solid var(--color-border)",
                background: "var(--color-muted)",
              }}
            >
              Export CSV
            </button>
          }
          toolbarRight={
            <span style={{ fontSize: 11, opacity: 0.6 }}>
              Last updated: 5 min ago
            </span>
          }
          classNames={{
            header: "text-xs font-medium text-muted-foreground",
            cell: "text-sm",
          }}
          styles={{
            rowHover: { backgroundColor: "var(--color-muted)" },
            pinnedBg: "var(--color-background)",
          }}
        />
      </div>
    </ExampleSection>
  );
}

// ─── App ─────────────────────────────────────────────────────────────────────

// Owns the theme state so toggling it doesn't re-render every example table.
function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== "undefined") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setIsDark(!isDark)}
      className="h-8 w-8 p-0"
    >
      {isDark ? (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
    </Button>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-lg">
        <div className="mx-auto max-w-6xl flex items-center justify-between px-6 h-14">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-foreground"
              >
                <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              <span className="font-semibold text-foreground tracking-tight">
                bolt-table
              </span>
            </div>
            <Badge variant="secondary" className="text-[10px] font-mono">
              npm
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://www.npmjs.com/package/bolt-table"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="ghost" size="sm" className="text-xs">
                npm
              </Button>
            </a>
            <a
              href="https://github.com/venkateshwebdev/Bolt-Table"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="ghost" size="sm" className="text-xs">
                GitHub
              </Button>
            </a>
            <Separator orientation="vertical" className="h-4" />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <section className="space-y-4 pb-12">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              bolt-table
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl">
              A high-performance, virtualized React table. Only visible rows are
              in the DOM — handles any dataset size. Sort, filter, pin, resize,
              reorder, select, expand — all built in.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["Virtualized", "example-virtualized"],
                ["Drag & Reorder", "example-basic"],
                ["Column Pinning", "example-column-pinning"],
                ["Column Resize", "example-basic"],
                ["Column Hiding", "example-column-hiding"],
                ["Column Picker", "example-column-picker"],
                ["Column Persistence", "example-column-persistence"],
                ["Global Search", "example-global-search"],
                ["Sorting", "example-basic"],
                ["Filtering", "example-basic"],
                ["Pagination", "example-pagination"],
                ["Pagination Styles", "example-pagination-styles"],
                ["Row Selection", "example-selection"],
                ["Expandable Rows", "example-expandable"],
                ["Row Pinning", "example-row-pinning"],
                ["Row Click", "example-row-click"],
                ["Infinite Scroll", "example-infinite-scroll"],
                ["Shimmer Loading", "example-loading"],
                ["Layout Loading", "example-layout-loading"],
                ["Context Menus", "example-context-menus"],
                ["Custom Icons", "example-custom-icons"],
                ["Nested Columns", "example-nested-columns"],
                [
                  "Horizontal Virtualization",
                  "example-horizontal-virtualization",
                ],
                ["Dynamic Row Heights", "example-dynamic-row-height"],
                ["Duplicate Keys", "example-duplicate-keys"],
                ["Auto Height", "example-auto-height"],
                ["Row Styling", "example-row-styling"],
                ["Editable Cells", "example-editable"],
                ["Cell Copy", "example-cell-copy"],
                ["Mobile Touch", "example-cell-copy"],
                ["Theme-Agnostic", "example-styling"],
                ["Empty State", "example-empty-state"],
                ["Disabled Filters", "example-disabled-filters"],
                ["Server-Side", "example-server-side"],
                ["Row Drag & Drop", "example-row-drag"],
                ["Column Auto-Fit", "example-column-autofit"],
                ["AI Mode", "example-ai-mode"],
                ["Safe Row Keys", "example-safe-row-keys"],
              ] as [string, string][]
            ).map(([label, anchor]) => (
              <a
                key={label}
                href={`#${anchor}`}
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(anchor);
                  if (!el) return;
                  el.scrollIntoView({ behavior: "smooth", block: "start" });
                  // Demos mount/unmount as the page scrolls past them, which
                  // can move the target; snap to it once scrolling settles.
                  window.addEventListener(
                    "scrollend",
                    () => el.scrollIntoView({ block: "start" }),
                    { once: true },
                  );
                }}
              >
                <Badge
                  variant="secondary"
                  className="text-xs cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  {label}
                </Badge>
              </a>
            ))}
          </div>
          <div className="pt-2">
            <CodeBlock>{`npm install bolt-table @tanstack/react-virtual`}</CodeBlock>
          </div>
        </section>

        <Separator className="mb-12" />

        <Tabs defaultValue="examples" className="space-y-8">
          <TabsList className="grid w-full max-w-lg grid-cols-4">
            <TabsTrigger value="examples">Examples</TabsTrigger>
            <TabsTrigger value="docs">Docs</TabsTrigger>
            <TabsTrigger value="usage">Quick Start</TabsTrigger>
            <TabsTrigger value="playground">Playground</TabsTrigger>
          </TabsList>

          <TabsContent value="examples" className="space-y-16">
            <BasicExample />
            <GlobalSearchExample />
            <ColumnPickerExample />
            <ColumnPersistenceExample />
            <PaginationExample />
            <PaginationStylesExample />
            <SelectionExample />
            <RadioSelectionExample />
            <ExpandableExample />
            <PinningExample />
            <RowPinningExample />
            <RowClickExample />
            <NestedColumnsExample />
            <CellCopyExample />
            <CustomContextMenuExample />
            <LoadingExample />
            <LayoutLoadingExample />
            <InfiniteScrollExample />
            <VirtualizationExample />
            <HorizontalVirtualizationExample />
            <DuplicateKeysExample />
            <StylingExample />
            <EditableCellsExample />
            <CustomIconsExample />
            <RowStyleExample />
            <AutoHeightExample />
            <ColumnHidingExample />
            <DisabledFiltersExample />
            <EmptyStateExample />
            <ServerSideExample />
            <RowDragExample />
            <ColumnAutoFitExample />
            <AIModeExample />
            <ConditionalFormattingExample />
            <MultiSortExample />
            <StatusBarExample />
            <ToolbarCustomizationExample />
            <SafeRowKeysExample />
            <CombinedExample />
          </TabsContent>

          <TabsContent value="playground">
            <Playground />
          </TabsContent>

          <TabsContent value="usage" className="space-y-8 max-w-3xl">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">
                Installation
              </h2>
              <CodeBlock>{`npm install bolt-table @tanstack/react-virtual`}</CodeBlock>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">
                Minimal Example
              </h2>
              <CodeBlock>{`import { BoltTable, ColumnType } from 'bolt-table';

interface User {
  id: string;
  name: string;
  email: string;
  age: number;
}

const columns: ColumnType<User>[] = [
  { key: 'name',  dataIndex: 'name',  title: 'Name',  width: 200 },
  { key: 'email', dataIndex: 'email', title: 'Email', width: 280 },
  { key: 'age',   dataIndex: 'age',   title: 'Age',   width: 80  },
];

export default function App() {
  return (
    <BoltTable<User>
      columns={columns}
      data={users}
      rowKey="id"
      pagination={{ pageSize: 20 }}
    />
  );
}`}</CodeBlock>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">Sorting</h2>
              <p className="text-sm text-muted-foreground">
                Client-side: just set{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  sortable: true
                </code>{" "}
                on columns. Server-side: pass{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  onSortChange
                </code>
                .
              </p>
              <CodeBlock>{`// Client-side sorting
const columns = [
  {
    key: 'name',
    dataIndex: 'name',
    title: 'Name',
    sortable: true,
    sorter: (a, b) => a.name.localeCompare(b.name),
  },
];

// Server-side sorting
<BoltTable
  onSortChange={(key, dir) => {
    refetch({ sortKey: key, sortDir: dir });
  }}
/>`}</CodeBlock>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">
                Filtering
              </h2>
              <p className="text-sm text-muted-foreground">
                Right-click a column header and select "Filter Column". Custom
                filter functions supported.
              </p>
              <CodeBlock>{`// Client-side custom filter
{
  key: 'status',
  dataIndex: 'status',
  filterable: true,
  filterFn: (value, record) => record.status === value,
}

// Server-side filtering
<BoltTable
  onFilterChange={(filters) => {
    refetch({ filters });
  }}
/>`}</CodeBlock>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">
                Row Selection
              </h2>
              <CodeBlock>{`const [selectedKeys, setSelectedKeys] = useState([]);

<BoltTable
  rowSelection={{
    type: 'checkbox', // or 'radio'
    selectedRowKeys: selectedKeys,
    onChange: (keys) => setSelectedKeys(keys),
    getCheckboxProps: (record) => ({
      disabled: record.status === 'locked',
    }),
  }}
/>`}</CodeBlock>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">
                Expandable Rows
              </h2>
              <CodeBlock>{`<BoltTable
  expandable={{
    rowExpandable: (record) => record.hasDetails,
    expandedRowRender: (record) => (
      <DetailPanel record={record} />
    ),
  }}
  expandedRowHeight={150}
  maxExpandedRowHeight={400}
/>`}</CodeBlock>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">
                Infinite Scroll
              </h2>
              <CodeBlock>{`<BoltTable
  data={data}
  isLoading={isLoading}
  onEndReached={loadMore}
  onEndReachedThreshold={8}
  pagination={false}
/>`}</CodeBlock>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">
                Column Pinning
              </h2>
              <p className="text-sm text-muted-foreground">
                Set{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  pinned: 'left'
                </code>{" "}
                or{" "}
                <code className="text-xs bg-muted px-1 rounded">'right'</code>{" "}
                in column definitions, or right-click any header at runtime.
              </p>
              <CodeBlock>{`const columns = [
  { key: 'name', dataIndex: 'name', title: 'Name', pinned: 'left' },
  { key: 'actions', dataIndex: 'actions', title: '', pinned: 'right' },
];`}</CodeBlock>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">Styling</h2>
              <CodeBlock>{`<BoltTable
  accentColor="#6366f1"
  classNames={{
    header: 'text-xs uppercase tracking-wider',
    cell: 'text-sm',
    pinnedHeader: 'border-r border-indigo-200',
  }}
  styles={{
    rowHover: { backgroundColor: '#f0f9ff' },
    rowSelected: { backgroundColor: '#e0e7ff' },
    pinnedBg: 'rgba(238, 242, 255, 0.95)',
  }}
/>`}</CodeBlock>
            </div>
          </TabsContent>

          <TabsContent value="docs" className="space-y-12 max-w-4xl">
            {/* ── Core Concepts ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Core Concepts
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                BoltTable is built around three ideas:{" "}
                <strong>virtualization</strong> (only visible rows exist in the
                DOM), <strong>dual-mode operations</strong> (client-side or
                server-side — your choice), and{" "}
                <strong>zero-config styling</strong> (inline styles by default,
                no CSS imports needed).
              </p>
              <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
                <p className="text-sm font-medium">The dual-mode rule</p>
                <p className="text-xs text-muted-foreground">
                  Every interactive feature (sorting, filtering, pagination)
                  works in two modes. <strong>Omit the callback</strong> and
                  BoltTable handles it locally.{" "}
                  <strong>Provide the callback</strong> and BoltTable delegates
                  to you.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">
                        Feature
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Client-side (local)
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Server-side (delegated)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2">Sorting</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Omit{" "}
                        <code className="text-xs bg-muted px-1 rounded">
                          onSortChange
                        </code>
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Provide{" "}
                        <code className="text-xs bg-muted px-1 rounded">
                          onSortChange
                        </code>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2">Filtering</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Omit{" "}
                        <code className="text-xs bg-muted px-1 rounded">
                          onFilterChange
                        </code>
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Provide{" "}
                        <code className="text-xs bg-muted px-1 rounded">
                          onFilterChange
                        </code>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2">Pagination</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Pass all data +{" "}
                        <code className="text-xs bg-muted px-1 rounded">
                          pageSize
                        </code>
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Pass page data +{" "}
                        <code className="text-xs bg-muted px-1 rounded">
                          current, total
                        </code>{" "}
                        +{" "}
                        <code className="text-xs bg-muted px-1 rounded">
                          onPaginationChange
                        </code>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <Separator />

            {/* ── Column Definitions ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Column Definitions
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Columns are the backbone of BoltTable. Each column is a{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  ColumnType&lt;T&gt;
                </code>{" "}
                object with required and optional fields.
              </p>

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Required Fields</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-left px-4 py-2 font-medium">
                          Field
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Type
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Description
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">key</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          string
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Unique identifier for drag, pin, hide, sort
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">
                          dataIndex
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          string
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Property name on the row object to read
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">title</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          string | ReactNode
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Header label — plain text or React element
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Layout Fields</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-left px-4 py-2 font-medium">
                          Field
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Type
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Default
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Description
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">width</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          number
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          150
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Width in pixels. Last column always stretches.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">hidden</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          boolean
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          false
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Controlled visibility
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">pinned</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          'left' | 'right' | false
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          false
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Controlled pin state
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">
                          className
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          string
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          —
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          CSS class for all cells in this column
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">style</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          CSSProperties
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          —
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Inline styles for all cells
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Behavior Fields</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-left px-4 py-2 font-medium">
                          Field
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Type
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Default
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Description
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">
                          sortable
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          boolean
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          true
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Show sort controls
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">sorter</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          boolean | (a, b) =&gt; number
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          —
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          <code className="text-xs bg-muted px-1 rounded">
                            true
                          </code>{" "}
                          for default, or custom comparator
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">
                          filterable
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          boolean
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          true
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Show filter in context menu
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">
                          filterFn
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          (val, record, dataIndex) =&gt; boolean
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          —
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Custom filter predicate
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Rendering Fields</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-left px-4 py-2 font-medium">
                          Field
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Type
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Description
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">render</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          (value, record, index) =&gt; ReactNode
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Custom cell renderer. Omit to render raw value.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 font-mono text-xs">
                          shimmerRender
                        </td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">
                          () =&gt; ReactNode
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          Custom loading skeleton for this column
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <CodeBlock>{`// Fully configured column example
const nameColumn: ColumnType<User> = {
  key: 'name',
  dataIndex: 'name',
  title: 'Full Name',
  width: 220,
  pinned: 'left',
  sortable: true,
  sorter: (a, b) => a.name.localeCompare(b.name),
  filterable: true,
  filterFn: (val, record) =>
    record.name.toLowerCase().includes(val.toLowerCase()),
  render: (value, record) => (
    <div>
      <strong>{record.name}</strong>
      <span style={{ color: '#888' }}>{record.email}</span>
    </div>
  ),
};`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Data & Row Keys ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Data & Row Keys
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Pass an array of objects to{" "}
                <code className="text-xs bg-muted px-1 rounded">data</code>.
                Each object is one row. For client-side operations, pass the
                full dataset. For server-side, pass only the current page.
              </p>
              <CodeBlock>{`// rowKey as a string — reads record[rowKey]
<BoltTable rowKey="id" data={users} columns={columns} />

// rowKey as a function — compute the key yourself
<BoltTable rowKey={(record) => \`\${record.type}-\${record.id}\`} />

// Default is "id" when omitted
<BoltTable data={users} columns={columns} />`}</CodeBlock>
              <div className="rounded-lg border bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                  TypeScript: the DataRecord constraint
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  BoltTable requires{" "}
                  <code className="text-xs bg-amber-100 dark:bg-amber-900/50 px-1 rounded">
                    T extends DataRecord
                  </code>{" "}
                  where{" "}
                  <code className="text-xs bg-amber-100 dark:bg-amber-900/50 px-1 rounded">
                    DataRecord = Record&lt;string, unknown&gt;
                  </code>
                  . If you use{" "}
                  <code className="text-xs bg-amber-100 dark:bg-amber-900/50 px-1 rounded">
                    interface
                  </code>
                  , add{" "}
                  <code className="text-xs bg-amber-100 dark:bg-amber-900/50 px-1 rounded">
                    [key: string]: unknown
                  </code>{" "}
                  as the first line.{" "}
                  <code className="text-xs bg-amber-100 dark:bg-amber-900/50 px-1 rounded">
                    type
                  </code>{" "}
                  aliases work without this.
                </p>
              </div>
            </div>

            <Separator />

            {/* ── Sorting ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Sorting</h2>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">
                    Client-side (default)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Omit{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      onSortChange
                    </code>
                    . BoltTable sorts in memory.
                  </p>
                  <CodeBlock>{`{
  key: 'age',
  dataIndex: 'age',
  title: 'Age',
  sortable: true,
  // true = default comparator
  // function = custom logic
  sorter: (a, b) => a.age - b.age,
}`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Server-side</h3>
                  <p className="text-xs text-muted-foreground">
                    Provide{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      onSortChange
                    </code>
                    . BoltTable delegates to you.
                  </p>
                  <CodeBlock>{`<BoltTable
  columns={columns}
  data={serverData}
  onSortChange={(key, dir) => {
    // dir: 'asc' | 'desc' | null
    setSortKey(key);
    setSortDir(dir);
    refetch({ sort: key, order: dir });
  }}
/>`}</CodeBlock>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                <strong>Sort cycle:</strong> click a column header or use the
                context menu to cycle through{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  null → asc → desc → null
                </code>
                . Only one column is sorted at a time.
              </p>
            </div>

            <Separator />

            {/* ── Filtering ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Filtering</h2>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">
                    Client-side (default)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Omit{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      onFilterChange
                    </code>
                    . Users filter via right-click context menu.
                  </p>
                  <CodeBlock>{`{
  key: 'status',
  dataIndex: 'status',
  filterable: true,
  // Custom: exact match
  filterFn: (val, record) =>
    record.status === val.toLowerCase(),
}
// No filterFn → case-insensitive
// substring match (default)`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Server-side</h3>
                  <p className="text-xs text-muted-foreground">
                    Provide{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      onFilterChange
                    </code>
                    . Receives a filters map.
                  </p>
                  <CodeBlock>{`<BoltTable
  columns={columns}
  data={serverData}
  onFilterChange={(filters) => {
    // { status: "active", region: "us" }
    // column removed when cleared
    setFilters(filters);
    refetch({ filters });
  }}
/>`}</CodeBlock>
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-sm font-medium mb-2">How users filter</p>
                <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Right-click a column header</li>
                  <li>Click "Filter Column" in the context menu</li>
                  <li>Type a value and press Enter</li>
                  <li>A filter icon appears in the header when active</li>
                  <li>Right-click again → "Clear Filter" to remove</li>
                </ol>
              </div>
            </div>

            <Separator />

            {/* ── Pagination ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Pagination</h2>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Client-side</h3>
                  <p className="text-xs text-muted-foreground">
                    Pass all data. BoltTable slices it per page.
                  </p>
                  <CodeBlock>{`<BoltTable
  columns={columns}
  data={allUsers}  // all 500 users
  pagination={{ pageSize: 20 }}
/>`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Server-side</h3>
                  <p className="text-xs text-muted-foreground">
                    Pass current page only. Set{" "}
                    <code className="text-xs bg-muted px-1 rounded">total</code>{" "}
                    for page count.
                  </p>
                  <CodeBlock>{`<BoltTable
  columns={columns}
  data={pageData}       // current page
  pagination={{
    current: page,
    pageSize: 20,
    total: 500,         // for page numbers
    showTotal: (t, [a, b]) =>
      \`\${a}–\${b} of \${t}\`,
  }}
  onPaginationChange={(p, s) => {
    setPage(p);
    setPageSize(s);
  }}
/>`}</CodeBlock>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">Field</th>
                      <th className="text-left px-4 py-2 font-medium">Type</th>
                      <th className="text-left px-4 py-2 font-medium">
                        Default
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Description
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">current</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        number
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        1
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Active page (1-based)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">pageSize</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        number
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        10
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Rows per page
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">total</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        number
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        data.length
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Total rows (required for server-side)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">showTotal</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        (total, [from, to]) =&gt; ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        —
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom "showing X of Y" label
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground">
                Set{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  pagination={"{false}"}
                </code>{" "}
                to disable pagination entirely. All rows render in a single
                virtualized viewport.
              </p>
            </div>

            <Separator />

            {/* ── Row Selection ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Row Selection
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Prepends a checkbox or radio column. BoltTable does not manage
                selection state — you track{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  selectedRowKeys
                </code>{" "}
                yourself.
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">
                    Checkbox (multi-select)
                  </h3>
                  <CodeBlock>{`const [keys, setKeys] = useState([]);

<BoltTable
  rowSelection={{
    type: 'checkbox',
    selectedRowKeys: keys,
    onChange: (keys) => setKeys(keys),
    getCheckboxProps: (record) => ({
      disabled: record.locked,
    }),
  }}
/>`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">
                    Radio (single-select)
                  </h3>
                  <CodeBlock>{`const [keys, setKeys] = useState([]);

<BoltTable
  rowSelection={{
    type: 'radio',
    selectedRowKeys: keys,
    onChange: (keys) => setKeys(keys),
  }}
/>`}</CodeBlock>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">Field</th>
                      <th className="text-left px-4 py-2 font-medium">Type</th>
                      <th className="text-left px-4 py-2 font-medium">
                        Description
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">type</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        'checkbox' | 'radio'
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Selection control type (default: checkbox)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        selectedRowKeys
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        React.Key[]
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Currently selected keys (required)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">onChange</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        (keys, rows, info) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Primary selection change callback
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">onSelect</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        (record, selected, rows, event) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Single row toggle callback
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        onSelectAll
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        (selected, selectedRows, changeRows) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Header checkbox toggle callback
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        getCheckboxProps
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        (record) =&gt; {"{ disabled? }"}
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Disable specific rows
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        hideSelectAll
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Hide the header select-all checkbox
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <Separator />

            {/* ── Expandable Rows ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Expandable Rows
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Expandable rows reveal a content panel below each row. Supports
                both uncontrolled (BoltTable manages state) and controlled (you
                manage state) modes. Content height is auto-measured via{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  ResizeObserver
                </code>
                .
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Uncontrolled</h3>
                  <CodeBlock>{`<BoltTable
  expandable={{
    rowExpandable: (r) => r.hasDetails,
    expandedRowRender: (record) => (
      <DetailPanel record={record} />
    ),
  }}
  expandedRowHeight={200}
  maxExpandedRowHeight={400}
/>`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Controlled</h3>
                  <CodeBlock>{`const [expanded, setExpanded] = useState([]);

<BoltTable
  expandable={{
    expandedRowKeys: expanded,
    onExpandedRowsChange: setExpanded,
    expandedRowRender: (record) => (
      <DetailPanel record={record} />
    ),
  }}
/>`}</CodeBlock>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">Field</th>
                      <th className="text-left px-4 py-2 font-medium">Type</th>
                      <th className="text-left px-4 py-2 font-medium">
                        Description
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        expandedRowRender
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        (record, index, indent, expanded) =&gt; ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Renders expanded content (required)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        rowExpandable
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        (record) =&gt; boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Which rows show the expand toggle
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        expandedRowKeys
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        React.Key[]
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Controlled expanded keys
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        defaultExpandedRowKeys
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        React.Key[]
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Initially expanded (uncontrolled)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        defaultExpandAllRows
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Expand all on mount
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        onExpandedRowsChange
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        (keys) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Expansion state changed
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <Separator />

            {/* ── Column Interactions ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Column Interactions
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Four column interactions are enabled by default. All fire
                optional callbacks so you can persist changes.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">Drag to Reorder</h3>
                  <p className="text-xs text-muted-foreground">
                    Drag column headers to reorder. Custom zero-dependency drag
                    implementation — no @dnd-kit needed. Pinned columns cannot
                    be dragged.
                  </p>
                  <CodeBlock>{`onColumnOrderChange={(order) =>
  saveOrder(order) // string[]
}`}</CodeBlock>
                </div>
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">Resize</h3>
                  <p className="text-xs text-muted-foreground">
                    Drag the right edge of any header. A colored overlay line
                    and width label follow the cursor.
                  </p>
                  <CodeBlock>{`onColumnResize={(key, width) =>
  saveWidth(key, width) // number
}`}</CodeBlock>
                </div>
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">Pin</h3>
                  <p className="text-xs text-muted-foreground">
                    Set{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      pinned: 'left'
                    </code>{" "}
                    in column defs, or users right-click → "Pin to Left/Right".
                  </p>
                  <CodeBlock>{`onColumnPin={(key, pinned) =>
  // 'left' | 'right' | false
  savePinState(key, pinned)
}`}</CodeBlock>
                </div>
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">Hide</h3>
                  <p className="text-xs text-muted-foreground">
                    Users right-click → "Hide Column". Pinned columns cannot be
                    hidden.
                  </p>
                  <CodeBlock>{`onColumnHide={(key, hidden) =>
  // true = just hidden
  saveVisibility(key, hidden)
}`}</CodeBlock>
                </div>
              </div>
            </div>

            <Separator />

            {/* ── Row Pinning ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Row Pinning</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Pin rows to the top or bottom of the table body so they stay
                visible while scrolling. Pinned rows transcend pagination —
                they're always visible regardless of which page the user is on.
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Static pinning</h3>
                  <p className="text-xs text-muted-foreground">
                    Pin specific rows declaratively via the{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      rowPinning
                    </code>{" "}
                    prop.
                  </p>
                  <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  rowKey="id"
  rowPinning={{
    top: ['total-row'],
    bottom: ['footer-row'],
  }}
/>`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">
                    Interactive (context menu)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Provide{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      onRowPin
                    </code>{" "}
                    to let users pin/unpin via right-click.
                  </p>
                  <CodeBlock>{`const [rowPinning, setRowPinning] =
  useState({ top: [], bottom: [] });

<BoltTable
  rowPinning={rowPinning}
  onRowPin={(key, pinned) => {
    setRowPinning(prev => {
      const top = prev.top.filter(
        k => String(k) !== String(key));
      const bottom = prev.bottom.filter(
        k => String(k) !== String(key));
      if (pinned === 'top') top.push(key);
      if (pinned === 'bottom')
        bottom.push(key);
      return { top, bottom };
    });
  }}
/>`}</CodeBlock>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">Field</th>
                      <th className="text-left px-4 py-2 font-medium">Type</th>
                      <th className="text-left px-4 py-2 font-medium">
                        Description
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">top</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        React.Key[]
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Row keys pinned to the top. Order is preserved.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">bottom</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        React.Key[]
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Row keys pinned to the bottom. Order is preserved.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
                <p className="text-sm font-medium">Key behaviors</p>
                <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                  <li>
                    Pinned rows use{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      position: sticky
                    </code>{" "}
                    with{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      backdropFilter: blur(12px)
                    </code>
                  </li>
                  <li>
                    Column pinning (sticky left/right) works within pinned rows
                  </li>
                  <li>Row selection and hover styles work on pinned rows</li>
                  <li>
                    Customize with{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      classNames.pinnedRow
                    </code>
                    ,{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      styles.pinnedRow
                    </code>
                    , and{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      styles.pinnedRowBg
                    </code>
                  </li>
                </ul>
              </div>
            </div>

            <Separator />

            {/* ── Cell Context Menu & Copy ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Cell Context Menu & Copy
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Right-click (or long-press on mobile) any body cell to see a
                context menu with row pinning and copy actions. The menu only
                appears when at least one action is available.
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">
                    Simple copy (raw value)
                  </h3>
                  <CodeBlock>{`{
  key: 'id',
  dataIndex: 'id',
  title: 'ID',
  copy: true,  // copies String(value)
}`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">
                    Custom copy function
                  </h3>
                  <CodeBlock>{`{
  key: 'email',
  dataIndex: 'email',
  title: 'Email',
  copy: (value, record) =>
    \`\${record.name} <\${value}>\`,
}`}</CodeBlock>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">
                        Action
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Shown when
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 text-xs">
                        Pin to Top / Unpin from Top
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        <code className="bg-muted px-1 rounded">onRowPin</code>{" "}
                        prop is provided
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 text-xs">
                        Pin to Bottom / Unpin from Bottom
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        <code className="bg-muted px-1 rounded">onRowPin</code>{" "}
                        prop is provided
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 text-xs">Copy</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        Column has{" "}
                        <code className="bg-muted px-1 rounded">
                          copy: true
                        </code>{" "}
                        or a copy function
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <Separator />

            {/* ── Mobile Compatibility ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Mobile Compatibility
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                BoltTable context menus work on touch devices via{" "}
                <strong>long-press</strong> (touch-and-hold). No additional
                configuration is needed — mobile support is built in.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">
                    Column header context menu
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Long-press (~500ms) any column header to open the context
                    menu with sort, filter, pin, and hide options — just like
                    right-click on desktop.
                  </p>
                </div>
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">Cell context menu</h3>
                  <p className="text-xs text-muted-foreground">
                    Long-press (~500ms) any body cell to open the context menu
                    with row pinning and copy actions.
                  </p>
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
                <p className="text-sm font-medium">How long-press works</p>
                <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                  <li>
                    Touch a header or cell and hold for <strong>500ms</strong> —
                    the context menu appears at the touch position
                  </li>
                  <li>
                    If you move your finger more than <strong>10px</strong>{" "}
                    before the timer fires, the long-press is cancelled (you're
                    scrolling, not long-pressing)
                  </li>
                  <li>
                    Lifting your finger before 500ms cancels the long-press
                  </li>
                  <li>
                    The browser's default context menu is suppressed during the
                    long-press gesture
                  </li>
                </ul>
              </div>
              <div className="rounded-lg border bg-blue-50 dark:bg-blue-950/30 p-4 space-y-2">
                <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                  No configuration needed
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-400">
                  Mobile context menus are enabled by default. Both column
                  header and cell context menus automatically detect touch
                  devices and register the appropriate touch event handlers.
                  Column drag-and-drop also works on touch devices.
                </p>
              </div>
            </div>

            <Separator />

            {/* ── Loading States ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Loading States
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">State</th>
                      <th className="text-left px-4 py-2 font-medium">
                        Headers
                      </th>
                      <th className="text-left px-4 py-2 font-medium">Body</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 text-xs">
                        <code className="bg-muted px-1 rounded">
                          isLoading=true
                        </code>
                        , data empty
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        Real headers
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        Shimmer skeleton rows
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 text-xs">
                        <code className="bg-muted px-1 rounded">
                          isLoading=true
                        </code>
                        , data present
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        Real headers
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        Real rows + shimmer at bottom
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 text-xs">
                        <code className="bg-muted px-1 rounded">
                          layoutLoading=true
                        </code>
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        Shimmer headers
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        Shimmer rows
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <CodeBlock>{`// Initial load
<BoltTable columns={columns} data={data} isLoading={isFetching} />

// Full skeleton (headers unknown)
<BoltTable columns={columns} data={[]} layoutLoading={!ready} />

// Custom shimmer per column
{
  key: 'avatar',
  shimmerRender: () => (
    <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#eee' }} />
  ),
}`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Infinite Scroll ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Infinite Scroll
              </h2>
              <CodeBlock>{`const [data, setData] = useState([]);
const [loading, setLoading] = useState(false);

const loadMore = async () => {
  if (loading) return;
  setLoading(true);
  const rows = await fetchNextPage(data.length);
  setData(prev => [...prev, ...rows]);
  setLoading(false);
};

<BoltTable
  columns={columns}
  data={data}
  isLoading={loading}
  onEndReached={loadMore}
  onEndReachedThreshold={8}  // trigger 8 rows from bottom
  pagination={false}          // required
  autoHeight={false}          // required — needs fixed viewport
/>`}</CodeBlock>
              <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
                <p className="text-sm font-medium">Key points</p>
                <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                  <li>
                    Built-in debounce guard prevents repeated firing. Resets
                    when{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      data.length
                    </code>{" "}
                    changes or{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      isLoading
                    </code>{" "}
                    flips to false.
                  </li>
                  <li>
                    Set{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      pagination={"{false}"}
                    </code>{" "}
                    — pagination and infinite scroll are mutually exclusive.
                  </li>
                  <li>
                    Set{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      autoHeight={"{false}"}
                    </code>{" "}
                    and wrap in a fixed-height container.
                  </li>
                </ul>
              </div>
            </div>

            <Separator />

            {/* ── Styling & Theming ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Styling & Theming
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Three layers of customization, from broad to granular.
              </p>

              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">
                    Layer 1: accentColor
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    A single color string that themes all interactive elements —
                    sort icons, filter icons, resize line, selected rows, expand
                    chevrons, checkboxes, pagination highlight.
                  </p>
                  <CodeBlock>{`<BoltTable accentColor="#6366f1" />  // default: #1890ff`}</CodeBlock>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">Layer 2: classNames</h3>
                  <p className="text-xs text-muted-foreground">
                    CSS class overrides per table region. Appended to (not
                    replacing) defaults.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="text-left px-4 py-2 font-medium">
                            Key
                          </th>
                          <th className="text-left px-4 py-2 font-medium">
                            Applies to
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            header
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            All non-pinned header cells
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">cell</td>
                          <td className="px-4 py-2 text-muted-foreground">
                            All body cells
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">row</td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Each row wrapper
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            pinnedHeader
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Pinned headers (in addition to header)
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            pinnedCell
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Pinned body cells (in addition to cell)
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            dragHeader
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Ghost column while dragging
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            expandedRow
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Expanded content panel
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            pinnedRow
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Pinned row wrapper div
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">Layer 3: styles</h3>
                  <p className="text-xs text-muted-foreground">
                    Inline CSS overrides with highest specificity.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="text-left px-4 py-2 font-medium">
                            Key
                          </th>
                          <th className="text-left px-4 py-2 font-medium">
                            Type
                          </th>
                          <th className="text-left px-4 py-2 font-medium">
                            Description
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            header
                          </td>
                          <td className="px-4 py-2 text-muted-foreground text-xs">
                            CSSProperties
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Header cells
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">cell</td>
                          <td className="px-4 py-2 text-muted-foreground text-xs">
                            CSSProperties
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Body cells
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            pinnedBg
                          </td>
                          <td className="px-4 py-2 text-muted-foreground text-xs">
                            string
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            CSS color for pinned backgrounds
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            rowHover
                          </td>
                          <td className="px-4 py-2 text-muted-foreground text-xs">
                            CSSProperties
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Hovered row background
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            rowSelected
                          </td>
                          <td className="px-4 py-2 text-muted-foreground text-xs">
                            CSSProperties
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Selected row background
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            expandedRow
                          </td>
                          <td className="px-4 py-2 text-muted-foreground text-xs">
                            CSSProperties
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Expanded content panel
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            pinnedRow
                          </td>
                          <td className="px-4 py-2 text-muted-foreground text-xs">
                            CSSProperties
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            Pinned row wrapper
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2 font-mono text-xs">
                            pinnedRowBg
                          </td>
                          <td className="px-4 py-2 text-muted-foreground text-xs">
                            string
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            CSS color for pinned row cell backgrounds
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* ── Context Menu ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Context Menu
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Right-clicking any column header opens a context menu with
                built-in actions: Sort Asc/Desc, Filter Column, Pin Left/Right,
                Hide Column. Add your own items below the defaults.
              </p>
              <CodeBlock>{`const customItems: ColumnContextMenuItem[] = [
  {
    key: 'copy',
    label: 'Copy Column Data',
    icon: <CopyIcon className="h-3 w-3" />,
    onClick: (columnKey) => {
      const values = data.map(r => r[columnKey]);
      navigator.clipboard.writeText(values.join('\\n'));
    },
  },
  {
    key: 'delete',
    label: 'Remove Column',
    danger: true,     // renders in red
    disabled: false,  // can be dynamic
    onClick: (columnKey) => removeColumn(columnKey),
  },
];

<BoltTable columnContextMenuItems={customItems} />`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Auto Height ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Auto Height vs Fixed Height
              </h2>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">
                    autoHeight=true (default)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Table auto-sizes to content, capped at 10 rows. Fewer rows =
                    smaller table.
                  </p>
                  <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  autoHeight={true}
/>`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">autoHeight=false</h3>
                  <p className="text-xs text-muted-foreground">
                    Table fills parent container. Parent must provide a height.
                    Required for infinite scroll.
                  </p>
                  <CodeBlock>{`<div style={{ height: 600 }}>
  <BoltTable
    columns={columns}
    data={data}
    autoHeight={false}
  />
</div>`}</CodeBlock>
                </div>
              </div>
            </div>

            <Separator />

            {/* ── Custom Icons ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Custom Icons
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Every built-in icon can be replaced via the{" "}
                <code className="text-xs bg-muted px-1 rounded">icons</code>{" "}
                prop. All default icons are inline SVGs at 12×12px.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">Key</th>
                      <th className="text-left px-4 py-2 font-medium">
                        Used In
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        gripVertical
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Column header drag handle
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        sortAsc / sortDesc
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Sort indicators in header
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        filter / filterClear
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Filter indicator + clear button
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        pin / pinOff
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Pin/unpin in context menu + header
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">eyeOff</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Hide column in context menu
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        chevronDown
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Expand toggle / page size dropdown
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        chevronLeft / chevronRight
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Pagination prev/next
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        chevronsLeft / chevronsRight
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Pagination first/last
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <CodeBlock>{`import { GripVertical, ArrowUpAZ, ArrowDownAZ } from 'lucide-react';

<BoltTable
  icons={{
    gripVertical: <GripVertical size={12} />,
    sortAsc: <ArrowUpAZ size={12} />,
    sortDesc: <ArrowDownAZ size={12} />,
  }}
  hideGripIcon={false}  // set true to hide drag handle
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── TypeScript ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">TypeScript</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                BoltTable is fully typed. The generic parameter{" "}
                <code className="text-xs bg-muted px-1 rounded">T</code> flows
                through column{" "}
                <code className="text-xs bg-muted px-1 rounded">render</code>,{" "}
                <code className="text-xs bg-muted px-1 rounded">sorter</code>,{" "}
                <code className="text-xs bg-muted px-1 rounded">filterFn</code>,
                and selection callbacks.
              </p>
              <CodeBlock>{`import { BoltTable, ColumnType, SortDirection } from 'bolt-table';
import type {
  DataRecord,            // Record<string, unknown>
  ColumnContextMenuItem, // Custom context menu item
  ExpandableConfig,      // Expandable rows config
  PaginationType,        // Pagination config
  RowSelectionConfig,    // Row selection config
  BoltTableIcons,        // Icon override map
} from 'bolt-table';

// interface — needs index signature
interface Product {
  [key: string]: unknown;
  id: string;
  name: string;
  price: number;
}

// type — works without it
type Product = {
  id: string;
  name: string;
  price: number;
};

<BoltTable<Product> columns={columns} data={products} />`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Performance ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Performance</h2>
              <div className="space-y-4">
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">
                    Memoize columns and data
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    BoltTable watches columns via a content fingerprint. Memoize
                    to avoid unnecessary re-renders.
                  </p>
                  <CodeBlock>{`// Good
const columns = useMemo(() => buildColumns(), []);
const data = useMemo(() => allData.slice(0, 50), [allData]);

// Bad — new array every render
const columns = buildColumns();`}</CodeBlock>
                </div>
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">
                    Large datasets (10,000+ rows)
                  </h3>
                  <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                    <li>
                      Set{" "}
                      <code className="text-xs bg-muted px-1 rounded">
                        pagination={"{false}"}
                      </code>{" "}
                      and{" "}
                      <code className="text-xs bg-muted px-1 rounded">
                        autoHeight={"{false}"}
                      </code>{" "}
                      for a fixed virtualized viewport
                    </li>
                    <li>
                      Avoid complex render functions with many DOM nodes per
                      cell
                    </li>
                    <li>
                      Use a uniform{" "}
                      <code className="text-xs bg-muted px-1 rounded">
                        rowHeight
                      </code>{" "}
                      to skip dynamic measurement
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <Separator />

            {/* ── Conditional Formatting ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Conditional Formatting
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Apply styles to cells or entire rows based on data values using
                declarative rules. Each rule specifies a{" "}
                <code className="text-xs bg-muted px-1 rounded">condition</code>{" "}
                function and the styles to apply when it matches.
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Cell-level</h3>
                  <p className="text-xs text-muted-foreground">
                    Target specific columns with the{" "}
                    <code className="text-xs bg-muted px-1 rounded">columns</code>{" "}
                    array. Only cells in those columns are styled.
                  </p>
                  <CodeBlock>{`<BoltTable
  conditionalFormatting={[
    {
      columns: ['age'],
      condition: (value) => value >= 65,
      style: { backgroundColor: '#fef3c7', color: '#92400e' },
    },
  ]}
/>`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Row-level</h3>
                  <p className="text-xs text-muted-foreground">
                    Set{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      applyToRow: true
                    </code>{" "}
                    to style the entire row instead of individual cells.
                  </p>
                  <CodeBlock>{`<BoltTable
  conditionalFormatting={[
    {
      condition: (_, record) => record.status === 'overdue',
      style: { backgroundColor: '#fee2e2' },
      applyToRow: true,
    },
  ]}
/>`}</CodeBlock>
                </div>
              </div>
            </div>

            <Separator />

            {/* ── Multi-Sort ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Multi-Sort</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Enable{" "}
                <code className="text-xs bg-muted px-1 rounded">multiSort</code>{" "}
                to let users sort by multiple columns simultaneously. Hold{" "}
                <strong>Shift</strong> while clicking a column header to add it
                to the sort stack.
              </p>
              <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  multiSort
  onMultiSortChange={(sorts) => {
    // sorts: Array<{ columnKey: string, direction: 'asc' | 'desc' | null }>
    console.log('Active sorts:', sorts);
  }}
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Filter Types ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Filter Types
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Each column can specify a{" "}
                <code className="text-xs bg-muted px-1 rounded">filterType</code>{" "}
                to control the filter UI in the context menu.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">Type</th>
                      <th className="text-left px-4 py-2 font-medium">UI</th>
                      <th className="text-left px-4 py-2 font-medium">
                        Best for
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        "text"
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Text input (default)
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Strings, IDs, names
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        "dateRange"
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        From / To date pickers
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Timestamps, dates
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">
                        "numberRange"
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Min / Max number inputs
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Amounts, ages, quantities
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <CodeBlock>{`const columns = [
  { key: 'name',   dataIndex: 'name',   title: 'Name',   filterType: 'text' },
  { key: 'amount', dataIndex: 'amount', title: 'Amount', filterType: 'numberRange' },
  { key: 'date',   dataIndex: 'date',   title: 'Date',   filterType: 'dateRange' },
];`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Row Grouping ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Row Grouping
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Group rows by a column value. Each group gets a collapsible
                header row. Aggregation functions (sum, avg, count, min, max, or
                custom) are computed per group.
              </p>
              <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  rowGrouping={{
    groupBy: 'department',
    defaultCollapsed: false,
    aggregations: {
      salary: 'avg',
      age: 'max',
      name: 'count',
    },
    groupHeaderRender: (groupKey, value, rows, aggregates, collapsed) => (
      <span>{value} ({rows.length} employees, avg salary: {aggregates.salary})</span>
    ),
  }}
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Tree Data ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Tree Data</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Display hierarchical data with expandable tree nodes. Rows with a{" "}
                <code className="text-xs bg-muted px-1 rounded">children</code>{" "}
                array (or custom key) are rendered as nested levels with
                indentation.
              </p>
              <CodeBlock>{`const data = [
  {
    id: '1', name: 'Engineering',
    children: [
      { id: '1-1', name: 'Frontend' },
      { id: '1-2', name: 'Backend' },
    ],
  },
  { id: '2', name: 'Design' },
];

<BoltTable
  columns={columns}
  data={data}
  rowKey="id"
  treeData={{
    childrenKey: 'children',
    indentSize: 24,
    defaultExpandAll: true,
  }}
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Master-Detail ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Master-Detail
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Click a row to open a detail panel below the table. The panel
                receives the clicked record and a close callback.
              </p>
              <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  masterDetail={(record, close) => (
    <div style={{ padding: 24 }}>
      <h3>{record.name}</h3>
      <p>{record.description}</p>
      <button onClick={close}>Close</button>
    </div>
  )}
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Editable Cells ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Editable Cells
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Mark columns as{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  editable: true
                </code>{" "}
                and provide an{" "}
                <code className="text-xs bg-muted px-1 rounded">onEdit</code>{" "}
                callback. Choose an editor type per column.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">
                        Editor Type
                      </th>
                      <th className="text-left px-4 py-2 font-medium">UI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">"text"</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Text input (default)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">"number"</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Number input
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">"select"</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Dropdown (requires editorOptions)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">"date"</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Date picker
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs">"toggle"</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Boolean toggle switch
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <CodeBlock>{`const columns = [
  { key: 'name', dataIndex: 'name', title: 'Name', editable: true },
  { key: 'age', dataIndex: 'age', title: 'Age', editable: true, editorType: 'number' },
  {
    key: 'role', dataIndex: 'role', title: 'Role',
    editable: true,
    editorType: 'select',
    editorOptions: ['Admin', 'Editor', 'Viewer'],
  },
  { key: 'active', dataIndex: 'active', title: 'Active', editable: true, editorType: 'toggle' },
];

<BoltTable
  columns={columns}
  data={data}
  onEdit={(value, record, dataIndex, rowIndex) => {
    setData(prev => prev.map((row, i) =>
      i === rowIndex ? { ...row, [dataIndex]: value } : row
    ));
  }}
/>`}</CodeBlock>
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">
                  <strong>Note:</strong> Columns with a custom{" "}
                  <code className="text-xs bg-muted px-1 rounded">render</code>{" "}
                  function skip inline editing — the cell content is fully
                  controlled by the renderer.
                </p>
              </div>
            </div>

            <Separator />

            {/* ── Status Bar ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Status Bar</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Show a summary footer below the table with row counts, filtered
                count, and selection info.
              </p>
              <CodeBlock>{`// Default status bar
<BoltTable columns={columns} data={data} showStatusBar />

// Custom status bar
<BoltTable
  columns={columns}
  data={data}
  showStatusBar
  statusBarContent={({ totalRows, filteredRows, selectedRows }) => (
    <span>{filteredRows} of {totalRows} rows shown, {selectedRows} selected</span>
  )}
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Toolbar Customization ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Toolbar Customization
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Inject custom content into the toolbar using{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  toolbarContent
                </code>{" "}
                (between search and column settings) and{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  toolbarRight
                </code>{" "}
                (after all built-in buttons).
              </p>
              <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  toolbarContent={<button onClick={handleExport}>Export CSV</button>}
  toolbarRight={<span>Last updated: 5 min ago</span>}
  columnSettingsLabel="Toggle Columns"
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── AI Mode ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">AI Mode</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Enable the AI assistant to let users interact with the table
                using natural language. The AI can filter, sort, style, resize,
                reorder, pin columns, navigate pages, generate insights, and
                create chart visualizations.
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Built-in AI</h3>
                  <p className="text-xs text-muted-foreground">
                    Pass an{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      aiConfig
                    </code>{" "}
                    with your provider and API key.
                  </p>
                  <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  aiMode
  aiConfig={{
    provider: 'openai',
    apiKey: 'sk-...',
    model: 'gpt-4o-mini',
  }}
/>`}</CodeBlock>
                </div>
                <div className="space-y-3 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Custom AI handler</h3>
                  <p className="text-xs text-muted-foreground">
                    Bring your own backend with{" "}
                    <code className="text-xs bg-muted px-1 rounded">
                      onAIQuery
                    </code>
                    .
                  </p>
                  <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  aiMode
  onAIQuery={async (query, ctx) => {
    const res = await fetch('/api/ai', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
    return res.json();
  }}
/>`}</CodeBlock>
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">
                  <strong>Saved filters:</strong> When AI answers a query, a
                  "Save Filter" button appears. Saved operations are stored in
                  localStorage (using the{" "}
                  <code className="text-xs bg-muted px-1 rounded">
                    columnPersistence.storageKey
                  </code>
                  ) and can be re-applied instantly with zero AI calls.
                </p>
              </div>
            </div>

            <Separator />

            {/* ── Row Drag & Drop ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Row Drag & Drop
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Enable row reordering with a drag grip handle. A pinned grip
                column appears on the left. Drag a row and drop it onto another
                — a blue indicator line shows where it will land.
              </p>
              <CodeBlock>{`const [data, setData] = useState(initialData);

<BoltTable
  columns={columns}
  data={data}
  rowKey="id"
  rowDragEnabled
  onRowReorder={(fromIndex, toIndex) => {
    setData(prev => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }}
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Column Persistence ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Column Persistence
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Save column state (order, widths, visibility, pinned) to
                localStorage. On the next page load the table restores the saved
                state automatically.
              </p>
              <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  columnPersistence={{
    storageKey: 'users-table',
    persistOrder: true,
    persistWidths: true,
    persistVisibility: true,
    persistPinned: true,
  }}
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Dynamic Row Heights ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Dynamic Row Heights
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                When row content varies in height, enable dynamic measurement.
                BoltTable uses{" "}
                <code className="text-xs bg-muted px-1 rounded">
                  ResizeObserver
                </code>{" "}
                to measure each row's actual height.
              </p>
              <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  enableDynamicRowHeight
  rowHeight={40}  // minimum / estimated height
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Horizontal Virtualization ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Horizontal Virtualization
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                For tables with 50+ columns, enable column virtualization. Only
                columns visible in the viewport (plus one overscan on each side)
                are rendered. Pinned columns always render.
              </p>
              <CodeBlock>{`<BoltTable
  columns={hundredsOfColumns}
  data={data}
  enableColumnVirtualization
/>`}</CodeBlock>
            </div>

            <Separator />

            {/* ── Server-Side Full Example ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Server-Side Operations
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                A complete example with server-side sort, filter, and pagination
                — all three delegated to your API.
              </p>
              <CodeBlock>{`import { useState, useEffect, useCallback } from 'react';
import { BoltTable, ColumnType, SortDirection } from 'bolt-table';

interface User {
  [key: string]: unknown;
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function UsersTable() {
  const [data, setData] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<SortDirection>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/users?' + new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      ...(sortKey && sortDir ? { sortKey, sortDir } : {}),
      ...filters,
    }));
    const json = await res.json();
    setData(json.rows);
    setTotal(json.total);
    setLoading(false);
  }, [page, pageSize, sortKey, sortDir, filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <BoltTable<User>
      columns={columns}
      data={data}
      rowKey="id"
      isLoading={loading}
      pagination={{ current: page, pageSize, total }}
      onPaginationChange={(p, s) => { setPage(p); setPageSize(s); }}
      onSortChange={(key, dir) => {
        setSortKey(key); setSortDir(dir); setPage(1);
      }}
      onFilterChange={(f) => { setFilters(f); setPage(1); }}
    />
  );
}`}</CodeBlock>
            </div>

            <Separator />

            {/* ── BoltTable Props Reference ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                BoltTable Props Reference
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left px-4 py-2 font-medium">Prop</th>
                      <th className="text-left px-4 py-2 font-medium">Type</th>
                      <th className="text-left px-4 py-2 font-medium">
                        Default
                      </th>
                      <th className="text-left px-4 py-2 font-medium">
                        Description
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-xs">
                    <tr>
                      <td className="px-4 py-2 font-mono">columns</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ColumnType&lt;T&gt;[]
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Column definitions (required)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">data</td>
                      <td className="px-4 py-2 text-muted-foreground">T[]</td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Row data array (required)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">rowKey</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        string | (record) =&gt; string
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">'id'</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Unique row identifier
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">rowHeight</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        number
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">40</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Row height in pixels
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">expandedRowHeight</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        number
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">200</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Estimated expanded row height
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">
                        maxExpandedRowHeight
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        number
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Max height (scrollable beyond)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">accentColor</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        string
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        '#1890ff'
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Theme color for interactive elements
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">className</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        string
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">''</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Outer wrapper class
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">classNames</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ClassNamesTypes
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        {"{}"}
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Granular class overrides
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">styles</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        StylesTypes
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        {"{}"}
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Inline style overrides
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">icons</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        BoltTableIcons
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom icon overrides
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">pagination</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        PaginationType | false
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Pagination config or false to disable
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">
                        onPaginationChange
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (page, pageSize) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Page or page-size changed
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onColumnResize</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (key, width) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Column resized
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">
                        onColumnOrderChange
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (order) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Columns reordered
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onColumnPin</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (key, pinned) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Column pinned/unpinned
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onColumnHide</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (key, hidden) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Column hidden/shown
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">rowSelection</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        RowSelectionConfig&lt;T&gt;
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Row selection config
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">rowPinning</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        RowPinningConfig
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Row pinning config ({"{ top?, bottom? }"})
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onRowPin</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (key, pinned) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Row pinned/unpinned via cell context menu
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">expandable</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ExpandableConfig&lt;T&gt;
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Expandable row config
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onEndReached</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        () =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Infinite scroll trigger
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">
                        onEndReachedThreshold
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        number
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">5</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Rows from end to trigger
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">isLoading</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Show shimmer skeleton rows
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">layoutLoading</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Full skeleton (headers + rows)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onSortChange</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (key, direction) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Server-side sort handler
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onFilterChange</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (filters) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Server-side filter handler
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">
                        columnContextMenuItems
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ColumnContextMenuItem[]
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom context menu items
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">autoHeight</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">true</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Auto-size to content (max 10 rows)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">emptyRenderer</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom empty state content
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">rowClassName</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (record, index) =&gt; string
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        CSS class per row
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">rowStyle</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (record, index) =&gt; CSSProperties
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Inline styles per row
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">disabledFilters</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Remove filter from all context menus
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onCopy</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (text, key, record, index) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Called after cell value copied
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">
                        keepPinnedRowsAcrossPages
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Pinned rows stay across pages
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onEdit</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (value, record, dataIndex, index) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Called after cell edit
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onRowClick</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (record, index, event) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Called on row click
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">
                        enableColumnVirtualization
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Only render visible columns
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">
                        enableDynamicRowHeight
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Measure actual row heights
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">columnPersistence</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ColumnPersistenceConfig
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Persist column state to localStorage
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">showColumnSettings</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">true</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Show column picker button
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">columnSettingsLabel</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        &quot;Columns&quot;
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Column picker button label
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">hideGlobalSearch</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Hide global search
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">globalSearchValue</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        string
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Controlled search value
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onGlobalSearchChange</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (value) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Search value changed
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">theme</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        {"'auto' | 'dark' | 'light'"}
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        &apos;auto&apos;
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Color scheme hint
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">multiSort</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Enable multi-column sorting
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onMultiSortChange</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (sorts) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Multi-sort state changed
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">conditionalFormatting</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ConditionalFormatRule[]
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Declarative cell/row formatting rules
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">rowGrouping</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        RowGroupingConfig
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Group rows by column value
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">treeData</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        TreeDataConfig
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Display hierarchical tree data
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">enableFilterBuilder</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Show advanced filter builder
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">masterDetail</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (record, close) =&gt; ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Detail panel on row click
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">toolbarContent</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom toolbar content (center)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">toolbarRight</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom toolbar content (right)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">enableRowAnimation</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Smooth row transitions
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">showStatusBar</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Show status bar footer
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">statusBarContent</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (info) =&gt; ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom status bar renderer
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">rowDragEnabled</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Enable row drag reordering
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onRowReorder</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (from, to) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Row dropped to new position
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">aiMode</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        boolean
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">false</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Enable AI assistant
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">aiConfig</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        BoltTableAIConfig
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        AI provider config
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onAIQuery</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (query, context) =&gt; Promise
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom AI handler
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onAIResponse</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (response) =&gt; void
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Called after AI operations
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">aiPlaceholder</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        string
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        &quot;Ask AI anything...&quot;
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        AI search bar placeholder
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">aiButtonLabel</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        ReactNode
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        &quot;Ask AI&quot;
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        AI button label
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onAIInsights</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (data, columns) =&gt; Promise
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom AI insights handler
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono">onAIChart</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        (data, columns) =&gt; Promise
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">—</td>
                      <td className="px-4 py-2 text-muted-foreground">
                        Custom AI chart handler
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <Separator />

            {/* ── Frameworks ── */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">
                Framework Guides
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">
                    Next.js (App Router)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    BoltTable uses browser APIs. Add the client boundary:
                  </p>
                  <CodeBlock>{`'use client';
import { BoltTable } from 'bolt-table';`}</CodeBlock>
                </div>
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">
                    Next.js (Pages Router)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    No special config needed. Pages Router components are
                    client-side by default.
                  </p>
                </div>
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">Vite</h3>
                  <p className="text-xs text-muted-foreground">
                    Works out of the box. No configuration needed.
                  </p>
                </div>
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">
                    Remix / React Router
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Works out of the box. No configuration needed.
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t mt-20">
        <div className="mx-auto max-w-6xl flex items-center justify-between px-6 py-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <span>MIT &copy; Venkatesh Sirigineedi</span>
            <div className="flex items-center gap-3">
              <a
                href="https://github.com/venkateshwebdev"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
                aria-label="GitHub"
              >
                <Github size={16} />
              </a>
              <a
                href="https://www.linkedin.com/in/venkatesh-sirigineedi"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
                aria-label="LinkedIn"
              >
                <Linkedin size={16} />
              </a>
              <a
                href="https://mail.google.com/mail/?view=cm&fs=1&to=venkateshsirigineedi32@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
                aria-label="Email"
              >
                <Mail size={16} />
              </a>
            </div>
          </div>

          <a
            href="https://www.npmjs.com/package/bolt-table"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
          >
            npm install bolt-table
          </a>
        </div>
      </footer>
    </div>
  );
}
