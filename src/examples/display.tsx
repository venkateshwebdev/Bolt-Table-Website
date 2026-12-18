import { useMemo, useState, type Key, type ReactNode } from "react";
import {
  BoltTable,
  lightTheme,
  type AIResponse,
  type BoltTableIcons,
  type BoltTableLocale,
  type BoltTableTheme,
  type BoltTableThemeOverrides,
  type CellContextMenuItem,
  type ClassNamesTypes,
  type ColumnType,
  type ConditionalFormatRule,
  type StylesTypes,
} from "bolt-table";
import {
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowLeftToLine,
  ArrowRight,
  ArrowRightToLine,
  ArrowUpNarrowWide,
  CircleX,
  ClipboardCopy,
  Columns3,
  Download,
  ExternalLink,
  EyeOff,
  GripHorizontal,
  Inbox,
  ListFilter,
  ListX,
  LoaderCircle,
  Pause,
  PencilLine,
  Pin,
  PinOff,
  Play,
  RefreshCw,
  Search,
  SendHorizontal,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { C, Callout, CodeBlock, DemoFrame, ExampleSection, ToggleButton } from "@/site/ui";
import { useTableTheme } from "@/site/theme";
import { CODE_TYPES, ExpandedRowContent, allData, buildColumns, data50, fullCode, type Monitor } from "@/site/monitor";
import { mockAIInsights, mockAIQuery } from "@/site/mockAI";
import { cn } from "@/lib/utils";
import type { ExampleDef } from "./types";

// ─── Shared helpers ──────────────────────────────────────────────────────────

/** Monitor columns without custom styling, so cell text follows the table's theme tokens. */
const PLAIN_COLUMNS: ColumnType<Monitor>[] = [
  { key: "name", dataIndex: "name", title: "Monitor", width: 190, defaultPinned: "left" },
  { key: "status", dataIndex: "status", title: "Status", width: 110 },
  { key: "region", dataIndex: "region", title: "Region", width: 130 },
  { key: "latency", dataIndex: "latency", title: "Latency", width: 110, align: "right", render: (v) => `${v as number} ms` },
  { key: "uptime", dataIndex: "uptime", title: "Uptime", width: 110, align: "right", render: (v) => `${(v as number).toFixed(2)}%` },
  { key: "url", dataIndex: "url", title: "Endpoint", width: 280 },
];

const CODE_PLAIN_COLUMNS = `const columns: ColumnType<Monitor>[] = [
  { key: "name",    dataIndex: "name",    title: "Monitor",  width: 190, defaultPinned: "left" },
  { key: "status",  dataIndex: "status",  title: "Status",   width: 110 },
  { key: "region",  dataIndex: "region",  title: "Region",   width: 130 },
  { key: "latency", dataIndex: "latency", title: "Latency",  width: 110, align: "right", render: (v) => \`\${v as number} ms\` },
  { key: "uptime",  dataIndex: "uptime",  title: "Uptime",   width: 110, align: "right", render: (v) => \`\${(v as number).toFixed(2)}%\` },
  { key: "url",     dataIndex: "url",     title: "Endpoint", width: 280 },
];`;

/** Like `fullCode`, but with any columns definition. */
function snippet(
  body: string,
  opts: { columns?: string; imports?: string; reactImports?: string; extra?: string; types?: string; props?: string } = {},
) {
  const lines = [
    opts.reactImports ? `import { ${opts.reactImports} } from "react";` : null,
    opts.imports ?? `import { BoltTable, type ColumnType } from "bolt-table";`,
    "",
    opts.types ?? CODE_TYPES,
    "",
    opts.columns ?? CODE_PLAIN_COLUMNS,
    opts.extra ? `\n${opts.extra}` : null,
    "",
    `export default function Example(${opts.props ?? "{ data }: { data: Monitor[] }"}) {`,
    body,
    `}`,
  ];
  return lines.filter((l) => l !== null).join("\n");
}

/** `{ a: "x", b: "y" }` as indented source. */
function objectCode(obj: object, indent = "  ") {
  const entries = Object.entries(obj).map(([k, val]) => `${indent}${k}: ${JSON.stringify(val)},`);
  return `{\n${entries.join("\n")}\n}`;
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

// ─── 1. Theming ──────────────────────────────────────────────────────────────

type Scheme = "auto" | "light" | "dark";

const ACCENTS: { label: string; value?: string; swatch: string }[] = [
  { label: "Default", swatch: "#1890ff" },
  { label: "#e11d48", value: "#e11d48", swatch: "#e11d48" },
  { label: "#10b981", value: "#10b981", swatch: "#10b981" },
  { label: "oklch(0.6 0.2 290)", value: "oklch(0.6 0.2 290)", swatch: "oklch(0.6 0.2 290)" },
  { label: "var(--chart-3)", value: "var(--chart-3)", swatch: "var(--chart-3)" },
];

interface ThemePreset {
  id: string;
  label: string;
  scheme: "light" | "dark";
  accent: string;
  className?: string;
  overrides: BoltTableThemeOverrides;
}

const PRESETS: ThemePreset[] = [
  {
    id: "indigoNight",
    label: "Indigo night",
    scheme: "dark",
    accent: "#818cf8",
    overrides: {
      background: "#0b1020",
      text: "#e2e8f0",
      textMuted: "#94a3b8",
      border: "rgba(148, 163, 184, 0.16)",
      headerBg: "#111833",
      pinnedColumnBg: "#111833",
      footerBg: "#111833",
      rowHoverBg: "rgba(129, 140, 248, 0.08)",
      menuBg: "#131a35",
      radius: "8px",
    },
  },
  {
    id: "paper",
    label: "Paper",
    scheme: "light",
    accent: "#b45309",
    overrides: {
      background: "#fbf8f1",
      text: "#3b3226",
      textMuted: "#8a7d6b",
      border: "#e7dfcf",
      headerBg: "#f3ede0",
      headerText: "#5c4a32",
      pinnedColumnBg: "#f3ede0",
      footerBg: "#f3ede0",
      rowHoverBg: "#f3ecdd",
      menuBg: "#fffdf8",
      radius: "2px",
    },
  },
  {
    id: "terminal",
    label: "Terminal",
    scheme: "dark",
    accent: "#33ff66",
    className: "font-mono",
    overrides: {
      background: "#000000",
      text: "#33ff66",
      textMuted: "#1f9e40",
      border: "rgba(51, 255, 102, 0.22)",
      accentContrast: "#000000",
      headerBg: "#041a0a",
      headerText: "#7dffa0",
      pinnedColumnBg: "#041a0a",
      footerBg: "#041a0a",
      rowHoverBg: "rgba(51, 255, 102, 0.08)",
      rowSelectedBg: "rgba(51, 255, 102, 0.16)",
      menuBg: "#020d05",
      radius: "0px",
    },
  },
];

const THEME_TOKENS = Object.keys(lightTheme) as (keyof BoltTableTheme)[];

function ThemingExample() {
  const siteTheme = useTableTheme();
  const [scheme, setScheme] = useState<Scheme | null>(null);
  const [accent, setAccent] = useState<string | undefined>(undefined);
  const [presetId, setPresetId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Key[]>(["mon-002", "mon-004"]);
  const preset = PRESETS.find((p) => p.id === presetId);
  const theme = scheme ?? siteTheme;

  const choosePreset = (p: ThemePreset | null) => {
    setPresetId(p?.id ?? null);
    setScheme(p?.scheme ?? null);
    setAccent(p?.accent);
  };

  const props = [
    `      theme="${theme}"`,
    accent ? `      accentColor="${accent}"` : null,
    preset ? `      themeOverrides={${preset.id}}` : null,
    preset?.className ? `      className="${preset.className}"` : null,
  ].filter(Boolean);

  const code = snippet(
    `  const [selected, setSelected] = useState<React.Key[]>([]);
  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
${props.join("\n")}
      rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys) }}
    />
  );`,
    {
      reactImports: "useState",
      imports: preset
        ? `import { BoltTable, type BoltTableThemeOverrides, type ColumnType } from "bolt-table";`
        : undefined,
      extra: preset
        ? `// Unset tokens keep their light/dark default; derived ones (selection, checkboxes, sort icons…) follow the accent.
const ${preset.id}: BoltTableThemeOverrides = ${objectCode(preset.overrides)};`
        : undefined,
    },
  );

  return (
    <ExampleSection
      id="example-theming"
      title="Theming"
      isNew
      description={
        <>
          <C>theme</C> picks the base palette (<C>"auto"</C> follows the OS), <C>accentColor</C> takes any CSS color and
          recolors everything derived from it, and <C>themeOverrides</C> sets individual tokens. Pick a preset, then try
          another accent on top of it — select rows, sort a column or open a header menu to see the tokens at work.
        </>
      }
      toolbar={
        <div className="flex flex-col gap-2 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground w-14">theme</span>
            {(["auto", "light", "dark"] as const).map((s) => (
              <ToggleButton key={s} active={theme === s} onClick={() => setScheme(s)}>
                {s}
              </ToggleButton>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground w-14">accent</span>
            {ACCENTS.map((a) => (
              <ToggleButton key={a.label} active={accent === a.value} onClick={() => setAccent(a.value)}>
                <span className="inline-block size-3 rounded-full border border-black/10" style={{ background: a.swatch }} />
                <span className="font-mono">{a.label}</span>
              </ToggleButton>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground w-14">preset</span>
            <ToggleButton active={!preset} onClick={() => choosePreset(null)}>
              None
            </ToggleButton>
            {PRESETS.map((p) => (
              <ToggleButton key={p.id} active={presetId === p.id} onClick={() => choosePreset(p)}>
                {p.label}
              </ToggleButton>
            ))}
          </div>
        </div>
      }
      code={code}
    >
      <DemoFrame height={460}>
        <BoltTable<Monitor>
          columns={PLAIN_COLUMNS}
          data={data50}
          rowKey="id"
          theme={theme}
          accentColor={accent}
          themeOverrides={preset?.overrides}
          className={preset?.className}
          rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys) }}
        />
      </DemoFrame>
      <Callout title="Theme tokens are --bt-* CSS variables">
        <p>
          Every color is a token, exposed as a CSS custom property scoped to one table instance — two tables on a page
          never overwrite each other, and menus/popovers inherit their table's tokens. Set them with{" "}
          <C>themeOverrides</C> (camelCase keys) or from your own CSS on a class you pass to <C>className</C>, e.g.{" "}
          <C>{".orders { --bt-accent: #7c3aed; }"}</C> (with Tailwind v4 utilities, add <C>!</C> — see the next
          example). <C>themeOverrides</C> and <C>accentColor</C> are applied inline, so they win
          over values set from a class. The light/dark defaults are exported as <C>lightTheme</C> / <C>darkTheme</C>.
        </p>
        <div className="flex flex-wrap gap-1 pt-2">
          {THEME_TOKENS.map((t) => (
            <span key={t} className="rounded border bg-background px-1.5 py-0.5 font-mono text-[11px]" title={t}>
              --bt-{kebab(t)}
            </span>
          ))}
        </div>
      </Callout>
    </ExampleSection>
  );
}

// ─── 2. Styling with classNames / styles ─────────────────────────────────────

// Tailwind v4 emits utilities inside \`@layer utilities\`, and unlayered CSS (like the table's scoped stylesheet)
// beats layered CSS whatever the specificity. So utilities that set a property the stylesheet also sets
// (theme variables, cell padding, button background/radius/color) need Tailwind's \`!\` suffix.
const STYLED_WRAPPER =
  "[--bt-accent:#7c3aed]! [--bt-header-bg:#f5f3ff]! [--bt-header-text:#5b21b6]! [--bt-border:rgba(124,58,237,0.16)]! [--bt-row-hover-bg:rgba(124,58,237,0.06)]! [--bt-footer-bg:#faf8ff]! dark:[--bt-accent:#a78bfa]! dark:[--bt-header-bg:#1e1b4b]! dark:[--bt-header-text:#c4b5fd]! dark:[--bt-footer-bg:#13112b]! dark:[--bt-border:rgba(167,139,250,0.18)]!";

const STYLED_CLASSNAMES: ClassNamesTypes = {
  // Properties the stylesheet doesn't set: plain utilities work.
  header: "uppercase tracking-wider text-[11px]",
  toolbar: "bg-violet-50/60 dark:bg-violet-950/20",
  searchInput: "placeholder:italic",
  paginationInfo: "font-mono text-xs",
  // Properties the stylesheet does set: add `!`.
  cell: "px-4!",
  paginationButton: "rounded-full!",
  paginationActiveButton: "bg-violet-600! text-white! hover:bg-violet-700! dark:bg-violet-500! dark:hover:bg-violet-600!",
};

const STYLED_STYLES: StylesTypes = {
  header: { padding: "0 16px", fontWeight: 600 },
};

function StylingExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [styled, setStyled] = useState(true);
  return (
    <ExampleSection
      id="example-styling"
      title="Styling with classNames & styles"
      description={
        <>
          <C>classNames</C> puts your classes on specific parts — <C>header</C>, <C>cell</C>, <C>row</C>,{" "}
          <C>toolbar</C>, <C>searchInput</C>, <C>pagination</C>, <C>paginationActiveButton</C> and more — and{" "}
          <C>styles</C> takes inline styles for the same parts. Colors are <C>--bt-*</C> variables, which a class can set
          too: here the purple palette comes from Tailwind arbitrary properties on <C>className</C>.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={styled} onClick={() => setStyled(true)}>
            Styled
          </ToggleButton>
          <ToggleButton active={!styled} onClick={() => setStyled(false)}>
            Defaults
          </ToggleButton>
        </>
      }
      code={fullCode(
        `  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      // Theme tokens from Tailwind arbitrary properties (dark: variants work too).
      // The trailing ! is needed with Tailwind v4 — see the note below the demo.
      className="${STYLED_WRAPPER}"
      classNames={classNames}
      styles={styles}
    />
  );`,
        {
          imports: `import { BoltTable, type ClassNamesTypes, type ColumnType, type StylesTypes } from "bolt-table";`,
          extra: `const classNames: ClassNamesTypes = {
  // Properties the built-in stylesheet doesn't set: plain utilities work.
  header: "${STYLED_CLASSNAMES.header}",
  toolbar: "${STYLED_CLASSNAMES.toolbar}",
  searchInput: "${STYLED_CLASSNAMES.searchInput}",
  paginationInfo: "${STYLED_CLASSNAMES.paginationInfo}",
  // Properties it does set (padding, radius, background, color): Tailwind v4 needs \`!\`.
  cell: "${STYLED_CLASSNAMES.cell}",
  paginationButton: "${STYLED_CLASSNAMES.paginationButton}",
  paginationActiveButton: "${STYLED_CLASSNAMES.paginationActiveButton}",
};

// Header cells, the toolbar and the footer set layout (padding, borders) inline — change those with \`styles\`.
const styles: StylesTypes = {
  header: { padding: "0 16px", fontWeight: 600 },
};`,
        },
      )}
    >
      <DemoFrame height={500}>
        <BoltTable<Monitor>
          key={styled ? "styled" : "plain"}
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          className={styled ? STYLED_WRAPPER : undefined}
          classNames={styled ? STYLED_CLASSNAMES : undefined}
          styles={styled ? STYLED_STYLES : undefined}
        />
      </DemoFrame>
      <Callout type="tip" title="Which knob for what (and why the !)">
        <p>
          The built-in stylesheet is scoped to each table and wrapped in <C>:where()</C>, so it has zero specificity: a
          class from plain CSS or CSS modules overrides it without <C>!important</C>. Tailwind v4 is different — it puts
          utilities in <C>@layer utilities</C>, and unlayered rules beat layered ones regardless of specificity. Utilities
          for properties the stylesheet doesn't touch (text size, letter-spacing, the toolbar background…) just work;
          for ones it does set (theme variables, cell padding, button background, radius and color) add Tailwind's{" "}
          <C>!</C> suffix, or use <C>themeOverrides</C> / <C>styles</C>.
        </p>
        <p className="pt-2">
          Header cells, the toolbar, the pagination footer and the status bar set their padding, borders and
          backgrounds inline, so change those with <C>styles</C> (merged last) or the matching token (<C>headerBg</C>,{" "}
          <C>footerBg</C>…). Row and cell colors are best set with tokens, <C>rowStyle</C> or{" "}
          <C>conditionalFormatting</C> styles.
        </p>
      </Callout>
    </ExampleSection>
  );
}

// ─── 3. Conditional formatting ───────────────────────────────────────────────

interface RuleDef {
  id: string;
  label: string;
  rule: ConditionalFormatRule<Monitor>;
  code: string;
}

const CF_RULES: RuleDef[] = [
  {
    id: "slow",
    label: "Latency > 300 → red text",
    rule: {
      columns: ["latency"],
      condition: (v) => (v as number) > 300,
      className: "text-red-600 dark:text-red-400 font-semibold",
    },
    code: `  // Cell rule: only the latency cell, styled with a class.
  {
    columns: ["latency"],
    condition: (value) => (value as number) > 300,
    className: "text-red-600 dark:text-red-400 font-semibold",
  },`,
  },
  {
    id: "fast",
    label: "Latency < 80 → green text",
    rule: {
      columns: ["latency"],
      condition: (v) => (v as number) < 80,
      className: "text-emerald-600 dark:text-emerald-400",
    },
    code: `  {
    columns: ["latency"],
    condition: (value) => (value as number) < 80,
    className: "text-emerald-600 dark:text-emerald-400",
  },`,
  },
  {
    id: "uptime",
    label: "Uptime < 97% → amber cell",
    rule: {
      columns: ["uptime"],
      condition: (v) => (v as number) < 97,
      style: { backgroundColor: "rgba(245, 158, 11, 0.18)" },
    },
    code: `  // Cell rule with an inline style.
  {
    columns: ["uptime"],
    condition: (value) => (value as number) < 97,
    style: { backgroundColor: "rgba(245, 158, 11, 0.18)" },
  },`,
  },
  {
    id: "down",
    label: "Status down → red row",
    rule: {
      applyToRow: true,
      condition: (_, record) => record.status === "down",
      style: { backgroundColor: "rgba(239, 68, 68, 0.1)" },
    },
    code: `  // Row rule: a plain background color also tints pinned cells.
  {
    applyToRow: true,
    condition: (_, record) => record.status === "down",
    style: { backgroundColor: "rgba(239, 68, 68, 0.1)" },
  },`,
  },
  {
    id: "paused",
    label: "Status paused → faded row",
    rule: {
      applyToRow: true,
      columns: ["status"],
      condition: (v) => v === "paused",
      className: "opacity-50",
    },
    code: `  // Row rule that tests a column's value (any listed column matching applies it).
  {
    applyToRow: true,
    columns: ["status"],
    condition: (value) => value === "paused",
    className: "opacity-50",
  },`,
  },
];

function ConditionalFormattingExample() {
  const theme = useTableTheme();
  const [active, setActive] = useState<string[]>(CF_RULES.map((r) => r.id));
  const rules = useMemo(() => CF_RULES.filter((r) => active.includes(r.id)).map((r) => r.rule), [active]);
  const activeDefs = CF_RULES.filter((r) => active.includes(r.id));
  const toggle = (id: string) => setActive((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  return (
    <ExampleSection
      id="example-conditional-formatting"
      title="Conditional formatting"
      description={
        <>
          Declarative rules in <C>conditionalFormatting</C>: each has a <C>condition(value, record, columnKey)</C> and a{" "}
          <C>className</C> and/or <C>style</C>. Limit a rule to some cells with <C>columns</C>, or set{" "}
          <C>applyToRow</C> to style the whole row. Toggle rules below; matching re-evaluates as data, sorting or
          filters change.
        </>
      }
      toolbar={CF_RULES.map((r) => (
        <ToggleButton key={r.id} active={active.includes(r.id)} onClick={() => toggle(r.id)}>
          {r.label}
        </ToggleButton>
      ))}
      code={snippet(
        `  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      conditionalFormatting={rules}
    />
  );`,
        {
          imports: `import { BoltTable, type ColumnType, type ConditionalFormatRule } from "bolt-table";`,
          extra: `const rules: ConditionalFormatRule<Monitor>[] = [\n${activeDefs.map((r) => r.code).join("\n")}\n];`,
        },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={PLAIN_COLUMNS}
          data={data50}
          rowKey="id"
          theme={theme}
          conditionalFormatting={rules}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 4. Editable cells ───────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  released: string; // YYYY-MM-DD
  inStock: boolean;
}

const PRODUCTS: Product[] = [
  { id: "p1", name: "Aurora Laptop 14", price: 1299, category: "laptop", released: "2024-03-12", inStock: true },
  { id: "p2", name: "Aurora Laptop 16", price: 1799, category: "laptop", released: "2024-03-12", inStock: false },
  { id: "p3", name: "Pixel Slate", price: 649, category: "tablet", released: "2023-10-04", inStock: true },
  { id: "p4", name: "Nimbus Phone", price: 899, category: "phone", released: "2024-09-20", inStock: true },
  { id: "p5", name: "Nimbus Phone Mini", price: 699, category: "phone", released: "2024-09-20", inStock: true },
  { id: "p6", name: "Echo Buds", price: 179, category: "accessory", released: "2023-05-18", inStock: false },
  { id: "p7", name: "Orbit Watch", price: 349, category: "wearable", released: "2024-01-30", inStock: true },
  { id: "p8", name: "Dock Pro", price: 229, category: "accessory", released: "2022-11-02", inStock: true },
  { id: "p9", name: "Canvas Pen", price: 99, category: "accessory", released: "2023-10-04", inStock: true },
  { id: "p10", name: "Pixel Slate Pro", price: 1099, category: "tablet", released: "2025-02-14", inStock: false },
];

const PRODUCT_COLUMNS: ColumnType<Product>[] = [
  { key: "name", dataIndex: "name", title: "Product", width: 200, editable: true },
  { key: "price", dataIndex: "price", title: "Price ($)", width: 110, align: "right", editable: true, editorType: "number" },
  {
    key: "category",
    dataIndex: "category",
    title: "Category",
    width: 140,
    editable: true,
    editorType: "select",
    editorOptions: [
      { label: "Laptop", value: "laptop" },
      { label: "Phone", value: "phone" },
      { label: "Tablet", value: "tablet" },
      { label: "Wearable", value: "wearable" },
      { label: "Accessory", value: "accessory" },
    ],
  },
  { key: "released", dataIndex: "released", title: "Released", width: 140, editable: true, editorType: "date" },
  { key: "inStock", dataIndex: "inStock", title: "In stock", width: 110, editable: true, editorType: "toggle" },
  { key: "id", dataIndex: "id", title: "SKU", width: 90 },
];

const CODE_PRODUCT = `interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  released: string; // YYYY-MM-DD
  inStock: boolean;
}`;

const CODE_PRODUCT_COLUMNS = `// Editable columns use the default text rendering — a custom \`render\` turns editing off.
const columns: ColumnType<Product>[] = [
  { key: "name",     dataIndex: "name",     title: "Product",   width: 200, editable: true },
  { key: "price",    dataIndex: "price",    title: "Price ($)", width: 110, align: "right", editable: true, editorType: "number" },
  {
    key: "category",
    dataIndex: "category",
    title: "Category",
    width: 140,
    editable: true,
    editorType: "select",
    // Plain strings work too: ["laptop", "phone", …]. The cell receives the option's \`value\`.
    editorOptions: [
      { label: "Laptop", value: "laptop" },
      { label: "Phone", value: "phone" },
      { label: "Tablet", value: "tablet" },
      { label: "Wearable", value: "wearable" },
      { label: "Accessory", value: "accessory" },
    ],
  },
  { key: "released", dataIndex: "released", title: "Released",  width: 140, editable: true, editorType: "date" },
  { key: "inStock",  dataIndex: "inStock",  title: "In stock",  width: 110, editable: true, editorType: "toggle" },
  { key: "id",       dataIndex: "id",       title: "SKU",       width: 90 },
];`;

function EditableExample() {
  const theme = useTableTheme();
  const [rows, setRows] = useState(PRODUCTS);
  const [lastEdit, setLastEdit] = useState<string | null>(null);
  return (
    <ExampleSection
      id="example-editable"
      title="Editable cells"
      isNew
      description={
        <>
          Double-click a cell (or right-click → Edit) to edit it. Columns opt in with <C>editable</C> and pick an{" "}
          <C>editorType</C>: <C>text</C>, <C>number</C>, <C>select</C> (with <C>editorOptions</C>), <C>date</C> or{" "}
          <C>toggle</C>. Enter or blur commits, Escape cancels. The table never mutates your data — it calls{" "}
          <C>onEdit(value, record, dataIndex, rowIndex)</C> and you update state.
        </>
      }
      toolbar={
        <>
          <span className="text-xs text-muted-foreground font-mono">{lastEdit ?? "onEdit: double-click a cell"}</span>
          {rows !== PRODUCTS && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setRows(PRODUCTS);
                setLastEdit(null);
              }}
            >
              Reset
            </Button>
          )}
        </>
      }
      code={snippet(
        `  const [rows, setRows] = useState(initialProducts);

  return (
    <BoltTable<Product>
      columns={columns}
      data={rows}
      rowKey="id"
      onEdit={(value, record, dataIndex) =>
        setRows((prev) => prev.map((r) => (r.id === record.id ? { ...r, [dataIndex]: value } : r)))
      }
    />
  );`,
        {
          reactImports: "useState",
          types: CODE_PRODUCT,
          columns: CODE_PRODUCT_COLUMNS,
          props: "{ initialProducts }: { initialProducts: Product[] }",
        },
      )}
    >
      <DemoFrame height={420}>
        <BoltTable<Product>
          columns={PRODUCT_COLUMNS}
          data={rows}
          rowKey="id"
          theme={theme}
          onEdit={(value, record, dataIndex) => {
            setRows((prev) => prev.map((r) => (r.id === record.id ? { ...r, [dataIndex]: value } : r)));
            setLastEdit(`onEdit(${JSON.stringify(value)}, ${record.name}, "${dataIndex}")`);
          }}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 5. Copy & cell context menu ─────────────────────────────────────────────

const CODE_COPY_COLUMNS = `const columns: ColumnType<Monitor>[] = [
  {
    key: "name",
    dataIndex: "name",
    title: "Monitor",
    width: 200,
    copy: true, // copies the raw value
    columnCellContextMenuItems: menuItems,
  },
  { key: "status",  dataIndex: "status",  title: "Status",   width: 110 },
  // A function decides what lands on the clipboard.
  { key: "url",     dataIndex: "url",     title: "Endpoint", width: 280, copy: (value) => \`curl -I \${String(value)}\` },
  {
    key: "latency",
    dataIndex: "latency",
    title: "Latency",
    width: 110,
    align: "right",
    render: (v) => \`\${v as number} ms\`,
    copy: (value, record) => \`\${record.name}: \${value as number} ms\`,
  },
  { key: "region",  dataIndex: "region",  title: "Region",   width: 130 },
];`;

const CODE_COPY_MENU = `const menuItems: CellContextMenuItem<Monitor>[] = [
  {
    key: "open",
    label: (_, record) => \`Open \${record.name}\`,
    icon: <ExternalLink size={14} />,
    onClick: (_, record) => window.open(record.url),
  },
  {
    key: "pause",
    // label and icon can be functions of (columnKey, record, rowIndex)
    label: (_, record) => (record.status === "paused" ? "Resume monitor" : "Pause monitor"),
    icon: (_, record) => (record.status === "paused" ? <Play size={14} /> : <Pause size={14} />),
    onClick: (_, record) => togglePause(record.id),
  },
  { key: "check", label: "Run check now (Pro)", icon: <RefreshCw size={14} />, disabled: true },
  { key: "delete", label: "Delete monitor", icon: <Trash2 size={14} />, danger: true, onClick: (_, record) => remove(record.id) },
];`;

function CopyMenuExample() {
  const theme = useTableTheme();
  const [rows, setRows] = useState(() => data50.slice(0, 30));
  const [log, setLog] = useState<string | null>(null);

  const columns = useMemo<ColumnType<Monitor>[]>(() => {
    const menuItems: CellContextMenuItem<Monitor>[] = [
      {
        key: "open",
        label: (_, record) => `Open ${record.name}`,
        icon: <ExternalLink size={14} />,
        onClick: (_, record) => setLog(`Open → ${record.url}`),
      },
      {
        key: "pause",
        label: (_, record) => (record.status === "paused" ? "Resume monitor" : "Pause monitor"),
        icon: (_, record) => (record.status === "paused" ? <Play size={14} /> : <Pause size={14} />),
        onClick: (_, record) => {
          setRows((prev) =>
            prev.map((r) => (r.id === record.id ? { ...r, status: r.status === "paused" ? "active" : "paused" } : r)),
          );
          setLog(`${record.status === "paused" ? "Resumed" : "Paused"} ${record.name}`);
        },
      },
      { key: "check", label: "Run check now (Pro)", icon: <RefreshCw size={14} />, disabled: true },
      {
        key: "delete",
        label: "Delete monitor",
        icon: <Trash2 size={14} />,
        danger: true,
        onClick: (_, record) => {
          setRows((prev) => prev.filter((r) => r.id !== record.id));
          setLog(`Deleted ${record.name} (${record.id})`);
        },
      },
    ];
    return [
      { key: "name", dataIndex: "name", title: "Monitor", width: 200, copy: true, columnCellContextMenuItems: menuItems },
      { key: "status", dataIndex: "status", title: "Status", width: 110 },
      { key: "url", dataIndex: "url", title: "Endpoint", width: 280, copy: (value) => `curl -I ${String(value)}` },
      {
        key: "latency",
        dataIndex: "latency",
        title: "Latency",
        width: 110,
        align: "right",
        render: (v) => `${v as number} ms`,
        copy: (value, record) => `${record.name}: ${value as number} ms`,
      },
      { key: "region", dataIndex: "region", title: "Region", width: 130 },
    ];
  }, []);

  return (
    <ExampleSection
      id="example-copy-context-menu"
      title="Copy & cell context menu"
      description={
        <>
          Right-click a cell (long-press on touch). <C>copy: true</C> adds a Copy item with the cell's text; a function
          decides the clipboard text — try the Endpoint and Latency columns. <C>onCopy</C> fires after a successful copy.
          The Monitor column adds <C>columnCellContextMenuItems</C> whose <C>label</C> / <C>icon</C> can be functions of{" "}
          <C>(columnKey, record, rowIndex)</C>, plus <C>danger</C> and <C>disabled</C> items.
        </>
      }
      toolbar={<span className="text-xs text-muted-foreground font-mono">{log ?? "Right-click a Monitor cell…"}</span>}
      code={snippet(
        `  const [rows, setRows] = useState(data);
  const togglePause = (id: string) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: r.status === "paused" ? "active" : "paused" } : r)));
  const remove = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id));

${CODE_COPY_MENU.replace(/^/gm, "  ")}

${CODE_COPY_COLUMNS.replace(/^/gm, "  ")}

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={rows}
      rowKey="id"
      onCopy={(text, columnKey) => toast(\`Copied \${columnKey}: \${text}\`)}
    />
  );`,
        {
          reactImports: "useState",
          imports: `import { BoltTable, type CellContextMenuItem, type ColumnType } from "bolt-table";
import { ExternalLink, Pause, Play, RefreshCw, Trash2 } from "lucide-react";`,
          columns: "// Columns live in the component because the menu items update its state.",
        },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor>
          columns={columns}
          data={rows}
          rowKey="id"
          theme={theme}
          onCopy={(text, columnKey) => setLog(`onCopy("${text}", "${columnKey}")`)}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 6. Custom icons ─────────────────────────────────────────────────────────

const ICON_ENTRIES: { key: keyof BoltTableIcons; node: ReactNode; code: string; where: string }[] = [
  { key: "gripVertical", node: <GripHorizontal size={12} />, code: "<GripHorizontal size={12} />", where: "header drag grip" },
  { key: "sortAsc", node: <ArrowUpNarrowWide size={14} />, code: "<ArrowUpNarrowWide size={14} />", where: "ascending sort" },
  { key: "sortDesc", node: <ArrowDownWideNarrow size={14} />, code: "<ArrowDownWideNarrow size={14} />", where: "descending sort" },
  { key: "filter", node: <ListFilter size={12} />, code: "<ListFilter size={12} />", where: "header menu, active filter" },
  { key: "filterClear", node: <ListX size={12} />, code: "<ListX size={12} />", where: "Clear Filter" },
  { key: "pin", node: <Pin size={14} className="text-amber-500" />, code: '<Pin size={14} className="text-amber-500" />', where: "pin column / row" },
  { key: "pinOff", node: <PinOff size={14} />, code: "<PinOff size={14} />", where: "unpin" },
  { key: "eyeOff", node: <EyeOff size={12} />, code: "<EyeOff size={12} />", where: "Hide Column" },
  { key: "chevronRight", node: <ArrowRight size={14} />, code: "<ArrowRight size={14} />", where: "collapsed row + next page" },
  { key: "chevronDown", node: <ArrowDown size={14} />, code: "<ArrowDown size={14} />", where: "expanded row" },
  { key: "chevronLeft", node: <ArrowLeft size={14} />, code: "<ArrowLeft size={14} />", where: "previous page" },
  { key: "chevronsLeft", node: <ArrowLeftToLine size={14} />, code: "<ArrowLeftToLine size={14} />", where: "first page" },
  { key: "chevronsRight", node: <ArrowRightToLine size={14} />, code: "<ArrowRightToLine size={14} />", where: "last page" },
  { key: "copy", node: <ClipboardCopy size={14} />, code: "<ClipboardCopy size={14} />", where: "cell menu Copy" },
  { key: "edit", node: <PencilLine size={14} />, code: "<PencilLine size={14} />", where: "cell menu Edit" },
  { key: "search", node: <Search size={14} className="text-violet-500" />, code: '<Search size={14} className="text-violet-500" />', where: "global search" },
  { key: "columns", node: <Columns3 size={14} />, code: "<Columns3 size={14} />", where: "column picker" },
  { key: "close", node: <CircleX size={14} />, code: "<CircleX size={14} />", where: "clear / close buttons" },
  { key: "sparkles", node: <WandSparkles size={14} />, code: "<WandSparkles size={14} />", where: "Ask AI" },
  { key: "send", node: <SendHorizontal size={14} />, code: "<SendHorizontal size={14} />", where: "AI send" },
  { key: "loader", node: <LoaderCircle size={14} className="animate-spin" />, code: '<LoaderCircle size={14} className="animate-spin" />', where: "AI loading" },
];

const LUCIDE_ICONS: BoltTableIcons = Object.fromEntries(ICON_ENTRIES.map((e) => [e.key, e.node]));

function lucideImportNames() {
  return [...new Set(ICON_ENTRIES.map((e) => /^<(\w+)/.exec(e.code)![1]))].sort().join(", ");
}

function IconsExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [custom, setCustom] = useState(true);
  return (
    <ExampleSection
      id="example-icons"
      title="Custom icons"
      description={
        <>
          Swap any built-in icon through <C>icons</C>. Each key takes one React node used everywhere that icon
          appears, so size it yourself (lucide defaults to 24px; the built-ins are 12–14px). Sort a column, open a
          header menu, expand a row, right-click a Monitor cell, page through, or press Ask AI to spot them. Note that{" "}
          <C>chevronRight</C> drives both the collapsed-row toggle and the "next page" button.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={custom} onClick={() => setCustom(true)}>
            lucide-react
          </ToggleButton>
          <ToggleButton active={!custom} onClick={() => setCustom(false)}>
            Built-in
          </ToggleButton>
        </>
      }
      code={fullCode(
        `  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      icons={icons}
      expandable={{ expandedRowRender: (record) => <MonitorDetails record={record} /> }}
      rowPinning
      aiMode
      onAIQuery={askServer}
    />
  );`,
        {
          imports: `import { BoltTable, type BoltTableIcons, type ColumnType } from "bolt-table";
import {
  ${lucideImportNames()},
} from "lucide-react";`,
          extra: `const icons: BoltTableIcons = {
${ICON_ENTRIES.map((e) => `  ${e.key}: ${e.code},`).join("\n")}
};`,
        },
      )}
    >
      <DemoFrame height={480}>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          icons={custom ? LUCIDE_ICONS : undefined}
          expandable={{ expandedRowRender: (record) => <ExpandedRowContent record={record} /> }}
          rowPinning
          aiMode
          onAIQuery={mockAIQuery}
        />
      </DemoFrame>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1.5 rounded-lg border p-3">
        {ICON_ENTRIES.map((e) => (
          <div key={e.key} className="flex items-center gap-2 min-w-0 text-xs">
            <span className="flex size-5 shrink-0 items-center justify-center text-foreground">{e.node}</span>
            <code className="font-mono">{e.key}</code>
            <span className="truncate text-muted-foreground">{e.where}</span>
          </div>
        ))}
      </div>
    </ExampleSection>
  );
}

// ─── 7. Toolbar & status bar ─────────────────────────────────────────────────

type StatusFilter = "all" | "down" | "degraded";

function downloadCsv(rows: Monitor[]) {
  const header = "id,name,status,region,latency,uptime";
  const lines = rows.map((r) => [r.id, r.name, r.status, r.region, r.latency, r.uptime].join(","));
  const url = URL.createObjectURL(new Blob([[header, ...lines].join("\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "monitors.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function ToolbarStatusExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [hideSearch, setHideSearch] = useState(false);
  const [showColumns, setShowColumns] = useState(true);
  const [showStatus, setShowStatus] = useState(true);
  const [customStatus, setCustomStatus] = useState(true);
  const [selected, setSelected] = useState<Key[]>([]);
  const rows = useMemo(
    () => (statusFilter === "all" ? allData : allData.filter((r) => r.status === statusFilter)),
    [statusFilter],
  );

  const segmented = (
    <div className="flex items-center rounded-md border p-0.5 text-xs">
      {(["all", "down", "degraded"] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => setStatusFilter(s)}
          className={cn(
            "rounded px-2 py-0.5 capitalize cursor-pointer",
            statusFilter === s ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {s}
        </button>
      ))}
    </div>
  );

  const props = [
    `      toolbarContent={<StatusSegmented value={statusFilter} onChange={setStatusFilter} />}`,
    `      toolbarRight={
        <Button size="sm" variant="outline" onClick={() => downloadCsv(rows)}>
          <Download /> Export
        </Button>
      }`,
    `      columnSettingsLabel="View"`,
    hideSearch ? `      hideGlobalSearch` : null,
    !showColumns ? `      showColumnSettings={false}` : null,
    showStatus ? `      showStatusBar` : null,
    showStatus && customStatus
      ? `      statusBarContent={(info) => (
        <>
          <span>{info.filteredRows} of {info.totalRows} monitors</span>
          {info.selectedRows > 0 && <span>{info.selectedRows} selected</span>}
          <span className="ml-auto">page {info.currentPage} · {info.pageSize} per page</span>
        </>
      )}`
      : null,
  ].filter(Boolean);

  return (
    <ExampleSection
      id="example-toolbar-status-bar"
      title="Toolbar & status bar"
      description={
        <>
          Put your own controls in the toolbar with <C>toolbarContent</C> (after the search) and <C>toolbarRight</C>{" "}
          (last), rename the column picker with <C>columnSettingsLabel</C>, or drop parts with{" "}
          <C>hideGlobalSearch</C> / <C>showColumnSettings={"{false}"}</C>. <C>showStatusBar</C> adds a footer line;{" "}
          <C>statusBarContent(info)</C> replaces it using <C>totalRows</C>, <C>filteredRows</C>, <C>selectedRows</C>,{" "}
          <C>currentPage</C> and <C>pageSize</C>. Search, select rows, or switch the status filter to watch it update.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={!hideSearch} onClick={() => setHideSearch((v) => !v)}>
            Search
          </ToggleButton>
          <ToggleButton active={showColumns} onClick={() => setShowColumns((v) => !v)}>
            Column settings
          </ToggleButton>
          <ToggleButton active={showStatus} onClick={() => setShowStatus((v) => !v)}>
            Status bar
          </ToggleButton>
          {showStatus && (
            <ToggleButton active={customStatus} onClick={() => setCustomStatus((v) => !v)}>
              Custom statusBarContent
            </ToggleButton>
          )}
        </>
      }
      code={fullCode(
        `  const [statusFilter, setStatusFilter] = useState<"all" | "down" | "degraded">("all");
  const [selected, setSelected] = useState<React.Key[]>([]);
  const rows = useMemo(
    () => (statusFilter === "all" ? data : data.filter((r) => r.status === statusFilter)),
    [data, statusFilter],
  );

  return (
    <BoltTable<Monitor>
      columns={columns}
      data={rows}
      rowKey="id"
      rowHeight={48}
      rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys) }}
${props.join("\n")}
    />
  );`,
        {
          reactImports: "useMemo, useState",
          imports: `import { BoltTable, type ColumnType } from "bolt-table";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
// StatusSegmented and downloadCsv are your own components/helpers.`,
        },
      )}
    >
      <DemoFrame height={520}>
        <BoltTable<Monitor>
          columns={columns}
          data={rows}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys) }}
          toolbarContent={segmented}
          toolbarRight={
            <Button size="sm" variant="outline" onClick={() => downloadCsv(rows)}>
              <Download /> Export
            </Button>
          }
          columnSettingsLabel="View"
          hideGlobalSearch={hideSearch}
          showColumnSettings={showColumns}
          showStatusBar={showStatus}
          statusBarContent={
            customStatus
              ? (info) => (
                  <>
                    <span>
                      {info.filteredRows} of {info.totalRows} monitors
                    </span>
                    {info.selectedRows > 0 && <span className="text-foreground">{info.selectedRows} selected</span>}
                    <span className="ml-auto">
                      page {info.currentPage} · {info.pageSize} per page
                    </span>
                  </>
                )
              : undefined
          }
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 8. Empty state ──────────────────────────────────────────────────────────

function EmptyStateExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [empty, setEmpty] = useState(true);
  const [custom, setCustom] = useState(true);

  const emptyNode = (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <Inbox className="size-8 text-muted-foreground" />
      <div className="text-sm font-medium">No monitors yet</div>
      <div className="max-w-xs text-xs text-muted-foreground">
        Create your first uptime check, or clear the search if you were looking for something.
      </div>
      <Button size="sm" className="mt-1" onClick={() => setEmpty(false)}>
        Load sample monitors
      </Button>
    </div>
  );

  return (
    <ExampleSection
      id="example-empty-state"
      title="Empty state"
      description={
        <>
          <C>emptyRenderer</C> replaces the default "No data" text whenever there are no rows to show and the table isn't
          loading — including when a search or filter matches nothing (load the data, then search for{" "}
          <C>zzz</C>). Without it, style the default with <C>classNames.emptyState</C> or translate it with{" "}
          <C>locale.noData</C>.
        </>
      }
      toolbar={
        <>
          <ToggleButton active={empty} onClick={() => setEmpty(true)}>
            No data
          </ToggleButton>
          <ToggleButton active={!empty} onClick={() => setEmpty(false)}>
            With data
          </ToggleButton>
          <span className="mx-1 h-4 w-px bg-border" />
          <ToggleButton active={custom} onClick={() => setCustom(true)}>
            emptyRenderer
          </ToggleButton>
          <ToggleButton active={!custom} onClick={() => setCustom(false)}>
            Default
          </ToggleButton>
        </>
      }
      code={fullCode(
        custom
          ? `  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      emptyRenderer={
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <Inbox className="size-8 text-muted-foreground" />
          <div className="text-sm font-medium">No monitors yet</div>
          <div className="max-w-xs text-xs text-muted-foreground">
            Create your first uptime check, or clear the search if you were looking for something.
          </div>
          <Button size="sm" onClick={onCreate}>Load sample monitors</Button>
        </div>
      }
    />
  );`
          : `  return <BoltTable<Monitor> columns={columns} data={data} rowKey="id" />;`,
        custom
          ? {
              imports: `import { BoltTable, type ColumnType } from "bolt-table";
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";`,
            }
          : undefined,
      ).replace(
        "export default function Example({ data }: { data: Monitor[] })",
        custom ? "export default function Example({ data, onCreate }: { data: Monitor[]; onCreate: () => void })" : "$&",
      )}
    >
      <DemoFrame height={360}>
        <BoltTable<Monitor>
          columns={columns}
          data={empty ? [] : data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          emptyRenderer={custom ? emptyNode : undefined}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 9. Localization ─────────────────────────────────────────────────────────

type Lang = "en" | "de" | "es";

const LOCALES: Record<Lang, Partial<BoltTableLocale> | undefined> = {
  en: undefined,
  de: {
    noData: "Keine Daten",
    searchPlaceholder: "Alle Spalten durchsuchen…",
    clearSearch: "Suche löschen",
    columns: "Spalten",
    columnSettings: "Spalteneinstellungen",
    sortAscending: "A → Z sortieren",
    sortDescending: "Z → A sortieren",
    filterColumn: "Spalte filtern",
    filterPlaceholder: "Filtern…",
    filteredBy: (summary) => `Gefiltert: ${summary}`,
    clearFilter: "Filter entfernen",
    applyFilter: "Anwenden",
    rangeMin: "Min.",
    rangeMax: "Max.",
    rangeFrom: "Von",
    rangeTo: "Bis",
    pinLeft: "Links anheften",
    pinRight: "Rechts anheften",
    unpinLeft: "Links lösen",
    unpinRight: "Rechts lösen",
    hideColumn: "Spalte ausblenden",
    copy: "Kopieren",
    selectRow: "Zeile auswählen",
    selectAllRows: "Alle Zeilen auswählen",
    firstPage: "Erste Seite",
    previousPage: "Vorherige Seite",
    nextPage: "Nächste Seite",
    lastPage: "Letzte Seite",
    paginationRange: (start, end, total) => `${start}–${end} von ${total}`,
    pageSizeOption: (size) => `${size} / Seite`,
    statusRows: (filtered, total) => (filtered === total ? `${total} Zeilen` : `${filtered} von ${total} Zeilen`),
    statusSelected: (n) => `${n} ausgewählt`,
    statusFilters: (n) => `${n} Filter aktiv`,
    statusSorted: (n) => `Nach ${n} ${n === 1 ? "Spalte" : "Spalten"} sortiert`,
  },
  es: {
    noData: "Sin datos",
    searchPlaceholder: "Buscar en todas las columnas…",
    clearSearch: "Borrar búsqueda",
    columns: "Columnas",
    columnSettings: "Configurar columnas",
    sortAscending: "Ordenar A → Z",
    sortDescending: "Ordenar Z → A",
    filterColumn: "Filtrar columna",
    filterPlaceholder: "Filtrar…",
    filteredBy: (summary) => `Filtrado: ${summary}`,
    clearFilter: "Quitar filtro",
    applyFilter: "Aplicar",
    rangeMin: "Mín.",
    rangeMax: "Máx.",
    rangeFrom: "Desde",
    rangeTo: "Hasta",
    pinLeft: "Fijar a la izquierda",
    pinRight: "Fijar a la derecha",
    unpinLeft: "Soltar de la izquierda",
    unpinRight: "Soltar de la derecha",
    hideColumn: "Ocultar columna",
    copy: "Copiar",
    selectRow: "Seleccionar fila",
    selectAllRows: "Seleccionar todas las filas",
    firstPage: "Primera página",
    previousPage: "Página anterior",
    nextPage: "Página siguiente",
    lastPage: "Última página",
    paginationRange: (start, end, total) => `${start}–${end} de ${total}`,
    pageSizeOption: (size) => `${size} / página`,
    statusRows: (filtered, total) => (filtered === total ? `${total} filas` : `${filtered} de ${total} filas`),
    statusSelected: (n) => `${n} seleccionada${n === 1 ? "" : "s"}`,
    statusFilters: (n) => `${n} filtro${n === 1 ? "" : "s"} activo${n === 1 ? "" : "s"}`,
    statusSorted: (n) => `Ordenado por ${n} columna${n === 1 ? "" : "s"}`,
  },
};

const TITLES: Record<Lang, Record<string, string>> = {
  en: {},
  de: { name: "Monitor", status: "Status", region: "Region", latency: "Latenz", uptime: "Verfügbarkeit", method: "Methode", interval: "Intervall", lastChecked: "Zuletzt geprüft", tags: "Tags" },
  es: { name: "Monitor", status: "Estado", region: "Región", latency: "Latencia", uptime: "Disponibilidad", method: "Método", interval: "Intervalo", lastChecked: "Última comprobación", tags: "Etiquetas" },
};

const LANG_LABELS: Record<Lang, string> = { en: "English", de: "Deutsch", es: "Español" };

function LocaleExample() {
  const theme = useTableTheme();
  const [lang, setLang] = useState<Lang>("de");
  const [selected, setSelected] = useState<Key[]>([]);
  const columns = useMemo(
    () => buildColumns().map((c) => ({ ...c, title: TITLES[lang][c.key] ?? c.title })),
    [lang],
  );

  return (
    <ExampleSection
      id="example-localization"
      title="Localization"
      isNew
      description={
        <>
          Every built-in string comes from <C>locale</C>; pass a partial object and the rest stays English. Most entries
          are strings, a few are functions — <C>paginationRange(start, end, total)</C>,{" "}
          <C>pageSizeOption(size)</C>, <C>statusRows(filtered, total)</C>, <C>filteredBy(summary)</C> — so you control
          word order and plurals. Column titles are yours, so translate them in <C>columns</C>. Open a header menu,
          select rows and check the footer.
        </>
      }
      toolbar={(Object.keys(LANG_LABELS) as Lang[]).map((l) => (
        <ToggleButton key={l} active={lang === l} onClick={() => setLang(l)}>
          {LANG_LABELS[l]}
        </ToggleButton>
      ))}
      code={fullCode(
        `  const [selected, setSelected] = useState<React.Key[]>([]);
  return (
    <BoltTable<Monitor>
      columns={columns}
      data={data}
      rowKey="id"
      rowHeight={48}
      locale={${lang === "en" ? "undefined /* defaults */" : lang}}
      showStatusBar
      rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys) }}
    />
  );`,
        {
          reactImports: "useState",
          imports:
            lang === "en"
              ? undefined
              : `import { BoltTable, type BoltTableLocale, type ColumnType } from "bolt-table";`,
          extra:
            lang === "en"
              ? undefined
              : `// Keys you leave out fall back to English (see \`defaultLocale\`).
const ${lang}: Partial<BoltTableLocale> = {
${localeCode(lang)}
};`,
        },
      )}
    >
      <DemoFrame height={480}>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          locale={LOCALES[lang]}
          showStatusBar
          rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys) }}
        />
      </DemoFrame>
    </ExampleSection>
  );
}

/** Source for the locale objects above (functions are printed by hand to keep the snippet readable). */
function localeCode(lang: Exclude<Lang, "en">) {
  const loc = LOCALES[lang]!;
  return Object.entries(loc)
    .map(([k, val]) => (typeof val === "function" ? `  ${k}: ${LOCALE_FN_CODE[lang][k] ?? val.toString()},` : `  ${k}: ${JSON.stringify(val)},`))
    .join("\n");
}

const LOCALE_FN_CODE: Record<Exclude<Lang, "en">, Record<string, string>> = {
  de: {
    filteredBy: "(summary) => `Gefiltert: ${summary}`",
    paginationRange: "(start, end, total) => `${start}–${end} von ${total}`",
    pageSizeOption: "(size) => `${size} / Seite`",
    statusRows: "(filtered, total) => (filtered === total ? `${total} Zeilen` : `${filtered} von ${total} Zeilen`)",
    statusSelected: "(n) => `${n} ausgewählt`",
    statusFilters: "(n) => `${n} Filter aktiv`",
    statusSorted: '(n) => `Nach ${n} ${n === 1 ? "Spalte" : "Spalten"} sortiert`',
  },
  es: {
    filteredBy: "(summary) => `Filtrado: ${summary}`",
    paginationRange: "(start, end, total) => `${start}–${end} de ${total}`",
    pageSizeOption: "(size) => `${size} / página`",
    statusRows: "(filtered, total) => (filtered === total ? `${total} filas` : `${filtered} de ${total} filas`)",
    statusSelected: '(n) => `${n} seleccionada${n === 1 ? "" : "s"}`',
    statusFilters: '(n) => `${n} filtro${n === 1 ? "" : "s"} activo${n === 1 ? "" : "s"}`',
    statusSorted: '(n) => `Ordenado por ${n} columna${n === 1 ? "" : "s"}`',
  },
};

// ─── 10. Lazy-loaded cells ───────────────────────────────────────────────────

/** Deterministic fake "API": incidents in the last 30 days for a monitor. */
function fetchIncidents(record: Monitor): Promise<number> {
  const seed = Number(record.id.replace(/\D/g, ""));
  const delay = 300 + ((seed * 137) % 900);
  return new Promise((resolve) => setTimeout(() => resolve((seed * 7) % 9), delay));
}

function LazyLoadExample() {
  const theme = useTableTheme();
  const [rows, setRows] = useState(allData);
  const [calls, setCalls] = useState(0);
  const columns = useMemo<ColumnType<Monitor>[]>(
    () => [
      ...PLAIN_COLUMNS.filter((c) => c.key !== "url"),
      {
        key: "incidents",
        title: "Incidents (30d)",
        width: 150,
        align: "right",
        sortable: false,
        filterable: false,
        lazyLoad: (record) => {
          setCalls((n) => n + 1);
          return fetchIncidents(record);
        },
        render: (value) => {
          const n = value as number;
          return (
            <span className={cn("tabular-nums", n >= 6 ? "text-red-600 dark:text-red-400 font-medium" : n === 0 && "text-muted-foreground")}>
              {n === 0 ? "none" : n}
            </span>
          );
        },
      },
    ],
    [],
  );

  return (
    <ExampleSection
      id="example-lazy-load"
      title="Lazy-loaded cells"
      isNew
      description={
        <>
          A column with <C>lazyLoad(record)</C> fetches its value asynchronously, only for rows that get rendered,
          showing a shimmer until the Promise settles; the result goes through <C>render</C>. Since 0.3.1 each row object
          is loaded once: scroll down and back up and the call counter only grows for rows you haven't seen. "Refetch"
          passes new row objects, which loads them again. Failed loads retry the next time the row renders.
        </>
      }
      toolbar={
        <>
          <span className="text-xs font-mono text-muted-foreground">lazyLoad calls: {calls}</span>
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setRows((prev) => prev.map((r) => ({ ...r })))}>
            <RefreshCw size={12} /> Refetch
          </Button>
        </>
      }
      code={snippet(
        `  const [rows, setRows] = useState(data);

  const columns = useMemo<ColumnType<Monitor>[]>(
    () => [
      ...baseColumns,
      {
        key: "incidents",
        title: "Incidents (30d)",
        width: 150,
        align: "right",
        sortable: false,
        filterable: false,
        // Called once per row object, when the row is first rendered.
        lazyLoad: (record) => fetch(\`/api/monitors/\${record.id}/incidents\`).then((r) => r.json()),
        render: (value) => ((value as number) === 0 ? "none" : String(value)),
      },
    ],
    [],
  );

  return (
    <>
      {/* New row objects → their lazy cells load again. */}
      <button onClick={() => setRows((prev) => prev.map((r) => ({ ...r })))}>Refetch</button>
      <BoltTable<Monitor> columns={columns} data={rows} rowKey="id" pagination={false} />
    </>
  );`,
        {
          reactImports: "useMemo, useState",
          columns: CODE_PLAIN_COLUMNS.replace("const columns:", "const baseColumns:").replace(
            /\n {2}\{ key: "url".*\n/,
            "\n",
          ),
        },
      )}
    >
      <DemoFrame>
        <BoltTable<Monitor> columns={columns} data={rows} rowKey="id" theme={theme} pagination={false} />
      </DemoFrame>
    </ExampleSection>
  );
}

// ─── 11. AI mode ─────────────────────────────────────────────────────────────

const AI_OPERATIONS: { type: string; shape: string }[] = [
  { type: "filter", shape: "{ conditions, logic? }" },
  { type: "rowStyle", shape: "{ conditions, logic?, style }" },
  { type: "cellStyle", shape: "{ column, conditions, logic?, style }" },
  { type: "sort", shape: '{ column, direction: "asc" | "desc" }' },
  { type: "hideColumns", shape: "{ columns }" },
  { type: "showColumns", shape: "{ columns }" },
  { type: "resizeColumn", shape: "{ column, width }" },
  { type: "reorderColumns", shape: "{ order }" },
  { type: "pinColumn", shape: '{ column, pinned: "left" | "right" | false }' },
  { type: "setPage", shape: "{ page }" },
];

const AI_OPERATORS = ["eq", "neq", "gt", "gte", "lt", "lte", "contains", "notContains", "startsWith", "endsWith", "in", "notIn"];

const AI_CLIENT_CODE = `// Client: hand the query to your server. The API key never reaches the browser.
<BoltTable<Monitor>
  columns={columns}
  data={data}
  rowKey="id"
  aiMode
  onAIQuery={async (query, { columns }) => {
    const res = await fetch("/api/table-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        columns: columns.map((c) => ({ key: c.key, title: typeof c.title === "string" ? c.title : c.key })),
      }),
    });
    if (!res.ok) throw new Error("AI request failed"); // shown in the AI bar
    return (await res.json()) as AIResponse;
  }}
/>`;

const AI_SERVER_CODE = `// Server (e.g. app/api/table-ai/route.ts). Any LLM SDK works — check auth and rate-limit here.
import type { AIResponse } from "bolt-table";

export async function POST(req: Request) {
  const { query, columns } = (await req.json()) as { query: string; columns: { key: string; title: string }[] };

  const system = \`You control a data table. Columns: \${columns.map((c) => \`\${c.key} ("\${c.title}")\`).join(", ")}.
Reply with JSON only: { "operations": [...], "message": "<one sentence>" }.
Operation types: filter, rowStyle, cellStyle, sort, hideColumns, showColumns, resizeColumn,
reorderColumns, pinColumn, setPage. Condition ops: eq, neq, gt, gte, lt, lte, contains,
notContains, startsWith, endsWith, in, notIn.\`;

  const text = await callYourModel({ system, prompt: query }); // your provider SDK, key from process.env
  const response = JSON.parse(text) as AIResponse;
  return Response.json(response);
}`;

function AIModeExample() {
  const theme = useTableTheme();
  const columns = useMemo(() => buildColumns(), []);
  const [last, setLast] = useState<AIResponse | null>(null);
  return (
    <ExampleSection
      id="example-ai-mode"
      title="AI mode"
      isNew
      description={
        <>
          <C>aiMode</C> adds an AI bar to the toolbar. The query goes to <C>onAIQuery(query, {"{ data, columns }"})</C>,
          which returns an <C>AIResponse</C> — operations the table applies (filter, sort, style, hide/pin columns, page)
          plus a message. This demo runs a tiny offline parser instead of a model: try "down monitors", "latency over
          300", "uptime below 99 in eu-west-1", "sort by latency desc", "hide tags", "pin region", "highlight degraded"
          or "go to page 2". Insights comes from <C>onAIInsights</C>; Save Filter keeps a result for later.
        </>
      }
      toolbar={
        <span className="text-xs text-muted-foreground font-mono truncate max-w-full">
          onAIResponse →{" "}
          {last
            ? `${last.message} [${last.operations.map((o) => o.type).join(", ") || "no operations"}]`
            : "nothing yet"}
        </span>
      }
      code={fullCode(
        `  const [last, setLast] = useState<AIResponse | null>(null);
  return (
    <div style={{ height: 500, display: "flex", flexDirection: "column", gap: 8 }}>
      <p>{last ? last.message : "Ask the table something."}</p>
      <div style={{ flex: 1, minHeight: 0 }}>
        <BoltTable<Monitor>
          columns={columns}
          data={data}
          rowKey="id"
          rowHeight={48}
          aiMode
          onAIQuery={mockAIQuery}         // offline stand-in; see the server example below
          onAIInsights={mockAIInsights}   // (data, columns) => Promise<string>
          onAIResponse={setLast}          // called after operations are applied
          aiPlaceholder='Try "down monitors" or "sort by latency desc"'
          aiButtonLabel="Ask the table"
        />
      </div>
    </div>
  );`,
        {
          reactImports: "useState",
          imports: `import { BoltTable, type AIResponse, type ColumnType } from "bolt-table";
import { mockAIInsights, mockAIQuery } from "./mockAI";`,
        },
      )}
    >
      <DemoFrame height={500}>
        <BoltTable<Monitor>
          columns={columns}
          data={data50}
          rowKey="id"
          rowHeight={48}
          theme={theme}
          aiMode
          onAIQuery={mockAIQuery}
          onAIInsights={mockAIInsights}
          onAIResponse={setLast}
          aiPlaceholder='Try "down monitors" or "sort by latency desc"'
          aiButtonLabel="Ask the table"
        />
      </DemoFrame>
      <Callout type="warn" title="In production, call your model from the server">
        <p>
          <C>onAIQuery</C> is just an async function, so it can hit any endpoint you own. Keep the provider key on the
          server, where you can also authenticate the user, rate-limit and log. The deprecated <C>aiConfig</C> prop
          called the provider straight from the browser, which ships your API key to every visitor; it still works in
          0.3 (with a development warning) and is planned for removal in 1.0.
        </p>
        <CodeBlock className="pt-2">{AI_CLIENT_CODE}</CodeBlock>
        <CodeBlock className="pt-2">{AI_SERVER_CODE}</CodeBlock>
        <p className="pt-2">
          Operations the table understands (anything else, or malformed input, is dropped; styles only accept plain
          colors and gradients — no <C>url()</C>):
        </p>
        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 pt-1">
          {AI_OPERATIONS.map((op) => (
            <div key={op.type} className="font-mono text-[11px]">
              <span className="text-foreground">{op.type}</span> <span>{op.shape}</span>
            </div>
          ))}
        </div>
        <p className="pt-2">
          Conditions are <C>{"{ column, op, value }"}</C> with <C>op</C> one of{" "}
          {AI_OPERATORS.map((o, i) => (
            <span key={o}>
              <C>{o}</C>
              {i < AI_OPERATORS.length - 1 ? ", " : "."}
            </span>
          ))}
        </p>
      </Callout>
    </ExampleSection>
  );
}

// ─── Registry ────────────────────────────────────────────────────────────────

export const displayExamples: ExampleDef[] = [
  { id: "example-theming", label: "Theming", isNew: true, Component: ThemingExample },
  { id: "example-styling", label: "classNames & styles", Component: StylingExample },
  { id: "example-conditional-formatting", label: "Conditional formatting", Component: ConditionalFormattingExample },
  { id: "example-editable", label: "Editable cells", isNew: true, Component: EditableExample },
  { id: "example-copy-context-menu", label: "Copy & cell menu", Component: CopyMenuExample },
  { id: "example-icons", label: "Custom icons", Component: IconsExample },
  { id: "example-toolbar-status-bar", label: "Toolbar & status bar", Component: ToolbarStatusExample },
  { id: "example-empty-state", label: "Empty state", Component: EmptyStateExample },
  { id: "example-localization", label: "Localization", isNew: true, Component: LocaleExample },
  { id: "example-lazy-load", label: "Lazy-loaded cells", isNew: true, Component: LazyLoadExample },
  { id: "example-ai-mode", label: "AI mode", isNew: true, Component: AIModeExample },
];
