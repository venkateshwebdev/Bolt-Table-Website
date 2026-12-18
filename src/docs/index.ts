import type { ComponentType } from "react";
import { ApiAITypesDoc, ApiColumnDoc, ApiConfigsDoc, ApiMenuItemsDoc, ApiPropsDoc } from "./api";
import { InstallationDoc, NextjsDoc, OverviewDoc, SizingDoc, TypeScriptDoc } from "./getting-started";
import { AccessibilityDoc, AIDoc, PerformanceDoc } from "./guides-advanced";
import { ColumnsDoc, FilteringDoc, PaginationDoc, ServerSideDoc, SortingDoc } from "./guides-data";
import {
  ConditionalFormattingDoc,
  IconsDoc,
  LocalizationDoc,
  PersistenceDoc,
  StylingDoc,
  ThemingDoc,
  ToolbarDoc,
} from "./guides-look";
import {
  ContextMenusDoc,
  DragDoc,
  EditingDoc,
  ExpandableDoc,
  GroupingDoc,
  LoadingDoc,
  RowPinningDoc,
  SelectionDoc,
  TreeDataDoc,
} from "./guides-rows";
import { ChangelogDoc, MigrationDoc } from "./migration";

export interface DocDef {
  id: string;
  title: string;
  isNew?: boolean;
  Component: ComponentType;
}

export interface DocGroup {
  title: string;
  docs: DocDef[];
}

export const docGroups: DocGroup[] = [
  {
    title: "Getting started",
    docs: [
      { id: "docs-overview", title: "Overview", Component: OverviewDoc },
      { id: "docs-installation", title: "Installation", Component: InstallationDoc },
      { id: "docs-sizing", title: "Sizing & height", Component: SizingDoc },
      { id: "docs-nextjs", title: "Next.js & SSR", Component: NextjsDoc },
      { id: "docs-typescript", title: "TypeScript", Component: TypeScriptDoc },
    ],
  },
  {
    title: "Data",
    docs: [
      { id: "docs-columns", title: "Columns", Component: ColumnsDoc },
      { id: "docs-sorting", title: "Sorting", Component: SortingDoc },
      { id: "docs-filtering", title: "Filtering & search", Component: FilteringDoc },
      { id: "docs-pagination", title: "Pagination", Component: PaginationDoc },
      { id: "docs-server-side", title: "Server-side data", isNew: true, Component: ServerSideDoc },
    ],
  },
  {
    title: "Rows",
    docs: [
      { id: "docs-selection", title: "Row selection", Component: SelectionDoc },
      { id: "docs-expandable", title: "Expandable & master-detail", Component: ExpandableDoc },
      { id: "docs-row-pinning", title: "Row pinning", Component: RowPinningDoc },
      { id: "docs-drag", title: "Row & column drag", Component: DragDoc },
      { id: "docs-grouping", title: "Grouping & aggregations", Component: GroupingDoc },
      { id: "docs-tree-data", title: "Tree data", Component: TreeDataDoc },
      { id: "docs-editing", title: "Editing", Component: EditingDoc },
      { id: "docs-context-menus", title: "Context menus & copy", Component: ContextMenusDoc },
      { id: "docs-loading", title: "Loading & infinite scroll", Component: LoadingDoc },
    ],
  },
  {
    title: "Layout & state",
    docs: [
      { id: "docs-toolbar", title: "Toolbar & status bar", Component: ToolbarDoc },
      { id: "docs-persistence", title: "Column persistence", Component: PersistenceDoc },
    ],
  },
  {
    title: "Look & feel",
    docs: [
      { id: "docs-theming", title: "Theming", isNew: true, Component: ThemingDoc },
      { id: "docs-styling", title: "Styling", Component: StylingDoc },
      { id: "docs-conditional-formatting", title: "Conditional formatting", Component: ConditionalFormattingDoc },
      { id: "docs-icons", title: "Icons", Component: IconsDoc },
      { id: "docs-localization", title: "Localization", isNew: true, Component: LocalizationDoc },
    ],
  },
  {
    title: "Advanced",
    docs: [
      { id: "docs-ai", title: "AI mode", Component: AIDoc },
      { id: "docs-performance", title: "Performance", Component: PerformanceDoc },
      { id: "docs-accessibility", title: "Accessibility & keyboard", Component: AccessibilityDoc },
    ],
  },
  {
    title: "API reference",
    docs: [
      { id: "docs-api-props", title: "BoltTable props", Component: ApiPropsDoc },
      { id: "docs-api-column", title: "ColumnType", Component: ApiColumnDoc },
      { id: "docs-api-configs", title: "Config objects", Component: ApiConfigsDoc },
      { id: "docs-api-menu-items", title: "Context menu items", Component: ApiMenuItemsDoc },
      { id: "docs-api-ai-types", title: "AI types", Component: ApiAITypesDoc },
    ],
  },
  {
    title: "Upgrading",
    docs: [
      { id: "docs-migration", title: "Upgrading to 0.3", isNew: true, Component: MigrationDoc },
      { id: "docs-changelog", title: "Changelog", Component: ChangelogDoc },
    ],
  },
];
