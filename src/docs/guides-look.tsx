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
