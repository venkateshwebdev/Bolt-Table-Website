import { C, CodeBlock, DocSection, H3, PropTable, type PropRow } from "@/site/ui";

const PROP_GROUPS: [string, PropRow[]][] = [
  [
    "Data & layout",
    [
      { name: "columns", type: "ColumnType<T>[]", default: "required", description: "Column definitions (leaf columns and groups)." },
      { name: "data", type: "T[]", default: "required", description: "Rows. Keep the array referentially stable; null entries are skipped." },
      { name: "rowKey", type: "string | number | symbol | (record: T) => string", default: '"id"', description: "Property name (or function) giving each row a unique key. Falls back to the row's position when missing." },
      { name: "rowHeight", type: "number", default: "40", description: "Row height in px; the minimum height with enableDynamicRowHeight." },
      { name: "enableDynamicRowHeight", type: "boolean", default: "false", description: "Measure rows; cell text wraps instead of truncating." },
      { name: "enableColumnVirtualization", type: "boolean", default: "auto", description: "Render only cells of columns in view. Defaults to on above 30 visible columns unless enableDynamicRowHeight is set." },
      { name: "expandedRowHeight", type: "number", default: "200", description: "Estimated height of an expanded panel before it is measured." },
      { name: "maxExpandedRowHeight", type: "number", description: "Caps expanded panels; taller content scrolls inside the panel." },
      { name: "enableRowAnimation", type: "boolean", default: "false", description: "Animate row positions when rows move (sort, filter, reorder)." },
      { name: "className", type: "string", description: "Class on the outermost wrapper." },
      { name: "autoHeight", type: "boolean", deprecated: true, description: "Ignored. The table fills a parent with its own height, otherwise sizes to content (max 10 rows)." },
    ],
  ],
  [
    "Columns",
    [
      { name: "columnContextMenuItems", type: "ColumnContextMenuItem[]", description: "Items appended to every header's context menu." },
      { name: "columnPersistence", type: "ColumnPersistenceConfig | false", default: "false", description: "Save order/widths/visibility/pinning to localStorage under bt_<storageKey>." },
      { name: "showColumnSettings", type: "boolean", default: "true", description: "Column picker button in the toolbar." },
      { name: "columnSettingsLabel", type: "ReactNode", default: "locale.columns", description: "Label of the column picker button." },
      { name: "hideGripIcon", type: "boolean", default: "false", description: "Hide the drag grip in headers." },
      { name: "onColumnResize", type: "(columnKey: string, newWidth: number) => void", description: "After a resize, auto-fit or AI resize." },
      { name: "onColumnOrderChange", type: "(newOrder: string[]) => void", description: "After the column order changes (leaf keys)." },
      { name: "onColumnPin", type: '(columnKey: string, pinned: "left" | "right" | false) => void', description: "When a column is pinned or unpinned." },
      { name: "onColumnHide", type: "(columnKey: string, hidden: boolean) => void", description: "When a column is hidden or shown." },
    ],
  ],
  [
    "Sorting",
    [
      { name: "sortMode", type: '"client" | "server"', default: "inferred", isNew: true, description: 'Where sorting happens. Inferred as "server" when onSortChange is set (with a dev warning).' },
      { name: "multiSort", type: "boolean", default: "false", description: "Shift+click / Shift+Enter adds columns to the sort." },
      { name: "onSortChange", type: "(columnKey: string, direction: SortDirection) => void", description: "Sort changed; direction null means cleared." },
      { name: "onMultiSortChange", type: "(sorts: ReadonlyArray<{ columnKey: string; direction: SortDirection }>) => void", description: "Full sort list. Only fires with multiSort." },
    ],
  ],
  [
    "Filtering & search",
    [
      { name: "filterMode", type: '"client" | "server"', default: "inferred", isNew: true, description: 'Where column filters and search apply. Inferred as "server" (filters only) when onFilterChange is set (with a dev warning).' },
      { name: "onFilterChange", type: "(filters: Record<string, string>) => void", description: "All active column filters, keyed by column key." },
      { name: "disabledFilters", type: "boolean", default: "false", description: "Remove filtering from every header menu." },
      { name: "enableFilterBuilder", type: "boolean", default: "false", description: "AND/OR filter builder in the toolbar (client filtering only)." },
      { name: "hideGlobalSearch", type: "boolean", default: "false", description: "Hide the toolbar search input." },
      { name: "globalSearchValue", type: "string", description: "Controlled search value." },
      { name: "onGlobalSearchChange", type: "(value: string) => void", description: "Search text changed." },
    ],
  ],
  [
    "Pagination",
    [
      { name: "pagination", type: "PaginationType | false", default: "auto", description: "Footer configuration, or false to disable. When omitted: on for more than 15 rows unless onEndReached is set." },
      { name: "paginationMode", type: '"client" | "server"', default: "inferred", isNew: true, description: 'Whether data is all rows or one page. Inferred as "server" when pagination.total > data.length.' },
      { name: "onPaginationChange", type: "(page: number, pageSize: number) => void", description: "Page or page size changed, including resets to page 1 after filtering and settling on the last page." },
    ],
  ],
  [
    "Selection, expansion & structure",
    [
      { name: "rowSelection", type: "RowSelectionConfig<T>", description: "Checkbox/radio column (controlled)." },
      { name: "expandable", type: "ExpandableConfig<T>", description: "Expand toggle column and expanded panels." },
      { name: "masterDetail", type: "(record: T, close: () => void) => ReactNode", description: "Detail panel below the table for the clicked row." },
      { name: "rowGrouping", type: "RowGroupingConfig<T>", description: "Group rows by a column with collapsible headers and aggregations." },
      { name: "treeData", type: "TreeDataConfig<T>", description: "Render nested rows from a children property." },
    ],
  ],
  [
    "Rows & row events",
    [
      { name: "rowPinning", type: "RowPinningConfig | boolean", description: "true: the table manages pinned rows; object: controlled { top, bottom } keys." },
      { name: "onRowPin", type: '(rowKey: React.Key, pinned: "top" | "bottom" | false) => void', description: "User pinned or unpinned a row from the cell menu." },
      { name: "keepPinnedRowsAcrossPages", type: "boolean", default: "false", description: "Server pagination: keep showing pinned rows on pages whose data lacks them." },
      { name: "rowDragEnabled", type: "boolean", default: "false", description: "Row drag grips (requires onRowReorder; disabled while sorted)." },
      { name: "onRowReorder", type: "(fromIndex: number, toIndex: number) => void", description: "Indices into your data array." },
      { name: "onRowClick", type: "(record: T, index: number, event: React.MouseEvent) => void", description: "Row clicked (not on interactive content). index is the position among rendered rows (page-relative)." },
      { name: "rowClassName", type: "(record: T, index: number) => string", description: "Class per row." },
      { name: "rowStyle", type: "(record: T, index: number) => CSSProperties", description: "Style per row. A plain background color also tints pinned cells." },
      { name: "conditionalFormatting", type: "ConditionalFormatRule<T>[]", description: "Declarative cell/row styling rules." },
      { name: "onEdit", type: "(value: unknown, record: T, dataIndex: string, rowIndex: number) => void", description: "An editable cell was committed with a changed value. Enables editing." },
      { name: "onCopy", type: "(text: string, columnKey: string, record: T, rowIndex: number) => void", description: "After a successful copy from the cell menu." },
    ],
  ],
  [
    "Loading & empty states",
    [
      { name: "isLoading", type: "boolean", default: "false", description: "Skeleton rows when empty; appended skeletons for infinite scroll." },
      { name: "layoutLoading", type: "boolean", default: "false", description: "Full skeleton layout including headers." },
      { name: "loadingCellsCount", type: "number", default: "15", description: "Skeleton rows when not paginated." },
      { name: "emptyRenderer", type: "ReactNode", description: "Shown when there are no rows and nothing is loading." },
      { name: "onEndReached", type: "() => void", description: "Scrolled near the end (or rows don't fill the viewport). Infinite scroll." },
      { name: "onEndReachedThreshold", type: "number", default: "5", description: "Rows from the end that trigger onEndReached." },
    ],
  ],
  [
    "Toolbar & status bar",
    [
      { name: "toolbarContent", type: "ReactNode", description: "Content after the search input." },
      { name: "toolbarRight", type: "ReactNode", description: "Content at the end of the toolbar." },
      { name: "showStatusBar", type: "boolean", default: "false", description: "Status bar below the table." },
      { name: "statusBarContent", type: "(info: { totalRows; filteredRows; selectedRows; currentPage; pageSize }) => ReactNode", description: "Replaces the status bar content." },
    ],
  ],
  [
    "Theming & styling",
    [
      { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', description: "Palette; auto follows the system setting." },
      { name: "accentColor", type: "string", description: "Any CSS color; sets the accent token and everything derived from it." },
      { name: "themeOverrides", type: "BoltTableThemeOverrides", isNew: true, description: "Per-token overrides on top of the palette." },
      { name: "locale", type: "Partial<BoltTableLocale>", isNew: true, description: "Translations for every built-in string." },
      { name: "classNames", type: "ClassNamesTypes", description: "Classes for parts of the table." },
      { name: "styles", type: "StylesTypes", description: "Inline styles for parts of the table, plus legacy color shortcuts." },
      { name: "icons", type: "BoltTableIcons", description: "Replace built-in icons." },
      { name: "gripIcon", type: "ReactNode", deprecated: true, description: "Use icons.gripVertical." },
    ],
  ],
  [
    "AI",
    [
      { name: "aiMode", type: "boolean", default: "false", description: "Ask AI button and bar in the toolbar." },
      { name: "onAIQuery", type: "(query: string, context: { data: T[]; columns: ColumnType<T>[] }) => Promise<AIResponse>", description: "Call your server; return operations to apply. Thrown errors are shown in the bar." },
      { name: "onAIResponse", type: "(response: AIResponse) => void", description: "After operations were applied." },
      { name: "onAIInsights", type: "(data: T[], columns: ColumnType<T>[]) => Promise<string>", description: "Adds the Insights button." },
      { name: "onAIChart", type: "(data: T[], columns: ColumnType<T>[]) => Promise<ReactNode>", description: "Adds the Chart button." },
      { name: "aiPlaceholder", type: "string", default: "locale.aiPlaceholder", description: "AI input placeholder." },
      { name: "aiButtonLabel", type: "ReactNode", default: "locale.askAI", description: "AI button label." },
      { name: "aiConfig", type: "BoltTableAIConfig", deprecated: true, description: "Calls the provider from the browser with your API key. Use onAIQuery." },
    ],
  ],
];

export function ApiPropsDoc() {
  return (
    <DocSection id="docs-api-props" title="BoltTable props">
      <p>
        <C>BoltTableProps&lt;T&gt;</C>. Only <C>columns</C> and <C>data</C> are required. Props marked{" "}
        <span className="font-mono text-xs">0.3</span> were added in 0.3; struck-through props are deprecated and will
        be removed in 1.0.
      </p>
      {PROP_GROUPS.map(([title, rows]) => (
        <div key={title} className="space-y-2">
          <H3>{title}</H3>
          <PropTable rows={rows} />
        </div>
      ))}
    </DocSection>
  );
}

export function ApiColumnDoc() {
  return (
    <DocSection id="docs-api-column" title="ColumnType">
      <p>
        <C>ColumnType&lt;T&gt;</C>. Leaf columns render cells; a column with <C>children</C> is a header group.
      </p>
      <H3>Identity & layout</H3>
      <PropTable
        rows={[
          { name: "key", type: "string", default: "required", description: "Unique id used for ordering, pinning, hiding, sorting, filters and persistence." },
          { name: "title", type: "string | ReactNode", default: "required", description: "Header content. Non-string titles fall back to key in menus and the column picker." },
          { name: "dataIndex", type: "string", default: "key", description: "Row property the column reads (display, sort, filter, search, edit, copy)." },
          { name: "width", type: "number", default: "150", description: "Width in px. The last column stretches. Changing it overrides the user's resize." },
          { name: "align", type: '"left" | "center" | "right"', default: '"left"', isNew: true, description: "Cell alignment (and header, unless headerAlign is set)." },
          { name: "headerAlign", type: '"left" | "center" | "right"', default: "align", isNew: true, description: "Header alignment." },
          { name: "className", type: "string", description: "Class on every cell and the header." },
          { name: "style", type: "CSSProperties", description: "Style on every cell and the header." },
          { name: "children", type: "ColumnType<T>[]", description: "Makes this column a header group." },
        ]}
      />
      <H3>Visibility & pinning</H3>
      <PropTable
        rows={[
          { name: "defaultHidden", type: "boolean", default: "false", description: "Start hidden; afterwards the user decides." },
          { name: "defaultPinned", type: '"left" | "right" | false', default: "false", description: "Start pinned; afterwards the user decides." },
          { name: "hidden", type: "boolean", description: "App-driven: wins again whenever the value changes." },
          { name: "pinned", type: '"left" | "right" | false', description: "App-driven: wins again whenever the value changes." },
        ]}
      />
      <H3>Rendering</H3>
      <PropTable
        rows={[
          { name: "render", type: "(value: unknown, record: T, index: number) => ReactNode", description: "Cell content. index is page-relative. Columns with render can't be edited." },
          { name: "shimmerRender", type: "() => ReactNode", description: "Custom loading skeleton." },
          { name: "lazyLoad", type: "(record: T) => Promise<unknown>", description: "Load the cell value asynchronously, once per row object." },
        ]}
      />
      <H3>Sorting & filtering</H3>
      <PropTable
        rows={[
          { name: "sortable", type: "boolean", default: "true", description: "Header click, Shift+click and menu sorting." },
          { name: "sorter", type: "boolean | (a: T, b: T) => number", default: "true", description: "Custom ascending comparator over whole records; true uses the built-in one." },
          { name: "filterable", type: "boolean", default: "true", description: "Show the filter in the header menu." },
          { name: "filterType", type: '"text" | "numberRange" | "dateRange"', default: '"text"', description: "Filter UI and matching." },
          { name: "filterFn", type: "(filterValue: string, record: T, dataIndex: string) => boolean", description: "Custom client-side filter. Range values arrive as \"from..to\"." },
        ]}
      />
      <H3>Editing, copy & menus</H3>
      <PropTable
        rows={[
          { name: "editable", type: "boolean", default: "false", description: "Double-click to edit (requires the table's onEdit; ignored with render)." },
          { name: "editorType", type: '"text" | "number" | "select" | "date" | "toggle"', default: '"text"', description: "Editor control." },
          { name: "editorOptions", type: "Array<string | { label: string; value: unknown }>", description: "Options for the select editor." },
          { name: "copy", type: "boolean | (value: unknown, record: T, index: number) => string", description: "Adds \"Copy\" to the cell menu." },
          { name: "columnHeaderContextMenuItems", type: "ColumnContextMenuItem[]", description: "Extra header menu items for this column." },
          { name: "columnCellContextMenuItems", type: "CellContextMenuItem<T>[]", description: "Extra cell menu items for this column." },
        ]}
      />
    </DocSection>
  );
}

export function ApiConfigsDoc() {
  return (
    <DocSection id="docs-api-configs" title="Config objects">
      <H3>PaginationType</H3>
      <PropTable
        rows={[
          { name: "current", type: "number", default: "1", description: "Page (1-based). The user's choice applies until this value changes." },
          { name: "pageSize", type: "number", default: "15", description: "Rows per page. Same rule as current." },
          { name: "total", type: "number", description: "Total rows; required for server pagination." },
          { name: "pageSizeOptions", type: "number[]", default: "[10, 15, 20, 25, 50, 100]", description: "Page-size choices (current size always included)." },
          { name: "hidePageSelector", type: "boolean", default: "false", description: "Hide the page-size dropdown." },
          { name: "showTotal", type: "(total: number, range: [number, number]) => ReactNode", description: "Replaces the range text." },
        ]}
      />
      <H3>RowSelectionConfig&lt;T&gt;</H3>
      <PropTable
        rows={[
          { name: "selectedRowKeys", type: "React.Key[]", default: "required", description: "Selected keys (controlled)." },
          { name: "type", type: '"checkbox" | "radio"', default: '"checkbox"', description: "Multi or single select." },
          { name: "onChange", type: "(keys: React.Key[], rows: T[], info: { type: RowSelectMethod }) => void", description: "Every selection change. info.type is \"all\", \"single\" or \"multiple\"." },
          { name: "onSelect", type: "(record: T, selected: boolean, selectedRows: T[], nativeEvent: Event) => void", description: "A single row toggled." },
          { name: "onSelectAll", type: "(selected: boolean, selectedRows: T[], changeRows: T[]) => void", description: "Header checkbox toggled; changeRows are the rows it changed." },
          { name: "hideSelectAll", type: "boolean", default: "false", description: "Hide the header checkbox." },
          { name: "getCheckboxProps", type: "(record: T) => { disabled?: boolean }", description: "Disable rows; disabled rows are skipped by select-all." },
        ]}
      />
      <H3>ExpandableConfig&lt;T&gt;</H3>
      <PropTable
        rows={[
          { name: "expandedRowRender", type: "(record: T, index: number, indent: number, expanded: boolean) => ReactNode", default: "required", description: "Panel content. (indent is always 0 and expanded always true.)" },
          { name: "rowExpandable", type: "(record: T) => boolean", default: "all rows", description: "Which rows can expand." },
          { name: "showExpandIcon", type: "(record: T) => boolean", default: "all rows", description: "Whether to show the toggle." },
          { name: "defaultExpandAllRows", type: "boolean", default: "false", description: "Expand all rows, including rows loaded later (read on mount)." },
          { name: "defaultExpandedRowKeys", type: "React.Key[]", description: "Initially expanded rows (uncontrolled)." },
          { name: "expandedRowKeys", type: "React.Key[]", description: "Controlled expanded rows." },
          { name: "onExpandedRowsChange", type: "(expandedKeys: React.Key[]) => void", description: "Expanded set changed." },
          { name: "expandIcon", type: "(props: { expanded; onExpand: (record, event) => void; record }) => ReactNode", isNew: true, description: "Custom toggle." },
        ]}
      />
      <H3>RowPinningConfig</H3>
      <PropTable
        rows={[
          { name: "top", type: "React.Key[]", description: "Row keys pinned to the top, in order." },
          { name: "bottom", type: "React.Key[]", description: "Row keys pinned to the bottom, in order." },
        ]}
      />
      <H3>RowGroupingConfig&lt;T&gt;</H3>
      <PropTable
        rows={[
          { name: "groupBy", type: "string", default: "required", description: "Column key to group by." },
          { name: "aggregations", type: "Record<string, AggregateFunction>", description: "Column key → \"sum\" | \"avg\" | \"count\" | \"min\" | \"max\" | (values: unknown[]) => unknown." },
          { name: "defaultCollapsed", type: "boolean", default: "false", description: "Start with groups collapsed." },
          { name: "collapsedGroups", type: "Set<string>", description: "Controlled collapsed group keys (String(value))." },
          { name: "onGroupToggle", type: "(groupKey: string, collapsed: boolean) => void", description: "A group was toggled (controlled and uncontrolled)." },
          { name: "groupHeaderRender", type: "(groupKey, groupValue, rows: T[], aggregates, collapsed) => ReactNode", description: "Custom group header content." },
        ]}
      />
      <H3>TreeDataConfig&lt;T&gt;</H3>
      <PropTable
        rows={[
          { name: "childrenKey", type: "string", default: '"children"', description: "Property holding child rows." },
          { name: "indentSize", type: "number", default: "20", description: "Indent per level in px." },
          { name: "defaultExpandAll", type: "boolean", default: "false", description: "Start fully expanded." },
          { name: "defaultExpandedKeys", type: "React.Key[]", description: "Initially expanded nodes." },
          { name: "expandedKeys", type: "React.Key[]", description: "Controlled expanded nodes." },
          { name: "onExpandChange", type: "(expandedKeys: React.Key[]) => void", description: "Expanded set changed." },
          { name: "expandIcon", type: "(expanded: boolean, record: T, level: number) => ReactNode", description: "Custom toggle icon." },
        ]}
      />
      <H3>ConditionalFormatRule&lt;T&gt;</H3>
      <PropTable
        rows={[
          { name: "condition", type: "(value: unknown, record: T, columnKey: string) => boolean", default: "required", description: "When the rule applies." },
          { name: "columns", type: "string[]", default: "all", description: "Column keys the rule tests." },
          { name: "style", type: "CSSProperties", description: "Style for matching cells (or rows)." },
          { name: "className", type: "string", description: "Class for matching cells (or rows)." },
          { name: "applyToRow", type: "boolean", default: "false", description: "Style the whole row instead of the cell." },
        ]}
      />
      <H3>ColumnPersistenceConfig</H3>
      <PropTable
        rows={[
          { name: "storageKey", type: "string", default: "required", description: "Saved under localStorage key bt_<storageKey>." },
          { name: "persistOrder", type: "boolean", default: "true", description: "Save column order." },
          { name: "persistWidths", type: "boolean", default: "true", description: "Save widths." },
          { name: "persistVisibility", type: "boolean", default: "true", description: "Save hidden state." },
          { name: "persistPinned", type: "boolean", default: "true", description: "Save pinning." },
        ]}
      />
    </DocSection>
  );
}

export function ApiMenuItemsDoc() {
  return (
    <DocSection id="docs-api-menu-items" title="Context menu items">
      <H3>ColumnContextMenuItem</H3>
      <PropTable
        rows={[
          { name: "key", type: "string", default: "required", description: "Unique item key." },
          { name: "label", type: "ReactNode | (columnKey: string) => ReactNode", default: "required", description: "Item content." },
          { name: "icon", type: "ReactNode | (columnKey: string) => ReactNode", description: "Icon before the label." },
          { name: "onClick", type: "(columnKey: string) => void", description: "Called on click; the menu then closes." },
          { name: "danger", type: "boolean", description: "Red label." },
          { name: "disabled", type: "boolean", description: "Grayed out, not clickable." },
        ]}
      />
      <H3>CellContextMenuItem&lt;T&gt;</H3>
      <PropTable
        rows={[
          { name: "key", type: "string", default: "required", description: "Unique item key." },
          { name: "label", type: "ReactNode | (columnKey, record: T, rowIndex) => ReactNode", default: "required", description: "Item content." },
          { name: "icon", type: "ReactNode | (columnKey, record: T, rowIndex) => ReactNode", description: "Icon before the label." },
          { name: "onClick", type: "(columnKey: string, record: T, rowIndex: number) => void", description: "Called on click; the menu then closes." },
          { name: "danger", type: "boolean", description: "Red label." },
          { name: "disabled", type: "boolean", description: "Grayed out, not clickable." },
        ]}
      />
    </DocSection>
  );
}

export function ApiAITypesDoc() {
  return (
    <DocSection id="docs-api-ai-types" title="AI types">
      <CodeBlock>{`interface AIResponse {
  operations: AIOperation[];
  message: string; // shown in the AI bar ("AI operations applied." when empty)
}

type AIOperator =
  | "eq" | "neq" | "gt" | "gte" | "lt" | "lte"
  | "contains" | "notContains" | "startsWith" | "endsWith"
  | "in" | "notIn";

interface AICondition {
  column: string; // row property (dataIndex)
  op: AIOperator;
  value: unknown; // an array for "in" / "notIn"
}

type AIOperation =
  | { type: "filter"; conditions: AICondition[]; logic?: "and" | "or" }                   // AIFilterOperation
  | { type: "rowStyle"; conditions: AICondition[]; logic?: "and" | "or"; style: Record<string, string> } // AIStyleOperation
  | { type: "cellStyle"; column: string; conditions: AICondition[]; logic?: "and" | "or"; style: Record<string, string> } // AICellStyleOperation
  | { type: "sort"; column: string; direction: "asc" | "desc" }                          // AISortOperation
  | { type: "hideColumns" | "showColumns"; columns: string[] }                          // AIColumnVisibilityOperation
  | { type: "resizeColumn"; column: string; width: number }                             // AIResizeColumnOperation
  | { type: "reorderColumns"; order: string[] }                                         // AIReorderColumnsOperation
  | { type: "pinColumn"; column: string; pinned: "left" | "right" | false }              // AIPinColumnOperation
  | { type: "setPage"; page: number };                                                  // AISetPageOperation`}</CodeBlock>
      <H3>BoltTableAIConfig (deprecated)</H3>
      <PropTable
        rows={[
          { name: "provider", type: '"openai" | "anthropic" | "custom"', default: "required", deprecated: true, description: "custom uses an OpenAI-compatible /chat/completions endpoint at baseUrl." },
          { name: "apiKey", type: "string", default: "required", deprecated: true, description: "Sent from the browser — visible to every visitor." },
          { name: "model", type: "string", deprecated: true, description: "Provider model id." },
          { name: "baseUrl", type: "string", deprecated: true, description: "API base URL." },
          { name: "maxTokens", type: "number", deprecated: true, description: "Response token limit." },
          { name: "temperature", type: "number", deprecated: true, description: "Sampling temperature (Anthropic: only with an explicit model)." },
        ]}
      />
      <p>
        <C>BoltTableConfig</C> (<C>{"{ ai?: BoltTableAIConfig }"}</C>) and the <C>defineConfig()</C> helper exist for{" "}
        <C>bolt-table.config.ts</C> files from earlier versions; the table doesn't read them itself.
      </p>
    </DocSection>
  );
}
