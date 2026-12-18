import type { AICondition, AIOperation, AIResponse, ColumnType } from "bolt-table";

/**
 * A tiny rule-based stand-in for an LLM, so the AI demos run without an API key.
 * In a real app `onAIQuery` calls your server, which calls the model and returns the same `AIResponse` shape.
 *
 * Understands phrases like:
 *   "show down monitors", "latency over 200", "uptime below 99", "region eu-west-1",
 *   "sort by latency desc", "hide tags", "pin name", "highlight degraded", "go to page 2"
 */
export async function mockAIQuery<T>(query: string, ctx: { data: T[]; columns: ColumnType<T>[] }): Promise<AIResponse> {
  await new Promise((r) => setTimeout(r, 450));
  const q = query.toLowerCase().trim();
  const ops: AIOperation[] = [];
  const notes: string[] = [];

  const colKeys = ctx.columns.map((c) => c.key);
  const findColumn = (word: string) =>
    colKeys.find((k) => k.toLowerCase() === word) ??
    ctx.columns.find((c) => typeof c.title === "string" && c.title.toLowerCase() === word)?.key ??
    colKeys.find((k) => k.toLowerCase().startsWith(word));

  // Sorting: "sort by latency desc"
  const sort = q.match(/sort(?:ed)? by ([\w ]+?)(?: (asc|ascending|desc|descending|high(?:est)? first|low(?:est)? first))?$/);
  if (sort) {
    const col = findColumn(sort[1].trim());
    if (col) {
      const dir = sort[2] && /desc|high/.test(sort[2]) ? "desc" : "asc";
      ops.push({ type: "sort", column: col, direction: dir });
      notes.push(`sorted by ${col} (${dir})`);
    }
  }

  // Hide / show / pin columns
  for (const [re, type] of [
    [/hide (?:the )?([\w, ]+?)(?: columns?)?$/, "hideColumns"],
    [/show (?:the )?([\w, ]+?) columns?$/, "showColumns"],
  ] as const) {
    const m = q.match(re);
    if (m) {
      const cols = m[1].split(/,| and /).map((w) => findColumn(w.trim())).filter(Boolean) as string[];
      if (cols.length) {
        ops.push({ type, columns: cols });
        notes.push(`${type === "hideColumns" ? "hid" : "showed"} ${cols.join(", ")}`);
      }
    }
  }
  const pin = q.match(/pin (?:the )?(\w+)(?: column)?(?: to the)?(?: (left|right))?/);
  if (pin) {
    const col = findColumn(pin[1]);
    if (col) {
      ops.push({ type: "pinColumn", column: col, pinned: (pin[2] as "left" | "right") ?? "left" });
      notes.push(`pinned ${col}`);
    }
  }

  // Page
  const page = q.match(/page (\d+)/);
  if (page) {
    ops.push({ type: "setPage", page: Number(page[1]) });
    notes.push(`went to page ${page[1]}`);
  }

  // Conditions
  const conditions: AICondition[] = [];
  for (const status of ["active", "degraded", "down", "paused"]) {
    if (new RegExp(`\\b${status}\\b`).test(q) && colKeys.includes("status")) {
      conditions.push({ column: "status", op: "eq", value: status });
    }
  }
  const region = q.match(/\b([a-z]{2}-[a-z]+-\d)\b/);
  if (region && colKeys.includes("region")) conditions.push({ column: "region", op: "eq", value: region[1] });
  const cmp = /(\w+)\s*(?:is\s*)?(>=|<=|>|<|over|above|more than|greater than|under|below|less than)\s*(\d+(?:\.\d+)?)/g;
  for (const m of q.matchAll(cmp)) {
    const col = findColumn(m[1]);
    if (!col) continue;
    const op = /^(>|over|above|more than|greater than)$/.test(m[2]) ? "gt" : m[2] === ">=" ? "gte" : m[2] === "<=" ? "lte" : "lt";
    conditions.push({ column: col, op, value: Number(m[3]) });
  }

  if (conditions.length) {
    if (/\b(highlight|color|colour|mark)\b/.test(q)) {
      ops.push({
        type: "rowStyle",
        conditions,
        logic: /\bor\b/.test(q) ? "or" : "and",
        style: { backgroundColor: "rgba(239, 68, 68, 0.12)" },
      });
      notes.push("highlighted matching rows");
    } else {
      ops.push({ type: "filter", conditions, logic: /\bor\b/.test(q) ? "or" : "and" });
      notes.push(`filtered to ${conditions.map((c) => `${c.column} ${c.op} ${String(c.value)}`).join(/\bor\b/.test(q) ? " or " : " and ")}`);
    }
  }

  if (!ops.length) {
    return {
      operations: [],
      message: 'This demo uses a tiny offline parser. Try "down monitors", "latency over 300", "sort by uptime desc", "hide tags" or "highlight degraded".',
    };
  }
  const message = notes.join("; ");
  return { operations: ops, message: message.charAt(0).toUpperCase() + message.slice(1) + "." };
}

/** Offline "insights": a few aggregate facts computed locally. */
export async function mockAIInsights<T>(data: T[]): Promise<string> {
  await new Promise((r) => setTimeout(r, 350));
  const rows = data as unknown as Array<{ status?: string; latency?: number; uptime?: number }>;
  const down = rows.filter((r) => r.status === "down").length;
  const avgLatency = Math.round(rows.reduce((s, r) => s + (r.latency ?? 0), 0) / Math.max(1, rows.length));
  const worst = rows.reduce((m, r) => Math.min(m, r.uptime ?? 100), 100);
  return `${rows.length} monitors · ${down} down · average latency ${avgLatency}ms · lowest uptime ${worst.toFixed(2)}%.`;
}
