import type { ComponentType } from "react";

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

export const docGroups: DocGroup[] = [];
