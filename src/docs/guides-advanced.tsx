import { C, Callout, CodeBlock, DocSection, H3, PropTable } from "@/site/ui";

export function AIDoc() {
  return (
    <DocSection id="docs-ai" title="AI mode">
      <p>
        <C>aiMode</C> adds an <strong>Ask AI</strong> button to the toolbar. Users type a request ("show overdue
        invoices over $1,000 and highlight them red"); your <C>onAIQuery</C> handler sends it to your server, which asks
        an LLM and returns an <C>AIResponse</C>: a list of operations the table applies, plus a message shown in the AI
        bar. The table never talks to the model itself, so your API key stays on the server.
      </p>
      <H3>Client</H3>
      <CodeBlock>{`"use client";

import { BoltTable, type AIResponse, type ColumnType } from "bolt-table";

async function askTable(
  query: string,
  { data, columns }: { data: Order[]; columns: ColumnType<Order>[] },
): Promise<AIResponse> {
  const res = await fetch("/api/table-ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      // Columns contain functions and React nodes: send a plain schema.
      columns: columns.map((c) => ({
        key: c.key,
        dataIndex: c.dataIndex ?? c.key,
        title: typeof c.title === "string" ? c.title : c.key,
        hidden: !!c.hidden,
      })),
      sample: data.slice(0, 20),
      rowCount: data.length,
    }),
  });
  if (!res.ok) throw new Error("The assistant is unavailable right now."); // shown in the AI bar
  return res.json();
}

export function OrdersTable({ orders }: { orders: Order[] }) {
  return (
    <BoltTable<Order>
      columns={columns}
      data={orders}
      rowKey="id"
      aiMode
      onAIQuery={askTable}
      onAIResponse={(response) => track("ai_query", { ops: response.operations.length })}
    />
  );
}`}</CodeBlock>
      <p>
        <C>data</C> is the full <C>data</C> prop; <C>columns</C> are the leaf columns with their current width, order,
        pinning and visibility. Send only what the model needs — a schema and a sample is usually enough, since filters
        are evaluated by the table on every row.
      </p>
      <H3>Server (Next.js route handler)</H3>
      <CodeBlock>{`// app/api/table-ai/route.ts
import Anthropic from "@anthropic-ai/sdk";
import type { AIResponse } from "bolt-table";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the server environment

interface Body {
  query: string;
  columns: { key: string; dataIndex: string; title: string; hidden: boolean }[];
  sample: Record<string, unknown>[];
  rowCount: number;
}

const INSTRUCTIONS = [
  "You control a data table. Reply with JSON only: {\\"operations\\": [...], \\"message\\": \\"short summary\\"}.",
  "Operations (combine freely):",
  '- {"type":"filter","conditions":[{"column":"<dataIndex>","op":"<op>","value":<v>}],"logic":"and"|"or"}',
  '- {"type":"sort","column":"<dataIndex>","direction":"asc"|"desc"}',
  '- {"type":"rowStyle","conditions":[...],"logic":"and"|"or","style":{"backgroundColor":"rgba(...)"}}',
  '- {"type":"cellStyle","column":"<dataIndex>","conditions":[...],"style":{"color":"..."}}',
  '- {"type":"hideColumns"|"showColumns","columns":["<key>"]}',
  '- {"type":"resizeColumn","column":"<key>","width":<40-800>}',
  '- {"type":"reorderColumns","order":["<key>", ...]}',
  '- {"type":"pinColumn","column":"<key>","pinned":"left"|"right"|false}',
  '- {"type":"setPage","page":<number>}',
  "Condition ops: eq, neq, gt, gte, lt, lte, contains, notContains, startsWith, endsWith, in, notIn.",
  "Styles: only colors, font weight/style, text decoration, opacity, borders. Use semi-transparent rgba backgrounds.",
].join("\\n");

export async function POST(req: Request) {
  // Authenticate and rate-limit here: this endpoint spends your API credits.
  const { query, columns, sample, rowCount }: Body = await req.json();
  if (typeof query !== "string" || !query.trim() || query.length > 500) {
    return Response.json({ error: "Invalid query" }, { status: 400 });
  }

  const response = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4096,
    system: [
      INSTRUCTIONS,
      "Columns (key | dataIndex | title):",
      ...columns.map((c) => c.key + " | " + c.dataIndex + " | " + c.title + (c.hidden ? " (hidden)" : "")),
      "Sample rows (" + sample.length + " of " + rowCount + "): " + JSON.stringify(sample),
    ].join("\\n"),
    messages: [{ role: "user", content: query }],
  });

  if (response.stop_reason === "refusal") {
    const declined: AIResponse = { operations: [], message: "The assistant declined this request." };
    return Response.json(declined);
  }

  const text = response.content.map((block) => (block.type === "text" ? block.text : "")).join("");
  try {
    const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const result: AIResponse = {
      operations: Array.isArray(parsed.operations) ? parsed.operations : [],
      message: typeof parsed.message === "string" ? parsed.message : "",
    };
    return Response.json(result);
  } catch {
    return Response.json({ error: "Unreadable model output" }, { status: 502 });
  }
}`}</CodeBlock>
      <p>
        Any provider works — the table only needs the <C>AIResponse</C> shape. To have the model's output validated
        against a schema instead of parsing free text, use your provider's structured-output feature.
      </p>
      <H3>Operations</H3>
      <PropTable
        rows={[
          { name: "filter", type: "{ conditions, logic? }", description: "Keeps rows matching all (and) or any (or) conditions. Combines with search and column filters; resets to page 1." },
          { name: "sort", type: "{ column, direction }", description: "Goes through the table's own sort: the header shows it, a header click replaces it, clearing the AI undoes it." },
          { name: "rowStyle", type: "{ conditions, logic?, style }", description: "Inline style on matching rows." },
          { name: "cellStyle", type: "{ column, conditions, logic?, style }", description: "Inline style on one column's cells in matching rows." },
          { name: "hideColumns / showColumns", type: "{ columns: string[] }", description: "Like the column picker." },
          { name: "resizeColumn", type: "{ column, width }", description: "Width clamped to 40–800px." },
          { name: "reorderColumns", type: "{ order: string[] }", description: "Full or partial order of column keys; unlisted columns are slotted back next to their original neighbors." },
          { name: "pinColumn", type: '{ column, pinned: "left" | "right" | false }', description: "Pins or unpins." },
          { name: "setPage", type: "{ page }", description: "Applied after a filter in the same response, so it lands on that page of the filtered rows." },
        ]}
      />
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          Conditions read the row property named by <C>column</C>, so use the <C>dataIndex</C>. Column operations
          accept the column <C>key</C> (or its <C>dataIndex</C>).
        </li>
        <li>
          Operators: <C>eq</C>, <C>neq</C> (loose equality; dates compare to date strings), <C>gt</C>, <C>gte</C>,{" "}
          <C>lt</C>, <C>lte</C> (numbers, numeric strings and dates; empty values never match), <C>contains</C>,{" "}
          <C>notContains</C>, <C>startsWith</C>, <C>endsWith</C> (case-insensitive), <C>in</C>, <C>notIn</C> (value is
          an array).
        </li>
        <li>
          Each response replaces the previous AI filter and styles. <strong>Clear</strong> (or closing the bar) removes
          the AI filter, styles and sort; column changes (hide, resize, reorder, pin) stay, like user changes, and fire
          the usual column callbacks.
        </li>
        <li>A response that arrives after the bar was closed or cleared is ignored.</li>
        <li>
          <strong>Save Filter</strong> stores the query and its operations in <C>localStorage</C>; applying a saved
          filter replays the operations without calling your handler.
        </li>
      </ul>
      <Callout type="info" title="Safety">
        Model output is sanitized before it touches the page: unknown or malformed operations are dropped, and styles
        are limited to <C>color</C>, <C>background(Color)</C>, <C>fontWeight</C>, <C>fontStyle</C>,{" "}
        <C>textDecoration</C>, <C>opacity</C>, <C>border*</C>, <C>borderColor</C> and <C>outline</C>. Values longer than
        120 characters, quotes, backslashes/CSS escapes and any function other than color and gradient functions (
        <C>rgb()</C>, <C>hsl()</C>, <C>oklch()</C>, <C>color-mix()</C>, <C>linear-gradient()</C>, <C>var()</C>,{" "}
        <C>calc()</C>…) are rejected — so no <C>url()</C> or <C>image-set()</C> requests. Still validate and
        authenticate on your server.
      </Callout>
      <H3>Insights and charts</H3>
      <p>
        <C>onAIInsights(data, columns) =&gt; Promise&lt;string&gt;</C> adds an <strong>Insights</strong> button whose
        text result is shown in a panel. <C>onAIChart(data, columns) =&gt; Promise&lt;ReactNode&gt;</C> adds a{" "}
        <strong>Chart</strong> button and renders whatever node you return (e.g. a chart built from data your server
        summarized). Each button only appears when its handler is provided.
      </p>
      <p>
        <C>aiPlaceholder</C> and <C>aiButtonLabel</C> change the bar's placeholder and the button label;{" "}
        <C>classNames.aiBar</C>/<C>styles.aiBar</C> style the bar. With <C>hideGlobalSearch</C>,{" "}
        <C>showColumnSettings={"{false}"}</C> and no other toolbar content, the AI input is shown permanently in place of
        the toolbar.
      </p>
      <H3>Why aiConfig is deprecated</H3>
      <p>
        <C>aiConfig</C> (<C>{"{ provider, apiKey, model, … }"}</C>) calls OpenAI or Anthropic directly from the browser,
        which ships your API key to every visitor — anyone can read it from the network tab and spend your credits. It
        still works (and logs a development warning) until 1.0. Move the call into a server route and pass{" "}
        <C>onAIQuery</C>; when both are set, <C>onAIQuery</C> is used. Without <C>onAIInsights</C>, the Insights button
        also falls back to <C>aiConfig</C>.
      </p>
    </DocSection>
  );
}

export function PerformanceDoc() {
  return (
    <DocSection id="docs-performance" title="Performance">
      <p>
        Only the rows in view (plus a small overscan) are in the DOM. In 0.3.1, scrolling re-renders only the rows
        entering the viewport — never the headers, toolbar, footer or status bar — and rows that stay in view don't
        re-render at all.
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        {[
          ["~32 ms → ~11 ms", "Work per scroll frame, 60 columns × 20k rows, 4× CPU slowdown"],
          ["~1 in 3 → none", "Missed frames while scrolling, same table"],
          ["~5× cheaper", "Jump-scrolling (scrollbar drag)"],
        ].map(([value, label]) => (
          <div key={value} className="rounded-lg border p-3">
            <div className="text-lg font-semibold">{value}</div>
            <div className="text-xs text-muted-foreground">{label}</div>
          </div>
        ))}
      </div>
      <H3>What the table does for you</H3>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          Rows and cells are memoized: selecting, expanding or editing a row, or scrolling horizontally, re-renders only
          the cells that changed.
        </li>
        <li>
          Column widths and the viewport width reach rows through CSS variables, so resizing a column or the window
          doesn't re-render rows. Static cell styles live in the scoped stylesheet instead of inline styles.
        </li>
        <li>
          <strong className="text-foreground">Column virtualization</strong> turns on automatically above 30 visible
          columns: only cells of columns in view render (headers always render). It stays off with{" "}
          <C>enableDynamicRowHeight</C>, since row heights would change as columns scroll in. Force it with{" "}
          <C>enableColumnVirtualization</C> or opt out with <C>enableColumnVirtualization={"{false}"}</C>.
        </li>
        <li>
          Search, filtering, sorting and grouping only re-run when something they read changes — not when an inline{" "}
          <C>columns</C> array or <C>rowGrouping</C>/<C>treeData</C> object is recreated. Sorting ranks each distinct
          value once (about 2× faster on columns with repeated values).
        </li>
        <li>Global search is deferred while typing and narrows incrementally as the query grows.</li>
        <li>
          Inline <C>styles</C>, <C>classNames</C> and <C>locale</C> objects are compared by content. <C>lazyLoad</C>{" "}
          cells load once per row object.
        </li>
      </ul>
      <H3>What you should do</H3>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          <strong className="text-foreground">Keep <C>data</C> referentially stable</strong> (state, <C>useMemo</C> or a
          module constant). A new array re-runs search, filtering and sorting. Update rows immutably — replace the
          changed row object, keep the others.
        </li>
        <li>
          <strong className="text-foreground">Give rows a stable, unique <C>rowKey</C></strong>. Without one, rows are
          keyed by position, so selection, expansion and memoization follow the index instead of the row. Duplicate
          keys get a <C>__dupN</C> suffix and a development warning.
        </li>
        <li>
          A new <C>columns</C> array is cheap, but keep functions passed inside config objects stable where you can (
          <C>expandedRowRender</C>, <C>getCheckboxProps</C>, <C>rowClassName</C>, <C>rowStyle</C>,{" "}
          <C>conditionalFormatting</C>, function-valued <C>locale</C> entries): define them at module scope or with{" "}
          <C>useCallback</C>/<C>useMemo</C>, otherwise visible rows re-render on every parent render.
        </li>
        <li>Keep <C>render</C> functions cheap; they run for every visible cell.</li>
        <li>
          <C>enableDynamicRowHeight</C> measures every rendered row and disables automatic column virtualization. Use it
          when you need wrapping text; prefer a fixed <C>rowHeight</C> for very large or wide tables. Unmeasured rows
          are estimated at the average measured height, so the scrollbar stays accurate.
        </li>
      </ul>
      <Callout type="tip">
        Pagination isn't needed for speed — a virtualized table with 100k rows scrolls fine. Use{" "}
        <C>pagination={"{false}"}</C> if pages don't help your users.
      </Callout>
    </DocSection>
  );
}

export function AccessibilityDoc() {
  return (
    <DocSection id="docs-accessibility" title="Accessibility & keyboard">
      <H3>Semantics</H3>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          The grid has <C>role="grid"</C> with <C>aria-rowcount</C> and <C>aria-colcount</C> describing the whole table
          — all pages, pinned rows and the server <C>total</C> — plus <C>aria-multiselectable</C> for checkbox selection
          and <C>aria-busy</C> while loading.
        </li>
        <li>
          Header cells (<C>role="columnheader"</C>) are grouped in one <C>role="row"</C> per header level, with{" "}
          <C>aria-colindex</C>, <C>aria-colspan</C> for groups and <C>aria-sort</C> on sorted columns.
        </li>
        <li>
          Body rows have <C>aria-rowindex</C> (accounting for the page offset and pinned rows), <C>aria-selected</C>{" "}
          when selection is on, and <C>aria-level</C>/<C>aria-expanded</C> for tree and expandable rows. Cells are{" "}
          <C>role="gridcell"</C> with <C>aria-colindex</C>.
        </li>
        <li>
          Checkboxes, expand toggles, resize handles, pagination buttons and AI controls have labels from{" "}
          <C>locale</C>. The pagination footer is a labelled <C>nav</C> with <C>aria-current</C> on the active page; the
          status bar is a <C>role="status"</C> region.
        </li>
      </ul>
      <H3>Keyboard</H3>
      <PropTable
        rows={[
          { name: "Tab", type: "anywhere", description: "Moves through headers, the scroll area, toolbar, checkboxes, toggles and pagination." },
          { name: "Enter / Space", type: "header", description: "Sorts (A → Z, Z → A, off). Shift+Enter adds to a multi-sort when multiSort is on." },
          { name: "Shift+F10 / Menu key", type: "header", description: "Opens the header menu." },
          { name: "↑ ↓ Home End", type: "menu", description: "Move between menu items (menus take focus when they open)." },
          { name: "Tab / Escape", type: "menu", description: "Close the menu and return focus to where it was." },
          { name: "Arrows, PgUp/PgDn, Home/End", type: "scroll area", description: "Scroll the focused table body." },
          { name: "Enter / Escape", type: "editor", description: "Commit / cancel a cell edit." },
          { name: "Enter", type: "filter inputs", description: "Applies a text or range filter (not during IME composition)." },
          { name: "Escape", type: "search, filter builder, AI bar", description: "Clears the search; closes the filter builder (when focused inside it) or the AI bar." },
        ]}
      />
      <Callout type="info">
        There is no cell-by-cell arrow-key focus model; arrow keys scroll the body. Interactive content you render in
        cells (links, buttons) is reachable with Tab.
      </Callout>
      <H3>Motion and touch</H3>
      <p>
        With <C>prefers-reduced-motion: reduce</C>, skeleton pulses, menu, drawer, toolbar and AI-bar transitions,
        chevrons and spinners stop animating. On touch devices a 500ms long-press opens header and cell menus, and
        column resize and drag use pointer events (touch and pen work).
      </p>
    </DocSection>
  );
}
