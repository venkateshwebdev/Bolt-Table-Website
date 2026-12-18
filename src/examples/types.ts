import type { ComponentType } from "react";

/** One live demo in the Examples tab. */
export interface ExampleDef {
  /** DOM id / anchor, e.g. "example-pagination". */
  id: string;
  /** Short label for the sidebar. */
  label: string;
  /** Marks features added or changed in 0.3.x. */
  isNew?: boolean;
  Component: ComponentType;
}

export interface ExampleGroup {
  title: string;
  examples: ExampleDef[];
}
