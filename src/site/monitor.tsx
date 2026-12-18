import type { ColumnType } from "bolt-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { generateMonitors, type Monitor } from "@/data";

export type { Monitor };

/** 200 deterministic rows shared by most demos. */
export const allData = generateMonitors(200);
export const data50 = allData.slice(0, 50);

const statusColor: Record<Monitor["status"], string> = {
  active: "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950",
  degraded: "text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-950",
  down: "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950",
  paused: "text-muted-foreground bg-muted",
};

const statusDot: Record<Monitor["status"], string> = {
  active: "bg-emerald-500",
  degraded: "bg-yellow-500",
  down: "bg-red-500",
  paused: "bg-muted-foreground",
};

export function formatLatency(ms: number) {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

export function StatusCell({ status }: { status: Monitor["status"] }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${statusColor[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${statusDot[status]}`} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function LatencyBar({ value }: { value: number }) {
  const pct = Math.min(value / 500, 1) * 100;
  const color = value < 100 ? "bg-emerald-500" : value < 300 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground">{formatLatency(value)}</span>
    </div>
  );
}

export function UptimeBadge({ value }: { value: number }) {
  const color = value >= 99.9 ? "text-emerald-600" : value >= 99 ? "text-yellow-600" : "text-red-600";
  return <span className={`text-xs font-mono font-medium tabular-nums ${color}`}>{value.toFixed(2)}%</span>;
}

export function TagList({ tags }: { tags: string[] }) {
  if (!tags?.length) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex gap-1 flex-wrap">
      {tags.map((t) => (
        <Badge key={t} variant="outline" className="text-[10px] px-1.5 py-0">
          {t}
        </Badge>
      ))}
    </div>
  );
}

/** The standard monitor columns. Pass options to tweak common variations. */
export function buildColumns(opts?: { pinActions?: boolean; withActions?: boolean }): ColumnType<Monitor>[] {
  const cols: ColumnType<Monitor>[] = [
    {
      key: "name",
      dataIndex: "name",
      title: "Monitor",
      width: 200,
      copy: true,
      render: (_, record) => (
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium text-foreground truncate">{record.name}</span>
          <span className="text-xs text-muted-foreground truncate">{record.url}</span>
        </div>
      ),
    },
    {
      key: "status",
      dataIndex: "status",
      title: "Status",
      width: 120,
      render: (value) => <StatusCell status={value as Monitor["status"]} />,
    },
    {
      key: "region",
      dataIndex: "region",
      title: "Region",
      width: 140,
      render: (value) => <span className="text-xs font-mono text-muted-foreground">{String(value)}</span>,
    },
    {
      key: "latency",
      dataIndex: "latency",
      title: "Latency",
      width: 160,
      filterType: "numberRange",
      render: (value) => <LatencyBar value={value as number} />,
    },
    {
      key: "uptime",
      dataIndex: "uptime",
      title: "Uptime",
      width: 100,
      align: "right",
      filterType: "numberRange",
      render: (value) => <UptimeBadge value={value as number} />,
    },
    {
      key: "method",
      dataIndex: "method",
      title: "Method",
      width: 90,
      render: (value) => (
        <Badge variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
          {String(value)}
        </Badge>
      ),
    },
    {
      key: "interval",
      dataIndex: "interval",
      title: "Interval",
      width: 90,
      align: "right",
      render: (value) => <span className="text-xs text-muted-foreground">{value as number}s</span>,
    },
    {
      key: "lastChecked",
      dataIndex: "lastChecked",
      title: "Last Checked",
      width: 130,
      filterType: "dateRange",
      render: (value) => <span className="text-xs text-muted-foreground">{timeAgo(value as string)}</span>,
    },
    {
      key: "tags",
      dataIndex: "tags",
      title: "Tags",
      width: 200,
      sortable: false,
      render: (value) => <TagList tags={value as string[]} />,
    },
  ];
  if (opts?.withActions || opts?.pinActions) {
    cols.push({
      key: "actions",
      title: "Actions",
      width: 100,
      sortable: false,
      filterable: false,
      ...(opts.pinActions ? { pinned: "right" as const } : {}),
      render: () => (
        <Button variant="ghost" size="sm" className="h-6 text-xs px-2">
          Details
        </Button>
      ),
    });
  }
  return cols;
}

export function ExpandedRowContent({ record }: { record: Monitor }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-foreground">{record.name}</span>
        <StatusCell status={record.status} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Field label="Endpoint" value={record.url} />
        <Field label="Region" value={record.region} />
        <Field label="P95 Latency" value={formatLatency(record.latency)} />
        <Field label="30-day Uptime" value={`${record.uptime.toFixed(2)}%`} />
      </div>
      <TagList tags={record.tags} />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-mono text-xs truncate">{value}</div>
    </div>
  );
}

// ─── Shared preamble for "View code" snippets ────────────────────────────────

export const CODE_TYPES = `interface Monitor {
  id: string;
  name: string;
  url: string;
  status: "active" | "degraded" | "down" | "paused";
  region: string;
  latency: number;
  uptime: number;
  lastChecked: string; // ISO date
  method: string;
  interval: number;
  tags: string[];
}`;

export const CODE_COLUMNS = `const columns: ColumnType<Monitor>[] = [
  { key: "name",        dataIndex: "name",        title: "Monitor",      width: 200, copy: true },
  { key: "status",      dataIndex: "status",      title: "Status",       width: 120 },
  { key: "region",      dataIndex: "region",      title: "Region",       width: 140 },
  { key: "latency",     dataIndex: "latency",     title: "Latency",      width: 160, filterType: "numberRange" },
  { key: "uptime",      dataIndex: "uptime",      title: "Uptime",       width: 100, align: "right", filterType: "numberRange" },
  { key: "method",      dataIndex: "method",      title: "Method",       width: 90 },
  { key: "interval",    dataIndex: "interval",    title: "Interval",     width: 90,  align: "right" },
  { key: "lastChecked", dataIndex: "lastChecked", title: "Last Checked", width: 130, filterType: "dateRange" },
  { key: "tags",        dataIndex: "tags",        title: "Tags",         width: 200, sortable: false },
];`;

/**
 * Builds a full, copy-pasteable snippet: imports + Monitor type + columns + a component.
 * `body` is the component body (already indented by two spaces).
 */
export function fullCode(body: string, opts?: { imports?: string; reactImports?: string; extra?: string }) {
  const lines = [
    opts?.reactImports ? `import { ${opts.reactImports} } from "react";` : null,
    opts?.imports ?? `import { BoltTable, type ColumnType } from "bolt-table";`,
    "",
    CODE_TYPES,
    "",
    CODE_COLUMNS,
    opts?.extra ? `\n${opts.extra}` : null,
    "",
    `export default function Example({ data }: { data: Monitor[] }) {`,
    body,
    `}`,
  ];
  return lines.filter((l) => l !== null).join("\n");
}
