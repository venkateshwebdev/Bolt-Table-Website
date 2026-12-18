import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Code2, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CodeBlock({ children, className }: { children: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(children).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <div className={cn("group relative", className)}>
      <pre className="rounded-lg border bg-muted/50 p-4 pr-12 text-xs overflow-x-auto font-mono leading-relaxed">
        <code>{children}</code>
      </pre>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy code"
        className="absolute top-2 right-2 rounded-md border bg-background/80 p-1.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:text-foreground cursor-pointer"
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
      </button>
    </div>
  );
}

/** Inline code. */
export function C({ children }: { children: ReactNode }) {
  return <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{children}</code>;
}

export function NewBadge({ children = "0.3" }: { children?: ReactNode }) {
  return (
    <Badge variant="outline" className="text-[10px] font-mono border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
      {children}
    </Badge>
  );
}

export function SectionHeader({ title, description, isNew }: { title: string; description: ReactNode; isNew?: boolean }) {
  return (
    <div className="space-y-1">
      <h2 className="text-xl font-semibold tracking-tight flex items-center gap-2">
        {title}
        {isNew && <NewBadge />}
      </h2>
      <div className="text-sm text-muted-foreground max-w-3xl">{description}</div>
    </div>
  );
}

/** Height of most demos, used until a demo has been measured. */
const DEMO_PLACEHOLDER_HEIGHT = 440;

/** A live demo with a "View code" toggle. */
export function ExampleSection({
  id,
  title,
  description,
  code,
  toolbar,
  isNew,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  code: string;
  toolbar?: ReactNode;
  isNew?: boolean;
  children: ReactNode;
}) {
  const [showCode, setShowCode] = useState(false);
  // Only keep the demo mounted while it is near the viewport; ~40 tables
  // mounted together make the page slow to load, scroll and re-render.
  // Off-screen, a placeholder holds the demo's last height so nothing jumps.
  const [inView, setInView] = useState(false);
  const [height, setHeight] = useState(DEMO_PLACEHOLDER_HEIGHT);
  const demoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = demoRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setHeight(entry.boundingClientRect.height);
        setInView(entry.isIntersecting);
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section id={id} className="space-y-4 scroll-mt-24">
      <div className="flex items-start justify-between gap-4">
        <SectionHeader title={title} description={description} isNew={isNew} />
        <Button
          variant={showCode ? "secondary" : "outline"}
          size="sm"
          className="shrink-0 text-xs gap-1.5 mt-1"
          onClick={() => setShowCode(!showCode)}
        >
          <Code2 size={14} />
          {showCode ? "Hide code" : "View code"}
        </Button>
      </div>
      {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
      {showCode && <CodeBlock>{code}</CodeBlock>}
      <div
        ref={demoRef}
        className={inView ? "space-y-4" : "rounded-lg border bg-muted/30"}
        style={inView ? undefined : { height }}
      >
        {inView && children}
      </div>
    </section>
  );
}

/**
 * Bordered box the demo table lives in. BoltTable fills a parent that has a height,
 * so every demo gets an explicit one.
 */
export function DemoFrame({ height = 440, className, children }: { height?: number | string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-lg border overflow-hidden bg-background", className)} style={{ height }}>
      {children}
    </div>
  );
}

/** Small toggle button used in demo toolbars. */
export function ToggleButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button variant={active ? "default" : "outline"} size="sm" className="h-7 text-xs" onClick={onClick}>
      {children}
    </Button>
  );
}

export function Callout({ type = "info", title, children }: { type?: "info" | "warn" | "tip"; title?: ReactNode; children: ReactNode }) {
  const tone = {
    info: "border-sky-500/30 bg-sky-500/5",
    warn: "border-amber-500/40 bg-amber-500/5",
    tip: "border-emerald-500/30 bg-emerald-500/5",
  }[type];
  return (
    <div className={cn("rounded-lg border p-4 text-sm space-y-1", tone)}>
      {title && <div className="font-semibold">{title}</div>}
      <div className="text-muted-foreground leading-relaxed [&_code]:text-foreground">{children}</div>
    </div>
  );
}

export interface PropRow {
  name: string;
  type: string;
  default?: string;
  description: ReactNode;
  isNew?: boolean;
  deprecated?: boolean;
}

export function PropTable({ rows }: { rows: PropRow[] }) {
  return (
    <div className="rounded-lg border overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-xs text-muted-foreground">
          <tr>
            <th className="text-left font-medium px-3 py-2 w-[22%]">Prop</th>
            <th className="text-left font-medium px-3 py-2 w-[28%]">Type</th>
            <th className="text-left font-medium px-3 py-2 w-[12%]">Default</th>
            <th className="text-left font-medium px-3 py-2">Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-t align-top">
              <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">
                <span className={cn(r.deprecated && "line-through text-muted-foreground")}>{r.name}</span>
                {r.isNew && <span className="ml-1.5"><NewBadge /></span>}
              </td>
              <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground break-words">{r.type}</td>
              <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">{r.default ?? "—"}</td>
              <td className="px-3 py-2 text-xs leading-relaxed text-muted-foreground [&_code]:text-foreground">
                {r.deprecated && <span className="font-semibold text-amber-600 dark:text-amber-400">Deprecated. </span>}
                {r.description}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A heading + body block in the docs tab. */
export function DocSection({ id, title, isNew, children }: { id: string; title: string; isNew?: boolean; children: ReactNode }) {
  return (
    <section id={id} className="space-y-4 scroll-mt-24">
      <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
        {title}
        {isNew && <NewBadge />}
      </h2>
      <div className="space-y-4 text-sm leading-relaxed [&>p]:text-muted-foreground [&_p_code]:text-foreground">{children}</div>
    </section>
  );
}

export function H3({ children }: { children: ReactNode }) {
  return <h3 className="text-base font-semibold pt-2">{children}</h3>;
}
