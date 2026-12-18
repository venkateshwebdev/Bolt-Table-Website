import { C, Callout, CodeBlock, DocSection, H3, PropTable, type PropRow } from "@/site/ui";

export function ToolbarDoc() {
  return (
    <DocSection id="docs-toolbar" title="Toolbar & status bar">
      <p>
        The toolbar above the grid holds, in order: the global search, your <C>toolbarContent</C>, the column picker,
        the filter-builder button (<C>enableFilterBuilder</C>), the AI buttons (<C>aiMode</C>) and{" "}
        <C>toolbarRight</C>. It is shown whenever one of those is present — to remove it entirely, pass{" "}
        <C>hideGlobalSearch</C> and <C>showColumnSettings={"{false}"}</C> and none of the others.
      </p>
      <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  toolbarContent={<Button onClick={exportCsv}>Export</Button>}
  toolbarRight={<span>{data.length} users</span>}
  columnSettingsLabel="View"
/>`}</CodeBlock>
      <H3>Status bar</H3>
      <p>
        <C>showStatusBar</C> adds a footer line with the row count ("120 of 500 rows" while filtered), the selection
        count and the number of active filters and sorted columns. <C>statusBarContent</C> replaces its content:
      </p>
      <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  showStatusBar
  statusBarContent={({ totalRows, filteredRows, selectedRows, currentPage, pageSize }) => (
    <span>
      {filteredRows}/{totalRows} rows · {selectedRows} selected · page {currentPage} ({pageSize}/page)
    </span>
  )}
/>`}</CodeBlock>
      <p>
        <C>totalRows</C> is <C>data.length</C>; <C>filteredRows</C> counts rows left after search, filters and AI
        filters (visible tree rows included, group headers excluded). Style with <C>classNames.toolbar</C>,{" "}
        <C>classNames.searchInput</C>, <C>classNames.statusBar</C> and their <C>styles</C> counterparts.
      </p>
    </DocSection>
  );
}

export function PersistenceDoc() {
  return (
    <DocSection id="docs-persistence" title="Column persistence">
      <p>
        <C>columnPersistence</C> saves the user's column order, widths, visibility and pinning to{" "}
        <C>localStorage</C> and restores them before the first paint.
      </p>
      <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  columnPersistence={{
    storageKey: "orders-table", // saved under localStorage["bt_orders-table"]
    persistWidths: true,        // all four default to true
    persistOrder: true,
    persistVisibility: true,
    persistPinned: false,
  }}
/>`}</CodeBlock>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          Saved state is read only on the client, after mount, so server rendering is unaffected.
        </li>
        <li>
          Columns that arrive after mount (e.g. loaded from an API) pick up their saved values, and entries for columns
          that aren't there yet are kept. Malformed saved values are ignored.
        </li>
        <li>
          Saved values behave like user choices: if your column's <C>width</C>, <C>hidden</C> or <C>pinned</C> prop
          later changes, your new value wins.
        </li>
        <li>
          Switching <C>storageKey</C> loads that key's layout from scratch — handy for multiple saved views.
        </li>
        <li>
          With <C>aiMode</C>, saved AI filters are stored under <C>bt-ai-filters-&lt;storageKey&gt;</C> (without
          persistence, a shared <C>bt-ai-filters</C> key).
        </li>
      </ul>
      <CodeBlock>{`// "Reset layout": clear the saved entry and remount the table
localStorage.removeItem("bt_orders-table");
setTableKey((k) => k + 1); // <BoltTable key={tableKey} … />`}</CodeBlock>
    </DocSection>
  );
}

const TOKENS: PropRow[] = [
  { name: "accent", type: "--bt-accent", default: "#1890ff", description: "Primary interactive color. Most tokens below derive from it. accentColor sets it." },
  { name: "accentContrast", type: "--bt-accent-contrast", default: "#ffffff", description: "Text/icons on top of accent (checkmarks, primary buttons)." },
  { name: "background", type: "--bt-background", default: "#ffffff · dark #0f0f0f", description: "Table background. Opaque surfaces (header, pinned columns, footer) are mixed from it." },
  { name: "text", type: "--bt-text", default: "#1a1a2e · dark #e0e0e0", description: "Body text." },
  { name: "textMuted", type: "--bt-text-muted", default: "GrayText", description: "Secondary text, icons, placeholders." },
  { name: "border", type: "--bt-border", default: "rgba(128,128,128,0.2)", description: "Grid lines, separators, control borders." },
  { name: "danger", type: "--bt-danger", default: "#ef4444", description: "Destructive menu items." },
  { name: "focusRing", type: "--bt-focus-ring", default: "accent 60%", description: "Keyboard focus outline." },
  { name: "headerBg", type: "--bt-header-bg", default: "background + 6% gray", description: "Header cells (opaque)." },
  { name: "headerText", type: "--bt-header-text", default: "var(--bt-text)", description: "Header text." },
  { name: "sortIcon", type: "--bt-sort-icon", default: "accent", description: "Active sort indicator." },
  { name: "filterIcon", type: "--bt-filter-icon", default: "accent", description: "Active filter indicator." },
  { name: "rowHoverBg", type: "--bt-row-hover-bg", default: "rgba(128,128,128,0.1)", description: "Hovered row tint." },
  { name: "rowSelectedBg", type: "--bt-row-selected-bg", default: "accent 8%", description: "Selected row tint." },
  { name: "rowSelectedHoverBg", type: "--bt-row-selected-hover-bg", default: "accent 14%", description: "Hovered selected row." },
  { name: "pinnedColumnBg", type: "--bt-pinned-column-bg", default: "background + 6% gray", description: "Pinned (sticky) columns. Must be opaque." },
  { name: "pinnedRowBg", type: "--bt-pinned-row-bg", default: "var(--bt-background)", description: "Pinned (sticky) rows. Must be opaque." },
  { name: "groupHeaderBg", type: "--bt-group-header-bg", default: "background + 4% accent", description: "Row-group header rows." },
  { name: "expandedRowBg", type: "--bt-expanded-row-bg", default: "background + 4% gray", description: "Expanded row panels." },
  { name: "checkboxBorder", type: "--bt-checkbox-border", default: "rgba(128,128,128,0.45)", description: "Unchecked checkbox/radio border." },
  { name: "checkboxCheckedBg", type: "--bt-checkbox-checked-bg", default: "accent", description: "Checked checkbox fill / radio dot." },
  { name: "checkboxCheckmark", type: "--bt-checkbox-checkmark", default: "accentContrast", description: "Checkmark." },
  { name: "resizeLine", type: "--bt-resize-line", default: "accent", description: "Column resize handle and guide." },
  { name: "dragIndicator", type: "--bt-drag-indicator", default: "accent", description: "Drop indicator for column/row drag." },
  { name: "menuBg", type: "--bt-menu-bg", default: "rgba(255,255,255,0.95) · dark rgba(28,28,30,0.92)", description: "Menus and popovers (blurred backdrop)." },
  { name: "menuText", type: "--bt-menu-text", default: "var(--bt-text)", description: "Menu text." },
  { name: "menuHoverBg", type: "--bt-menu-hover-bg", default: "rgba(128,128,128,0.15)", description: "Hovered/focused menu item and button hover." },
  { name: "menuBorder", type: "--bt-menu-border", default: "var(--bt-border)", description: "Menu border." },
  { name: "menuShadow", type: "--bt-menu-shadow", default: "0 8px 24px rgba(0,0,0,.12) · dark .5", description: "Menu box-shadow." },
  { name: "inputBg", type: "--bt-input-bg", default: "transparent", description: "Search, filter and editor inputs." },
  { name: "footerBg", type: "--bt-footer-bg", default: "background + 6% gray", description: "Pagination footer." },
  { name: "paginationActive", type: "--bt-pagination-active", default: "accent", description: "Current page number." },
  { name: "scrollbarThumb", type: "--bt-scrollbar-thumb", default: "rgba(128,128,128,0.3)", description: "Scrollbar thumb." },
  { name: "shimmer", type: "--bt-shimmer", default: "rgba(100,116,139,0.15)", description: "Loading skeletons." },
  { name: "radius", type: "--bt-radius", default: "4px", description: "Control corner radius; popovers use twice this." },
];

export function ThemingDoc() {
  return (
    <DocSection id="docs-theming" title="Theming" isNew>
      <p>
        Three props cover most needs. <C>theme</C> picks the palette (<C>"auto"</C> follows the system setting and is
        the default). <C>accentColor</C> sets the accent — any CSS color: hex, <C>rgb()</C>, <C>hsl()</C>,{" "}
        <C>oklch()</C>, <C>var(--brand)</C> — and everything derived from it follows: selection, checkboxes, sort and
        filter icons, resize line, drop indicator, focus ring, active page. <C>themeOverrides</C> sets individual tokens
        on top.
      </p>
      <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  theme="dark"                    // "auto" | "light" | "dark"
  accentColor="oklch(0.62 0.19 260)"
  themeOverrides={{
    headerBg: "#111827",
    rowSelectedBg: "rgba(99, 102, 241, 0.18)",
    radius: "6px",
  }}
/>`}</CodeBlock>
      <H3>Tokens</H3>
      <p>
        Defaults are the same in light and dark unless noted. "background + 6% gray" means{" "}
        <C>color-mix(in srgb, var(--bt-background), rgb(128 128 128) 6%)</C>; "accent 8%" means the accent at 8%
        opacity. Derived tokens recompute when you change the token they derive from; a token you set explicitly
        always wins. The full defaults are exported as <C>lightTheme</C> and <C>darkTheme</C>.
      </p>
      <PropTable rows={TOKENS} />
      <H3>CSS variables</H3>
      <p>
        Every token is a CSS custom property, <C>--bt-</C> plus the kebab-cased name (<C>rowHoverBg</C> →{" "}
        <C>--bt-row-hover-bg</C>). Built-in rules are wrapped in <C>:where()</C> and have zero specificity, so a class
        on the table wins without <C>!important</C>:
      </p>
      <CodeBlock>{`/* styles.css */
.orders-table {
  --bt-accent: #16a34a;
  --bt-header-bg: #f0fdf4;
  --bt-radius: 8px;
}

<BoltTable className="orders-table" columns={columns} data={data} />`}</CodeBlock>
      <Callout type="warn" title="Menus are portalled">
        Header and cell menus, the column picker and the drag preview render in <C>document.body</C>. They receive{" "}
        <C>accentColor</C> and <C>themeOverrides</C>, but not variables set by a class on the table wrapper. To theme
        them from CSS too, target <C>[data-bt-root]</C>, which marks both the table and its popovers (it still has
        more specificity than the built-in defaults).
      </Callout>
      <CodeBlock>{`/* Every BoltTable on the page, including its menus */
[data-bt-root] {
  --bt-accent: var(--brand);
  --bt-menu-bg: var(--popover);
}`}</CodeBlock>
      <H3>Scoping and precedence</H3>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          Each table injects its own stylesheet scoped to its instance, so two tables with different accents or themes
          never affect each other (or the rest of the page).
        </li>
        <li>
          Precedence, lowest first: built-in palette for <C>theme</C> → your CSS variables → legacy <C>styles</C>{" "}
          shortcuts (<C>pinnedBg</C>, <C>rowHover</C>…) → <C>accentColor</C> → <C>themeOverrides</C>.
        </li>
        <li>
          A plain <C>styles.wrapper.background</C>/<C>backgroundColor</C> also becomes the <C>background</C> token, so
          derived surfaces match it.
        </li>
        <li>
          Browsers without <C>color-mix()</C> (Safari &lt; 16.2, Chrome &lt; 111) get opaque fallback colors for the
          mixed tokens (header, pinned columns, footer, panels, group headers, selection). The fallbacks are based on
          the default blue accent; set <C>rowSelectedBg</C> and <C>focusRing</C> explicitly if you support those
          browsers with a custom accent.
        </li>
      </ul>
    </DocSection>
  );
}

const CLASS_KEYS: [string, string, boolean][] = [
  ["wrapper", "Outermost wrapper div (same element as className). A plain background in styles.wrapper also sets the background token.", true],
  ["header", "Every header cell, including group headers and the column drag preview.", true],
  ["pinnedHeader", "Additionally on pinned header cells.", true],
  ["cell", "Every body cell.", true],
  ["pinnedCell", "Additionally on cells of pinned columns.", true],
  ["row", "Every row element.", true],
  ["pinnedRow", "Additionally on pinned rows.", true],
  ["dragHeader", "The floating preview while dragging a column.", true],
  ["expandedRow", "Expanded row panels.", true],
  ["groupHeader", "Row-group header rows.", true],
  ["emptyState", "Default empty state (not used with emptyRenderer).", true],
  ["toolbar", "Toolbar.", true],
  ["searchInput", "Global search input.", true],
  ["filterDrawer", "Filter builder drawer.", true],
  ["aiBar", "AI input bar.", true],
  ["masterDetailPanel", "Master-detail panel.", true],
  ["statusBar", "Status bar.", true],
  ["pagination", "Pagination footer.", true],
  ["paginationButton", "Every pagination button.", true],
  ["paginationActiveButton", "Additionally on the current page button.", true],
  ["paginationSelect", "Page-size select.", true],
  ["paginationInfo", "The \"1–15 of 200\" text.", true],
];

export function StylingDoc() {
  return (
    <DocSection id="docs-styling" title="Styling">
      <p>
        Prefer <a href="#docs-theming" className="underline underline-offset-2">theme tokens</a> for colors. For layout,
        typography and anything else, every part of the table accepts a class (<C>classNames</C>) and inline styles (
        <C>styles</C>). Because built-in styles have zero specificity, plain utility classes work without{" "}
        <C>!important</C>. The table inherits <C>font-family</C> and <C>font-size</C> from its parent; menus copy the
        table's font.
      </p>
      <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  className="rounded-lg border text-sm"
  classNames={{
    header: "uppercase tracking-wide text-xs",
    cell: "tabular-nums",
    pagination: "border-t-0",
  }}
  styles={{ row: { borderBottom: "none" }, groupHeader: { fontWeight: 600 } }}
/>`}</CodeBlock>
      <H3>classNames / styles keys</H3>
      <p>
        Both props accept the same keys; <C>classNames</C> takes strings, <C>styles</C> takes{" "}
        <C>CSSProperties</C>.
      </p>
      <PropTable
        rows={CLASS_KEYS.map(([name, description]) => ({ name, type: "string / CSSProperties", description }))}
      />
      <H3>styles-only keys</H3>
      <PropTable
        rows={[
          { name: "contextMenuItem", type: "CSSProperties", description: "Every header and cell menu item (built-in and custom)." },
          { name: "pinnedBg", type: "string", description: "Shortcut for themeOverrides.pinnedColumnBg (and pinnedRowBg unless set). Prefer themeOverrides." },
          { name: "pinnedRowBg", type: "string", description: "Shortcut for themeOverrides.pinnedRowBg." },
          { name: "rowHover", type: "CSSProperties", description: "Only backgroundColor is used: shortcut for themeOverrides.rowHoverBg." },
          { name: "rowSelected", type: "CSSProperties", description: "Only backgroundColor is used: shortcut for rowSelectedBg and rowSelectedHoverBg." },
        ]}
      />
      <H3>Per row and per column</H3>
      <p>
        <C>rowClassName(record, index)</C> and <C>rowStyle(record, index)</C> style individual rows. A plain background
        color returned by <C>rowStyle</C> also tints the row's pinned cells (which are otherwise opaque); hover and
        selection tints are layered on top. Columns take <C>className</C> and <C>style</C> for their cells and header.
        For value-based rules, use{" "}
        <a href="#docs-conditional-formatting" className="underline underline-offset-2">conditional formatting</a>.
      </p>
      <p>
        Inline <C>styles</C>, <C>classNames</C> and <C>locale</C> objects are compared by content, so defining them
        inline doesn't re-render rows.
      </p>
    </DocSection>
  );
}

export function ConditionalFormattingDoc() {
  return (
    <DocSection id="docs-conditional-formatting" title="Conditional formatting">
      <p>
        <C>conditionalFormatting</C> is a list of declarative rules. Each rule's <C>condition</C> decides whether its{" "}
        <C>style</C> and/or <C>className</C> apply to a cell — or to the whole row with <C>applyToRow</C>.
      </p>
      <CodeBlock>{`<BoltTable<Account>
  columns={columns}
  data={accounts}
  conditionalFormatting={[
    // Cells of the "balance" column below zero
    {
      columns: ["balance"],
      condition: (value) => Number(value) < 0,
      style: { color: "#dc2626", fontWeight: 600 },
    },
    // Whole row when any listed column matches
    {
      columns: ["status"],
      applyToRow: true,
      condition: (value) => value === "suspended",
      style: { backgroundColor: "rgba(239, 68, 68, 0.08)" },
    },
    // Whole row, based on the record (no columns: called once per row with value undefined)
    {
      applyToRow: true,
      condition: (_value, record) => record.vip,
      className: "font-semibold",
    },
  ]}
/>`}</CodeBlock>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          Cell rules: <C>condition(value, record, columnKey)</C> is called for each cell of the listed <C>columns</C>{" "}
          (every column when omitted); <C>value</C> is read by the column's <C>dataIndex</C>.
        </li>
        <li>
          Row rules with <C>columns</C> match when any listed column's value satisfies the condition; without{" "}
          <C>columns</C> they receive <C>undefined</C> as the value and should test the record.
        </li>
        <li>Later rules override earlier ones; a rule that throws is skipped.</li>
      </ul>
    </DocSection>
  );
}

const ICONS: PropRow[] = [
  { name: "gripVertical", type: "ReactNode", description: "Column drag grip, row drag grips, drag previews. Replaces the deprecated gripIcon prop." },
  { name: "sortAsc", type: "ReactNode", description: "Ascending indicator, hover hint, \"Sort A → Z\" menu item." },
  { name: "sortDesc", type: "ReactNode", description: "Descending indicator, \"Sort Z → A\" menu item." },
  { name: "filter", type: "ReactNode", description: "Active-filter indicator, \"Filter Column\" item, filter builder button and drawer, saved AI filters button." },
  { name: "filterClear", type: "ReactNode", description: "\"Clear Filter\" menu item." },
  { name: "pin", type: "ReactNode", description: "Pin column / pin row menu items." },
  { name: "pinOff", type: "ReactNode", description: "Unpin items and the unpin button on pinned headers." },
  { name: "eyeOff", type: "ReactNode", description: "\"Hide Column\" menu item." },
  { name: "chevronRight", type: "ReactNode", description: "Collapsed expand toggle; next-page button." },
  { name: "chevronDown", type: "ReactNode", description: "Expanded expand toggle." },
  { name: "chevronLeft", type: "ReactNode", description: "Previous-page button." },
  { name: "chevronsLeft", type: "ReactNode", description: "First-page button." },
  { name: "chevronsRight", type: "ReactNode", description: "Last-page button." },
  { name: "copy", type: "ReactNode", description: "\"Copy\" cell menu item." },
  { name: "edit", type: "ReactNode", description: "\"Edit\" cell menu item." },
  { name: "search", type: "ReactNode", description: "Global search input." },
  { name: "columns", type: "ReactNode", description: "Column picker button." },
  { name: "close", type: "ReactNode", description: "Clear search, close buttons of drawers, panels and the AI bar." },
  { name: "sparkles", type: "ReactNode", description: "AI button and AI result banner." },
  { name: "send", type: "ReactNode", description: "AI send button." },
  { name: "loader", type: "ReactNode", description: "AI send button while waiting." },
  { name: "maximize", type: "ReactNode", deprecated: true, description: "Not rendered anywhere." },
  { name: "minimize", type: "ReactNode", deprecated: true, description: "Not rendered anywhere." },
];

export function IconsDoc() {
  return (
    <DocSection id="docs-icons" title="Icons">
      <p>
        Built-in icons are small inline SVGs. Replace any of them with <C>icons</C> (type <C>BoltTableIcons</C>); size
        your icons yourself (the defaults are 12–14px).
      </p>
      <CodeBlock>{`import { ArrowDownWideNarrow, ArrowUpNarrowWide, GripVertical } from "lucide-react";

<BoltTable
  columns={columns}
  data={data}
  icons={{
    sortAsc: <ArrowUpNarrowWide size={14} />,
    sortDesc: <ArrowDownWideNarrow size={14} />,
    gripVertical: <GripVertical size={12} />,
  }}
/>`}</CodeBlock>
      <PropTable rows={ICONS} />
      <p>
        Tree and group toggles use their own props (<C>treeData.expandIcon</C>, <C>groupHeaderRender</C>), and{" "}
        <C>expandable.expandIcon</C> replaces the whole expand toggle.
      </p>
    </DocSection>
  );
}

type LocaleRow = [key: string, defaultValue: string, signature?: string];

const LOCALE_GROUPS: [string, LocaleRow[]][] = [
  [
    "General & toolbar",
    [
      ["noData", "No data"],
      ["searchPlaceholder", "Search all columns..."],
      ["clearSearch", "Clear search"],
      ["columnSettings", "Column settings"],
      ["columns", "Columns"],
    ],
  ],
  [
    "Header menu",
    [
      ["sortAscending", "Sort A → Z"],
      ["sortDescending", "Sort Z → A"],
      ["filterColumn", "Filter Column"],
      ["filterPlaceholder", "Filter..."],
      ["filteredBy", "Filtered: ${summary}", "(summary: string) => string"],
      ["clearFilter", "Clear Filter"],
      ["rangeFrom", "From"],
      ["rangeTo", "To"],
      ["rangeMin", "Min"],
      ["rangeMax", "Max"],
      ["applyFilter", "Apply"],
      ["pinLeft", "Pin Left"],
      ["unpinLeft", "Unpin Left"],
      ["pinRight", "Pin Right"],
      ["unpinRight", "Unpin Right"],
      ["unpinColumn", "Unpin column"],
      ["hideColumn", "Hide Column"],
      ["resizeColumn", "Resize ${title} column (double-click to auto-fit)", "(title: string) => string"],
    ],
  ],
  [
    "Cell menu & rows",
    [
      ["pinRowTop", "Pin Row to Top"],
      ["unpinRowTop", "Unpin Row from Top"],
      ["pinRowBottom", "Pin Row to Bottom"],
      ["unpinRowBottom", "Unpin Row from Bottom"],
      ["edit", "Edit"],
      ["copy", "Copy"],
      ["selectRow", "Select row"],
      ["selectAllRows", "Select all rows"],
      ["expandRow", "Expand row"],
      ["collapseRow", "Collapse row"],
      ["dragRow", "Drag to reorder row"],
      ["rowDragLabel", "Row ${n}", "(rowNumber: number) => string"],
      ["closeDetail", "Close detail"],
    ],
  ],
  [
    "Pagination & status bar",
    [
      ["pagination", "Pagination"],
      ["firstPage", "First page"],
      ["previousPage", "Previous page"],
      ["nextPage", "Next page"],
      ["lastPage", "Last page"],
      ["paginationRange", "${start}–${end} of ${total}", "(start, end, total) => string"],
      ["pageSizeOption", "${size} / page", "(size: number) => string"],
      ["statusRows", "${total} rows / ${filtered} of ${total} rows", "(filtered, total) => string"],
      ["statusSelected", "${n} selected", "(count: number) => string"],
      ["statusFilters", "${n} filter(s) active", "(count: number) => string"],
      ["statusSorted", "Sorted by ${n} column(s)", "(count: number) => string"],
    ],
  ],
  [
    "Filter builder",
    [
      ["filters", "Filters"],
      ["filterBuilder", "Filter Builder"],
      ["filterLogic", "Logic"],
      ["matchAll", "Match ALL"],
      ["matchAny", "Match ANY"],
      ["column", "Column"],
      ["selectColumn", "Select column..."],
      ["operator", "Operator"],
      ["value", "Value"],
      ["enterValue", "Enter value..."],
      ["addCondition", "Add condition"],
      ["removeCondition", "Remove condition"],
      ["clearAll", "Clear All"],
      ["applyFilters", "Apply Filters"],
      ["close", "Close"],
      [
        "operators",
        "Contains, Equals, Not equals, Greater than, …",
        "Record<\"contains\" | \"eq\" | \"neq\" | \"gt\" | \"gte\" | \"lt\" | \"lte\" | \"startsWith\" | \"endsWith\", string>",
      ],
    ],
  ],
  [
    "AI",
    [
      ["askAI", "Ask AI"],
      ["aiPlaceholder", "Ask AI anything about your data..."],
      ["aiSend", "Send"],
      ["aiClose", "Close AI"],
      ["aiInsights", "Insights"],
      ["aiInsightsTitle", "AI Insights"],
      ["aiAnalyzing", "Analyzing..."],
      ["aiChart", "Chart"],
      ["aiGenerating", "Generating..."],
      ["aiSavedFilters", "Saved AI filters"],
      ["aiSaveFilter", "Save Filter"],
      ["aiSaved", "Saved"],
      ["aiClear", "Clear"],
      ["aiRemove", "Remove"],
      ["aiAppliedSaved", "Applied saved filter: ${label}", "(label: string) => string"],
      ["aiApplied", "AI operations applied."],
      ["aiFailed", "AI query failed"],
      ["aiNotConfigured", "AI mode requires the onAIQuery prop (or aiConfig)."],
      ["aiInsightsFailed", "Failed to generate insights"],
      ["aiChartFailed", "Chart generation failed"],
    ],
  ],
];

export function LocalizationDoc() {
  return (
    <DocSection id="docs-localization" title="Localization" isNew>
      <p>
        Every user-visible string — labels, placeholders, menu items, ARIA labels, pagination and status text — comes
        from the <C>locale</C> prop. Pass a partial <C>BoltTableLocale</C>; missing keys fall back to English (
        <C>defaultLocale</C>). Keys marked <em>fn</em> are functions so you can handle plurals and word order.
      </p>
      <CodeBlock>{`import type { BoltTableLocale } from "bolt-table";

// Module scope: functions defined inline would be new on every render.
const de: Partial<BoltTableLocale> = {
  noData: "Keine Daten",
  searchPlaceholder: "Alle Spalten durchsuchen…",
  sortAscending: "Aufsteigend sortieren",
  sortDescending: "Absteigend sortieren",
  paginationRange: (start, end, total) => start + "–" + end + " von " + total,
  pageSizeOption: (size) => size + " / Seite",
  statusRows: (filtered, total) => (filtered === total ? total + " Zeilen" : filtered + " von " + total + " Zeilen"),
};

<BoltTable locale={de} columns={columns} data={data} />`}</CodeBlock>
      <p>
        A few props override single strings: <C>columnSettingsLabel</C> (<C>columns</C>), <C>aiButtonLabel</C> (
        <C>askAI</C>), <C>aiPlaceholder</C> (<C>aiPlaceholder</C>). Dates and numbers inside cells are yours to format
        in <C>render</C>.
      </p>
      {LOCALE_GROUPS.map(([group, rows]) => (
        <div key={group} className="space-y-2">
          <H3>{group}</H3>
          <PropTable
            rows={rows.map(([name, def, signature]) => ({
              name: signature ? name + " (fn)" : name,
              type: signature ?? "string",
              default: def,
              description: "",
            }))}
          />
        </div>
      ))}
    </DocSection>
  );
}
