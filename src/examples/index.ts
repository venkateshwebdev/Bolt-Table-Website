import { coreExamples } from "./core";
import { columnExamples } from "./columns";
import { rowExamples } from "./rows";
import { displayExamples } from "./display";
import type { ExampleGroup } from "./types";

export const exampleGroups: ExampleGroup[] = [
  { title: "Data", examples: coreExamples },
  { title: "Columns", examples: columnExamples },
  { title: "Rows", examples: rowExamples },
  { title: "Look & extras", examples: displayExamples },
];
