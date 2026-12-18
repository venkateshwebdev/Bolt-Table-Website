import type { ReactNode } from "react";
import { C, Callout, CodeBlock, DocSection, H3 } from "@/site/ui";

type Item = { title: string; body: ReactNode; action: ReactNode };

const BEHAVIOR: Item[] = [
  {
    title: "Server modes are inferred from callbacks",
    body: (
      <>
        <C>onSortChange</C> still switches sorting to the server, <C>onFilterChange</C> switches column filters to the
        server, and <C>pagination.total &gt; data.length</C> switches pagination to the server. Sort and filter
        inference log a development warning.
      </>
    ),
    action: (
      <>
        Set <C>sortMode</C>, <C>filterMode</C> and <C>paginationMode</C> explicitly. If you used <C>onSortChange</C>/
        <C>onFilterChange</C> only to observe a client-side table, pass <C>"client"</C>. Note that{" "}
        <C>filterMode="server"</C> also hands the global search to you via <C>onGlobalSearchChange</C>.
      </>
    ),
  },
  {
    title: "autoHeight is ignored",
    body: "The table fills a parent that has a height; otherwise it sizes to its rows (up to 10) and scrolls.",
    action: (
      <>
        Remove <C>autoHeight</C> and give the parent a height (fixed, or <C>flex: 1</C> with <C>min-height: 0</C>).
      </>
    ),
  },
  {
    title: "aiConfig → onAIQuery",
    body: "aiConfig still works but ships your API key to the browser and logs a development warning.",
    action: (
      <>
        Move the provider call into a server route and pass <C>onAIQuery</C>. See{" "}
        <a href="#docs-ai" className="underline underline-offset-2">AI mode</a>.
      </>
    ),
  },
  {
    title: "gripIcon → icons.gripVertical",
    body: "gripIcon still works (development warning).",
    action: <C>{"icons={{ gripVertical: <MyGrip /> }}"}</C>,
  },
  {
    title: "styles.pinnedBg / pinnedRowBg / rowHover / rowSelected → theme tokens",
    body: "These keep working; they now map onto theme tokens.",
    action: (
      <>
        Prefer <C>themeOverrides</C>: <C>pinnedColumnBg</C>, <C>pinnedRowBg</C>, <C>rowHoverBg</C>,{" "}
        <C>rowSelectedBg</C>/<C>rowSelectedHoverBg</C>. Use opaque colors for pinned backgrounds.
      </>
    ),
  },
  {
    title: "Clicking a header sorts",
    body: "Header click sorts (Shift+click adds to a multi-sort with multiSort); Enter/Space sort from the keyboard. Dragging a column starts after the pointer moves 4px.",
    action: (
      <>
        Set <C>sortable: false</C> on columns that must not sort. Buttons, inputs and links rendered inside a
        header title don't trigger sorting.
      </>
    ),
  },
  {
    title: "Double-click edits",
    body: "Editable cells open their editor on double-click (previously only from the context menu).",
    action: (
      <>
        If you used <C>onRowClick</C> double-clicks for something else, check for conflicts. Columns with{" "}
        <C>render</C> are never editable.
      </>
    ),
  },
  {
    title: "Range filters apply on Enter / Apply",
    body: "Number and date range filters no longer apply on every keystroke (0.3.1).",
    action: "Nothing to change; tell users to press Enter or Apply if your docs mention live filtering.",
  },
  {
    title: "Global search skips hidden columns",
    body: "Search only matches visible columns, and now includes columns that only have a key (0.3.1).",
    action: "If users must find rows by a hidden value, keep that column visible or search on the server.",
  },
  {
    title: "Column virtualization above 30 columns",
    body: "Tables with more than 30 visible columns render only the cells in view (0.3.1), except with enableDynamicRowHeight.",
    action: (
      <>
        If you measure or query off-screen cells in the DOM, pass <C>enableColumnVirtualization={"{false}"}</C>.
      </>
    ),
  },
  {
    title: "Rows can't be dragged while sorted",
    body: "With a sort active, row grips disappear (0.3.1).",
    action: "Clear the sort before reordering; nothing to change in code.",
  },
  {
    title: "Fixed pagination values are starting values",
    body: (
      <>
        A fixed <C>pagination.current</C>/<C>pageSize</C> no longer freezes the page buttons and size dropdown; the
        user's choice applies until the prop changes (0.3.1). When the current page stops existing, the table moves to
        the last page and calls <C>onPaginationChange</C>.
      </>
    ),
    action: "If you relied on a frozen page, control it from onPaginationChange.",
  },
  {
    title: "Sorting, filtering and aggregations read dataIndex",
    body: "They used the column key before 0.3. Columns whose key differs from the property name now sort/filter the property they display.",
    action: "Check columns with key ≠ dataIndex, and custom server parameters built from filter keys (onFilterChange is still keyed by column key).",
  },
  {
    title: "Pagination follows filters; no auto-pagination with onEndReached",
    body: "The total and page count follow filters and search. Pagination no longer turns on automatically when onEndReached is set.",
    action: (
      <>
        Infinite-scroll tables that also want pages must pass <C>pagination</C>.
      </>
    ),
  },
  {
    title: "showTotal output is rendered as-is",
    body: "It was wrapped in \"Showing … of N items\".",
    action: "Return the full text from showTotal.",
  },
  {
    title: "Select all acts on the visible rows",
    body: "It selects rows visible after filtering (all pages), skips disabled rows and keeps selections that are filtered out. selectedRows include rows from every page.",
    action: "Review onSelectAll handlers that assumed the current page.",
  },
  {
    title: "onRowReorder indices refer to data",
    body: "fromIndex/toIndex are positions in your data array, even when filtered or paginated.",
    action: "Use a plain array move; remove any index translation you added.",
  },
];

const VISIBLE: [string, string][] = [
  ["Pinned columns, header and pinned rows are opaque", "A divider marks the edge of pinned columns; header separators are inset."],
  ["Header titles line up with cell content", "The drag grip sits in its own space before the title (faint, stronger on hover); right/center-aligned headers line up with their cells."],
  ["Sort icons read A → Z / Z → A", "Larger icons; the menu says \"Sort A → Z\" / \"Sort Z → A\" (locale sortAscending/sortDescending)."],
  ["Booleans, Dates and objects render as text", "Instead of blank cells or a crash."],
  ["The AI Chart button needs onAIChart", "The suggestions dropdown and session-only search history were removed."],
];

export function MigrationDoc() {
  return (
    <DocSection id="docs-migration" title="Upgrading to 0.3" isNew>
      <p>
        <strong className="text-foreground">No configuration changes are required</strong> to move from 0.1 or 0.2 to
        0.3.x: every prop still exists, deprecated ones keep working until 1.0, and TypeScript types only got looser (
        <C>BoltTable&lt;T&gt;</C> now accepts interfaces). What changed is behavior. Go through the list below and
        apply what's relevant.
      </p>
      <CodeBlock>{`npm install bolt-table@^0.3.1 @tanstack/react-virtual`}</CodeBlock>
      <H3>Quick checklist</H3>
      <CodeBlock>{`<BoltTable
- autoHeight
+ // give the parent a height instead
  onSortChange={…}
+ sortMode="server"          // or "client"
  onFilterChange={…}
+ filterMode="server"        // or "client"
+ paginationMode="server"    // when data is one page
- gripIcon={<Grip />}
+ icons={{ gripVertical: <Grip /> }}
- styles={{ pinnedBg: "#f8f8f8", rowHover: { backgroundColor: "#eef" } }}
+ themeOverrides={{ pinnedColumnBg: "#f8f8f8", rowHoverBg: "#eef" }}
- aiConfig={{ provider: "openai", apiKey: "sk-…" }}
+ onAIQuery={(query, ctx) => fetch("/api/table-ai", …).then((r) => r.json())}
/>`}</CodeBlock>
      <H3>Behavior changes</H3>
      <div className="rounded-lg border divide-y">
        {BEHAVIOR.map((item) => (
          <div key={item.title} className="p-3 space-y-1">
            <div className="text-sm font-medium">{item.title}</div>
            <div className="text-xs text-muted-foreground leading-relaxed [&_code]:text-foreground">{item.body}</div>
            <div className="text-xs leading-relaxed [&_code]:text-foreground">
              <span className="font-medium text-emerald-600 dark:text-emerald-400">What to do: </span>
              <span className="text-muted-foreground">{item.action}</span>
            </div>
          </div>
        ))}
      </div>
      <H3>Visible changes</H3>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        {VISIBLE.map(([title, body]) => (
          <li key={title}>
            <strong className="text-foreground">{title}.</strong> {body}
          </li>
        ))}
      </ul>
      <Callout type="tip" title="Theming instead of overrides">
        If you used <C>!important</C> rules or deep selectors to restyle 0.1/0.2, try removing them: built-in styles now
        have zero specificity and every color is a <C>--bt-*</C> variable. See{" "}
        <a href="#docs-theming" className="underline underline-offset-2">Theming</a>.
      </Callout>
    </DocSection>
  );
}

const CHANGELOG: { version: string; groups: [string, string[]][] }[] = [
  {
    version: "0.3.1",
    groups: [
      [
        "Performance",
        [
          "Scrolling re-renders only rows entering the viewport; per-frame work on a 60 × 20k table at 4× CPU slowdown dropped from ~32 ms to ~11 ms, with no missed frames; jump-scrolling ~5× cheaper.",
          "Memoized rows and cells; column widths and viewport width via CSS variables; static cell styles moved to the scoped stylesheet.",
          "Column virtualization on automatically above 30 visible columns (behavior).",
          "Faster sorting (distinct values ranked once), deferred and incremental global search, pipeline stages re-run only when their inputs change.",
          "Inline styles/classNames/locale objects no longer re-render rows; lazyLoad cells load once per row object.",
        ],
      ],
      [
        "Fixes",
        [
          "Menus receive focus when they open (arrow keys, Home/End, Tab).",
          "Fixed pagination.current/pageSize no longer freeze the controls (behavior); the table settles on the last page when the current page disappears.",
          "Tree data: search, filters, filter builder and sorting apply to every level; callbacks receive your original rows; toggle stays in the first column with column virtualization.",
          "Rows can't be dragged while sorted (behavior); pinned rows have no grip; onRowReorder handles null entries.",
          "Dynamic row heights estimate unmeasured rows at the average height (accurate scrollbar, End key works).",
          "columnPersistence survives late columns, malformed values and storageKey switches.",
          "Filter builder focus and Escape handling; IME composition no longer submits filters or AI queries.",
          "Nested tables are isolated from the outer table's handlers.",
          "onEndReached fires when filtering leaves too few rows; grouping 100k+ rows no longer overflows the stack.",
          "Row-level conditional formatting with columns tests those columns; defaultExpandAllRows covers rows loaded later.",
          "Sorts/filters on removed columns are dropped and reported; duplicate row keys get a __dupN suffix and a warning.",
          "Editing: select editors don't overwrite unmatched values, columns without dataIndex are editable, date editors keep Date/timestamp types.",
          "Copy uses the displayed text; master-detail closes when its row is removed; group-level hidden/pinned apply to leaves.",
          "Hidden pinned columns can be shown again; Ctrl+click and long-press on a header don't sort; resizing the stretched last column starts at its rendered width.",
          "SSR: the scoped stylesheet is no longer HTML-escaped by React 18's server renderer.",
          "Accessibility: header rows have role=\"row\"; aria-rowindex/rowcount account for pages, pinned rows and server totals.",
          "Opaque fallbacks for browsers without color-mix(); reduced motion covers toolbar/AI transitions and spinners.",
        ],
      ],
      [
        "AI",
        [
          "AI sorts go through the table's sort; late responses are ignored; filter + setPage lands on the right page.",
          "AI styles may only use color/gradient functions (no url(), image-set(), escapes or quotes).",
          "gt/lt don't treat empty values as 0 and compare dates; system prompt rebuilt on column changes; saved filters store their query; chart errors shown; AI errors localizable.",
        ],
      ],
      [
        "Look & behavior",
        [
          "Column grip in its own space before the title (visible).",
          "Sort icons A → Z / Z → A, larger; menu labels updated (visible).",
          "Range filters apply with Enter or Apply (behavior).",
          "Global search skips hidden columns and includes key-only columns (behavior).",
        ],
      ],
    ],
  },
  {
    version: "0.3.0",
    groups: [
      [
        "Rendering",
        [
          "Row-by-row body sharing the header's column template; pinned cells are sticky. Fixes group headers, pinned rows with column virtualization, expanded panels with dynamic heights and screen-reader structure.",
          "Header titles align with cells; opaque pinned columns/header/rows with a pinned-edge divider; inset header separators (visible).",
          "Multi-level column groups; new align / headerAlign; long titles truncate.",
          "Booleans, Dates and objects render as text (visible). Menus stay in the viewport and support keyboard navigation.",
        ],
      ],
      [
        "Behavior",
        [
          "Header click sorts, Shift+click multi-sorts, Enter/Space from the keyboard; 4px drag threshold (visible).",
          "Double-click to edit (visible).",
          "Sorting, filtering, conditional formatting and aggregations read dataIndex.",
          "Pagination follows filters/search (visible); showTotal rendered as-is; no auto-pagination with onEndReached; onEndReached fires when rows don't fill the viewport.",
          "Expand column whenever expandable is set; showExpandIcon and expandIcon work; numeric row keys work everywhere.",
          "Grouping and tree expand/collapse fixes; groupHeaderRender and onGroupToggle work uncontrolled.",
          "Select all acts on visible rows, skips disabled rows (visible); selectedRows include every page; onRowReorder indices refer to data.",
          "Column prop changes always apply; defaultHidden/defaultPinned implemented; added columns keep the user's order.",
          "Callbacks fire once under StrictMode; resize and drag use pointer events; no listener leaks; hydration-safe.",
        ],
      ],
      [
        "Theming & new options",
        [
          "themeOverrides and BoltTableTheme tokens; every color is a CSS variable; accentColor accepts any CSS color.",
          "Styles scoped per table; menus inherit theme and font; legacy styles color keys map onto tokens; classNames.row/styles.row apply.",
          "sortMode, filterMode, paginationMode; locale for every string.",
        ],
      ],
      [
        "AI",
        [
          "aiConfig deprecated in favor of onAIQuery (development warning).",
          "AI styles restricted to safe properties; malformed operations dropped.",
          "Chart button only with onAIChart; suggestions dropdown and session history removed (visible).",
        ],
      ],
      [
        "Deprecated (removal planned for 1.0)",
        ["gripIcon → icons.gripVertical", "autoHeight (ignored)", "aiConfig → onAIQuery"],
      ],
      [
        "Tooling",
        [
          "\"use client\" preserved in the build.",
          "Exports BoltTableProps, BoltTableTheme, BoltTableThemeOverrides, BoltTableLocale, DataMode, lightTheme, darkTheme, defaultLocale.",
          "BoltTable<T> accepts interface row types.",
        ],
      ],
    ],
  },
];

export function ChangelogDoc() {
  return (
    <DocSection id="docs-changelog" title="Changelog">
      <p>
        Condensed from the package's <C>CHANGELOG.md</C>. "Behavior" and "visible" mark changes that affect existing
        tables; see the <a href="#docs-migration" className="underline underline-offset-2">upgrade guide</a> for what to
        do about them.
      </p>
      {CHANGELOG.map((release) => (
        <div key={release.version} className="space-y-3">
          <H3>{release.version}</H3>
          {release.groups.map(([title, items]) => (
            <div key={title} className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</div>
              <ul className="list-disc pl-5 space-y-0.5 text-xs text-muted-foreground leading-relaxed">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </DocSection>
  );
}
