import { C, Callout, CodeBlock, DocSection, H3, PropTable } from "@/site/ui";

export function SelectionDoc() {
  return (
    <DocSection id="docs-selection" title="Row selection">
      <p>
        <C>rowSelection</C> adds a checkbox (or radio) column pinned to the left. Selection is always controlled: pass{" "}
        <C>selectedRowKeys</C> and update it from <C>onChange</C>. Keys come back in the type your rows use (numbers stay
        numbers).
      </p>
      <CodeBlock>{`const [selected, setSelected] = useState<React.Key[]>([]);

<BoltTable<User>
  columns={columns}
  data={users}
  rowKey="id"
  rowSelection={{
    selectedRowKeys: selected,
    onChange: (keys, rows, info) => setSelected(keys), // info.type: "all" | "single" | "multiple"
    getCheckboxProps: (user) => ({ disabled: user.role === "owner" }),
  }}
/>`}</CodeBlock>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          <strong className="text-foreground">Select all</strong> selects every row that is currently visible after
          filters, search and AI filters — across all client-side pages — and skips disabled rows. Unchecking it only
          deselects those rows; selections hidden by a filter are kept. <C>hideSelectAll</C> removes the header
          checkbox.
        </li>
        <li>
          <C>type: "radio"</C> selects a single row (<C>info.type === "single"</C>); there is no select-all.
        </li>
        <li>
          <C>selectedRows</C> passed to <C>onChange</C>/<C>onSelect</C>/<C>onSelectAll</C> includes rows from every
          page that exist in <C>data</C>. With server pagination, rows of other pages aren't in <C>data</C>, so only the
          keys are reported for them.
        </li>
        <li>
          Selected rows get <C>aria-selected="true"</C> and the <C>rowSelectedBg</C>/<C>rowSelectedHoverBg</C> theme
          colors.
        </li>
      </ul>
      <p>
        See <a href="#docs-api-configs" className="underline underline-offset-2">RowSelectionConfig</a> for{" "}
        <C>onSelect</C> and <C>onSelectAll</C>.
      </p>
    </DocSection>
  );
}

export function ExpandableDoc() {
  return (
    <DocSection id="docs-expandable" title="Expandable rows & master-detail">
      <H3>Expandable rows</H3>
      <p>
        <C>expandable</C> adds a toggle column and renders <C>expandedRowRender(record, index)</C> in a full-width
        panel below the row. Panels are measured, so content of any height works; <C>maxExpandedRowHeight</C> caps it
        and scrolls the panel.
      </p>
      <CodeBlock>{`<BoltTable<Order>
  columns={columns}
  data={orders}
  rowKey="id"
  expandable={{
    rowExpandable: (order) => order.items.length > 0,
    expandedRowRender: (order) => <OrderItems items={order.items} />,
    defaultExpandedRowKeys: [orders[0]?.id],
  }}
  maxExpandedRowHeight={320}
/>`}</CodeBlock>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          Uncontrolled: <C>defaultExpandedRowKeys</C> or <C>defaultExpandAllRows</C> (which also expands rows loaded
          later). Controlled: <C>expandedRowKeys</C> + <C>onExpandedRowsChange</C>.
        </li>
        <li>
          <C>rowExpandable</C> decides which rows can expand; <C>showExpandIcon</C> hides the toggle per row;{" "}
          <C>expandIcon({"{ expanded, onExpand, record }"})</C> renders your own toggle (call{" "}
          <C>onExpand(record, event)</C>). <C>icons.chevronRight</C>/<C>chevronDown</C> swap the default icon.
        </li>
        <li>
          A table rendered inside an expanded panel is independent: its clicks, menus and drags don't reach the outer
          table.
        </li>
        <li>
          Style panels with the <C>expandedRowBg</C> token or <C>classNames.expandedRow</C>/<C>styles.expandedRow</C>.
        </li>
      </ul>
      <H3>Master-detail</H3>
      <p>
        <C>masterDetail(record, close)</C> renders a panel below the table for the clicked row. Clicking another row
        switches it. Clicks on buttons, inputs, links and other interactive elements inside cells, and text
        selections, don't open it. The panel follows the row by key, so it shows the latest version of the record after
        an edit, and closes itself when the row disappears from <C>data</C>.
      </p>
      <CodeBlock>{`<BoltTable<User>
  columns={columns}
  data={users}
  masterDetail={(user, close) => (
    <div className="p-4">
      <h3>{user.name}</h3>
      <button onClick={close}>Close</button>
    </div>
  )}
/>`}</CodeBlock>
      <p>
        <C>onRowClick(record, index, event)</C> works the same way without a panel; rows show a pointer cursor when
        either is set.
      </p>
    </DocSection>
  );
}

export function RowPinningDoc() {
  return (
    <DocSection id="docs-row-pinning" title="Row pinning">
      <p>
        Pinned rows stay visible at the top or bottom of the scroll area. Users pin from the cell context menu
        (right-click / long-press → "Pin Row to Top" / "Pin Row to Bottom").
      </p>
      <CodeBlock>{`// Uncontrolled: the table keeps the pinned keys
<BoltTable columns={columns} data={data} rowPinning />

// Controlled: you own the keys
const [pins, setPins] = useState<RowPinningConfig>({ top: ["summary"], bottom: [] });

<BoltTable
  columns={columns}
  data={data}
  rowPinning={pins}
  onRowPin={(key, where) =>
    setPins((prev) => ({
      top: where === "top" ? [...(prev.top ?? []), key] : (prev.top ?? []).filter((k) => k !== key),
      bottom: where === "bottom" ? [...(prev.bottom ?? []), key] : (prev.bottom ?? []).filter((k) => k !== key),
    }))
  }
/>`}</CodeBlock>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>Pinned rows are opaque (<C>pinnedRowBg</C> token) so scrolled rows don't show through.</li>
        <li>
          They aren't counted by pagination and appear on every client-side page. With server pagination add{" "}
          <C>keepPinnedRowsAcrossPages</C> to keep showing them on pages whose <C>data</C> doesn't include them.
        </li>
        <li>Pinned rows have no drag grip.</li>
        <li>
          Style them with <C>classNames.pinnedRow</C>/<C>styles.pinnedRow</C>.
        </li>
      </ul>
    </DocSection>
  );
}

export function DragDoc() {
  return (
    <DocSection id="docs-drag" title="Row & column drag">
      <H3>Columns</H3>
      <p>
        Columns are draggable by default: press a header and move the pointer at least 4px (a shorter press is a
        click, which sorts). The grip before the title is only a hint — the whole header is the handle. Dropping near
        the edges auto-scrolls. Pinned columns can't be dragged, and inside a column group columns only move among their
        siblings. <C>onColumnOrderChange(keys)</C> reports the new leaf order; <C>hideGripIcon</C> hides the hint;{" "}
        <C>icons.gripVertical</C> replaces it.
      </p>
      <H3>Rows</H3>
      <p>
        <C>rowDragEnabled</C> together with <C>onRowReorder</C> adds a grip column on the left. The indices refer to
        your <C>data</C> array — even when the table is filtered or paginated — so moving the item is always a plain
        array move. The table doesn't reorder anything itself.
      </p>
      <CodeBlock>{`function move<T>(list: T[], from: number, to: number): T[] {
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

<BoltTable
  columns={columns}
  data={tasks}
  rowKey="id"
  rowDragEnabled
  onRowReorder={(from, to) => setTasks((prev) => move(prev, from, to))}
/>`}</CodeBlock>
      <Callout type="info" title="Rows can't be dragged while sorted">
        While a sort is active the grips disappear (the column stays, so the layout doesn't jump): the sort decides
        the order, so a drop would reorder <C>data</C> without anything moving on screen. Clear the sort to drag again.
        Pinned rows and tree children have no grip.
      </Callout>
    </DocSection>
  );
}

export function GroupingDoc() {
  return (
    <DocSection id="docs-grouping" title="Grouping & aggregations">
      <p>
        <C>rowGrouping.groupBy</C> takes a column key and groups rows by that column's value. Each group gets a
        full-width header row (click anywhere on it to collapse) showing the value, the row count and any aggregates.
      </p>
      <CodeBlock>{`<BoltTable<Sale>
  columns={columns}
  data={sales}
  rowGrouping={{
    groupBy: "region",
    aggregations: {
      revenue: "sum",
      margin: "avg",
      orders: "count",
      topDeal: (values) => Math.max(...values.map(Number)),
    },
    defaultCollapsed: true,
  }}
/>`}</CodeBlock>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          Built-in aggregations: <C>sum</C>, <C>avg</C>, <C>min</C>, <C>max</C> (numbers only; other values are
          ignored, and <C>avg</C>/<C>min</C>/<C>max</C> of no numbers is empty) and <C>count</C> (rows in the group). A
          function receives the raw values of the group. Large groups (100k+ rows) are fine.
        </li>
        <li>
          Group keys are <C>String(value)</C>. Groups appear in the order their first row appears after sorting and
          filtering; rows inside a group keep the sort order.
        </li>
        <li>
          Uncontrolled collapse: <C>defaultCollapsed</C>, toggled per group. Controlled: pass{" "}
          <C>collapsedGroups</C> (a <C>Set&lt;string&gt;</C>) and update it from{" "}
          <C>onGroupToggle(groupKey, collapsed)</C> — which also fires in uncontrolled mode.
        </li>
        <li>
          <C>groupHeaderRender(groupKey, value, rows, aggregates, collapsed)</C> replaces the header content (the
          collapse chevron stays). Style headers with the <C>groupHeaderBg</C> token or{" "}
          <C>classNames.groupHeader</C>/<C>styles.groupHeader</C>.
        </li>
      </ul>
      <Callout type="info">
        Group header rows count as rows for client-side pagination, so a group can continue on the next page. For
        grouped views, consider <C>pagination={"{false}"}</C> — virtualization keeps large tables fast without it.
      </Callout>
    </DocSection>
  );
}

export function TreeDataDoc() {
  return (
    <DocSection id="docs-tree-data" title="Tree data">
      <p>
        <C>treeData</C> renders nested rows. Children are read from <C>childrenKey</C> (default <C>"children"</C>) and
        the expand toggle sits in the first data column, indented by <C>indentSize</C> (default 20px) per level.
      </p>
      <CodeBlock>{`interface FileNode {
  id: string;
  name: string;
  size: number;
  children?: FileNode[];
}

<BoltTable<FileNode>
  columns={columns}
  data={tree}
  rowKey="id" // every node, at every level, needs a unique key
  treeData={{ defaultExpandedKeys: ["src"], indentSize: 16 }}
/>`}</CodeBlock>
      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
        <li>
          Expansion: <C>defaultExpandAll</C> or <C>defaultExpandedKeys</C> (uncontrolled), or <C>expandedKeys</C> +{" "}
          <C>onExpandChange</C> (controlled). <C>expandIcon(expanded, record, level)</C> renders a custom toggle.
        </li>
        <li>
          Search, column filters, the filter builder and sorting apply to every level: a node is shown when it or a
          descendant matches, children of a matching node stay visible, and the path to every match opens while a
          filter is active (users can still collapse it). Sorting sorts siblings at each level.
        </li>
        <li>
          Callbacks (<C>onRowClick</C>, <C>onEdit</C>, <C>render</C>, selection…) receive your original node objects.
        </li>
        <li>Rows report <C>aria-level</C> and <C>aria-expanded</C>. Only top-level rows can be dragged.</li>
      </ul>
    </DocSection>
  );
}

export function EditingDoc() {
  return (
    <DocSection id="docs-editing" title="Editing">
      <p>
        Mark columns <C>editable</C> and pass <C>onEdit</C>. Users start editing by double-clicking a cell (or "Edit" in
        the cell context menu). Enter or blur commits, Escape cancels. The table never mutates <C>data</C>: update your
        state in <C>onEdit</C>, which only fires when the value actually changed.
      </p>
      <CodeBlock>{`const columns: ColumnType<Task>[] = [
  { key: "title", dataIndex: "title", title: "Title", editable: true },
  { key: "estimate", dataIndex: "estimate", title: "Estimate", editable: true, editorType: "number" },
  {
    key: "status",
    dataIndex: "status",
    title: "Status",
    editable: true,
    editorType: "select",
    editorOptions: [
      { label: "To do", value: "todo" },
      { label: "Done", value: "done" },
    ],
  },
  { key: "due", dataIndex: "due", title: "Due", editable: true, editorType: "date" },
  { key: "urgent", dataIndex: "urgent", title: "Urgent", editable: true, editorType: "toggle" },
];

const [tasks, setTasks] = useState(initialTasks);

<BoltTable<Task>
  columns={columns}
  data={tasks}
  rowKey="id"
  onEdit={(value, record, dataIndex) =>
    setTasks((prev) => prev.map((t) => (t.id === record.id ? { ...t, [dataIndex]: value } : t)))
  }
/>`}</CodeBlock>
      <PropTable
        rows={[
          { name: '"text"', type: "default", description: "Text input. If the cell held a number, the result is parsed back to a number." },
          { name: '"number"', type: "number input", description: "Returns a number; empty returns null." },
          { name: '"select"', type: "editorOptions", description: "Strings or { label, value }. Returns the option's original value (any type). Commits on change. A value that matches no option is left alone when dismissed." },
          { name: '"date"', type: "date input", description: "Returns the type the cell held: Date → Date, timestamp → timestamp, string → \"YYYY-MM-DD\". Clearing returns null (or \"\" for strings)." },
          { name: '"toggle"', type: "checkbox", description: "Commits on change; blur or Escape cancels." },
        ]}
      />
      <Callout type="warn" title="Columns with render are not editable">
        A column with a custom <C>render</C> never becomes editable (the editor would replace your rendering). Put the
        editable value in its own column, or render read-only.
      </Callout>
      <p>
        <C>onEdit(value, record, dataIndex, rowIndex)</C>: <C>dataIndex</C> is the column's <C>dataIndex</C> (or{" "}
        <C>key</C> when it has none); <C>rowIndex</C> is the row's position in the rendered list, so identify rows by{" "}
        <C>record</C> or its key rather than by index.
      </p>
    </DocSection>
  );
}

export function ContextMenusDoc() {
  return (
    <DocSection id="docs-context-menus" title="Context menus & copy">
      <H3>Header menu</H3>
      <p>
        Right-click a header (long-press on touch, Shift+F10 or the Menu key when focused). It contains sort, filter,
        pin left/right and hide, followed by your items: <C>columnContextMenuItems</C> on the table (every header) and{" "}
        <C>columnHeaderContextMenuItems</C> on a column (appended after the table-wide ones).
      </p>
      <CodeBlock>{`<BoltTable
  columns={columns}
  data={data}
  columnContextMenuItems={[
    {
      key: "describe",
      label: (columnKey) => "Describe " + columnKey,
      icon: <InfoIcon size={14} />,
      onClick: (columnKey) => openStats(columnKey),
    },
  ]}
/>`}</CodeBlock>
      <H3>Cell menu</H3>
      <p>
        A cell's menu opens on right-click or a 500ms long-press — only when it has something to show: row pinning (
        <C>rowPinning</C>), "Edit" (editable column + <C>onEdit</C>), "Copy" (<C>copy</C> on the column) or the column's{" "}
        <C>columnCellContextMenuItems</C>. Otherwise the browser's own menu appears.
      </p>
      <CodeBlock>{`{
  key: "email",
  dataIndex: "email",
  title: "Email",
  copy: true, // or (value, record, index) => string
  columnCellContextMenuItems: [
    {
      key: "mail",
      label: "Send email",
      onClick: (columnKey, record) => (window.location.href = "mailto:" + record.email),
    },
    { key: "delete", label: "Delete user", danger: true, onClick: (_, record) => remove(record.id) },
  ],
}`}</CodeBlock>
      <p>
        Item <C>label</C> and <C>icon</C> may be functions of <C>(columnKey, record, rowIndex)</C>; <C>disabled</C>{" "}
        grays an item out and <C>danger</C> colors it. <C>styles.contextMenuItem</C> styles every item.
      </p>
      <H3>Copy</H3>
      <p>
        <C>copy: true</C> copies the same text the cell shows by default (objects as JSON, dates localized). Pass a
        function for custom text. Copy uses the Clipboard API and falls back to a legacy method on insecure (HTTP)
        origins; <C>onCopy(text, columnKey, record, rowIndex)</C> fires only when copying succeeded.
      </p>
      <H3>Keyboard</H3>
      <p>
        Menus take focus when they open: arrow keys, Home and End move between items, Enter activates, Tab or Escape
        closes and returns focus. Menus also close on outside click, scroll and window resize, and position themselves
        to stay inside the viewport.
      </p>
    </DocSection>
  );
}

export function LoadingDoc() {
  return (
    <DocSection id="docs-loading" title="Loading & infinite scroll">
      <H3>Loading states</H3>
      <PropTable
        rows={[
          { name: "isLoading", type: "boolean", default: "false", description: "No rows: skeleton rows (page size when paginated, otherwise loadingCellsCount). With rows and no pagination: 5 skeleton rows appended at the bottom (infinite scroll). With rows and pagination: the rows stay as they are." },
          { name: "layoutLoading", type: "boolean", default: "false", description: "Full skeleton including headers, e.g. while columns are still loading." },
          { name: "loadingCellsCount", type: "number", default: "15", description: "Skeleton rows when not paginated." },
          { name: "emptyRenderer", type: "ReactNode", description: "Shown when there are no rows and nothing is loading. Default: locale.noData." },
          { name: "ColumnType.shimmerRender", type: "() => ReactNode", description: "Custom skeleton for one column's cells." },
        ]}
      />
      <H3>Infinite scroll</H3>
      <p>
        <C>onEndReached</C> fires when the user scrolls within <C>onEndReachedThreshold</C> rows (default 5) of the
        end. It fires once, then not again until <C>data</C> or <C>isLoading</C> changes, and never while{" "}
        <C>isLoading</C> is true — so set <C>isLoading</C> while fetching. It
        also fires when the loaded rows don't fill the viewport or a filter leaves too few rows to scroll, but only
        after new rows arrived, so an exhausted source doesn't loop. Setting <C>onEndReached</C> keeps pagination off
        unless you pass <C>pagination</C>.
      </p>
      <CodeBlock>{`const PAGE = 50;
const [rows, setRows] = useState<Item[]>([]);
const [loading, setLoading] = useState(false);
const [hasMore, setHasMore] = useState(true);

const loadMore = useCallback(async () => {
  if (!hasMore) return;
  setLoading(true);
  const next = await fetchItems({ offset: rows.length, limit: PAGE });
  setRows((prev) => [...prev, ...next]);
  setHasMore(next.length === PAGE);
  setLoading(false);
}, [rows.length, hasMore]);

// onEndReached doesn't fire for an empty table: load the first batch yourself.
useEffect(() => {
  loadMore();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

<BoltTable
  columns={columns}
  data={rows}
  rowKey="id"
  isLoading={loading}
  onEndReached={loadMore}
  onEndReachedThreshold={10}
/>`}</CodeBlock>
      <H3>Lazy cells</H3>
      <p>
        <C>lazyLoad: (record) =&gt; Promise&lt;value&gt;</C> on a column loads that cell asynchronously, showing a
        skeleton until it resolves; the value then goes through <C>render</C>. Each row object is loaded once
        (scrolling back doesn't refetch); pass a new row object to load it again. Failed loads retry the next time the
        row renders.
      </p>
    </DocSection>
  );
}
