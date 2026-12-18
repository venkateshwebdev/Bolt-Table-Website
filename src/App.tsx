import { useEffect, useState, type ReactNode } from "react";
import { Github, Linkedin, Mail, Moon, Sun, Zap } from "lucide-react";
import Playground from "./Playground";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeBlock, NewBadge } from "@/site/ui";
import { SiteThemeContext } from "@/site/theme";
import { exampleGroups } from "@/examples";
import { docGroups } from "@/docs";
import QuickStart from "@/docs/QuickStart";

const VERSION = "0.3.1";
const TABS = ["examples", "docs", "quick-start", "playground"] as const;
type Tab = (typeof TABS)[number];

const HIGHLIGHTS: { title: string; body: string; anchor: string; tab: Tab }[] = [
  {
    title: "~3× faster scrolling",
    body: "Only rows entering the viewport re-render. Rows and cells are memoized; columns virtualize automatically above 30.",
    anchor: "docs-performance",
    tab: "docs",
  },
  {
    title: "Theme tokens",
    body: "theme, accentColor and themeOverrides — every color is a --bt-* CSS variable, scoped per table.",
    anchor: "example-theming",
    tab: "examples",
  },
  {
    title: "Client / server modes",
    body: "sortMode, filterMode and paginationMode make server-side data explicit.",
    anchor: "example-server-side",
    tab: "examples",
  },
  {
    title: "Grouping, trees & aggregations",
    body: "Row grouping with sum/avg/count, tree data where search and filters apply to every level.",
    anchor: "example-row-grouping",
    tab: "examples",
  },
  {
    title: "Editing, filter builder, status bar",
    body: "Double-click to edit, AND/OR filter builder, range filters with Apply, status bar and toolbar slots.",
    anchor: "example-editable",
    tab: "examples",
  },
  {
    title: "Pagination that just works",
    body: "Fixed pagination props no longer freeze the page buttons or the page-size dropdown.",
    anchor: "example-pagination",
    tab: "examples",
  },
];

function readTabFromHash(): Tab {
  const hash = typeof window === "undefined" ? "" : window.location.hash.slice(1);
  if ((TABS as readonly string[]).includes(hash)) return hash as Tab;
  if (hash.startsWith("docs-")) return "docs";
  return "examples";
}

function scrollToAnchor(anchor: string) {
  // Wait a frame so a tab switch has rendered its content.
  requestAnimationFrame(() => {
    const el = document.getElementById(anchor);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    // Demos mount/unmount as the page scrolls past them, which can move the
    // target; snap to it once scrolling settles.
    window.addEventListener("scrollend", () => el.scrollIntoView({ block: "start" }), { once: true });
  });
}

function SideNav({ groups }: { groups: { title: string; items: { id: string; label: string; isNew?: boolean }[] }[] }) {
  return (
    <nav className="hidden lg:block w-52 shrink-0">
      <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2 pb-8 space-y-5">
        {groups.map((g) => (
          <div key={g.title} className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-2">{g.title}</div>
            {g.items.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToAnchor(item.id);
                }}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <span className="truncate">{item.label}</span>
                {item.isNew && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-label="new" />}
              </a>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}

function WithSideNav({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  return (
    <div className="flex gap-10">
      {nav}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export default function App() {
  const [isDark, setIsDark] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)").matches : false,
  );
  const [tab, setTab] = useState<Tab>(readTabFromHash);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  // Deep links: #docs, #playground, #docs-theming, #example-pagination…
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash && !(TABS as readonly string[]).includes(hash)) scrollToAnchor(hash);
  }, []);

  const changeTab = (value: Tab) => {
    setTab(value);
    history.replaceState(null, "", `#${value}`);
  };

  const goTo = (target: Tab, anchor: string) => {
    setTab(target);
    history.replaceState(null, "", `#${anchor}`);
    scrollToAnchor(anchor);
  };

  return (
    <SiteThemeContext.Provider value={{ isDark }}>
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-lg">
          <div className="mx-auto max-w-7xl flex items-center justify-between px-6 h-14">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Zap size={18} strokeWidth={2.5} className="text-foreground" />
                <span className="font-semibold text-foreground tracking-tight">bolt-table</span>
              </div>
              <Badge variant="secondary" className="text-[10px] font-mono">
                v{VERSION}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <a href="https://www.npmjs.com/package/bolt-table" target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="sm" className="text-xs">
                  npm
                </Button>
              </a>
              <a href="https://github.com/venkateshwebdev/Bolt-Table" target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="sm" className="text-xs">
                  GitHub
                </Button>
              </a>
              <Separator orientation="vertical" className="h-4" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsDark(!isDark)}
                className="h-8 w-8 p-0"
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDark ? <Sun size={14} /> : <Moon size={14} />}
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-6 py-12">
          <section className="space-y-6 pb-12">
            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">bolt-table</h1>
              <p className="text-lg text-muted-foreground max-w-3xl">
                A fast, virtualized React table with everything built in: sorting, filtering, pagination, pinning,
                resizing, drag &amp; drop, selection, expandable rows, grouping, tree data, inline editing, theming and an
                AI query bar. No CSS to import.
              </p>
            </div>
            <div className="max-w-xl">
              <CodeBlock>{`npm install bolt-table @tanstack/react-virtual`}</CodeBlock>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                What's new in 0.3 <NewBadge>{`v${VERSION}`}</NewBadge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {HIGHLIGHTS.map((h) => (
                  <button
                    key={h.title}
                    type="button"
                    onClick={() => goTo(h.tab, h.anchor)}
                    className="text-left rounded-lg border p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-medium">{h.title}</div>
                    <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{h.body}</div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => goTo("docs", "docs-migration")}
                className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground cursor-pointer"
              >
                Upgrading from 0.1 / 0.2? Read the migration guide →
              </button>
            </div>
          </section>

          <Separator className="mb-10" />

          <Tabs value={tab} onValueChange={(v) => changeTab(v as Tab)} className="space-y-8">
            <TabsList className="grid w-full max-w-lg grid-cols-4">
              <TabsTrigger value="examples">Examples</TabsTrigger>
              <TabsTrigger value="docs">Docs</TabsTrigger>
              <TabsTrigger value="quick-start">Quick Start</TabsTrigger>
              <TabsTrigger value="playground">Playground</TabsTrigger>
            </TabsList>

            <TabsContent value="examples">
              <WithSideNav
                nav={
                  <SideNav
                    groups={exampleGroups.map((g) => ({
                      title: g.title,
                      items: g.examples.map((e) => ({ id: e.id, label: e.label, isNew: e.isNew })),
                    }))}
                  />
                }
              >
                <div className="space-y-20">
                  {exampleGroups.map((g) => (
                    <div key={g.title} className="space-y-16">
                      {g.examples.map(({ id, Component }) => (
                        <Component key={id} />
                      ))}
                    </div>
                  ))}
                </div>
              </WithSideNav>
            </TabsContent>

            <TabsContent value="docs">
              <WithSideNav
                nav={
                  <SideNav
                    groups={docGroups.map((g) => ({
                      title: g.title,
                      items: g.docs.map((d) => ({ id: d.id, label: d.title, isNew: d.isNew })),
                    }))}
                  />
                }
              >
                <div className="space-y-16 max-w-4xl">
                  {docGroups.flatMap((g) => g.docs).map(({ id, Component }) => (
                    <Component key={id} />
                  ))}
                </div>
              </WithSideNav>
            </TabsContent>

            <TabsContent value="quick-start">
              <div className="max-w-3xl">
                <QuickStart />
              </div>
            </TabsContent>

            <TabsContent value="playground">
              <Playground />
            </TabsContent>
          </Tabs>
        </main>

        <footer className="border-t mt-20">
          <div className="mx-auto max-w-7xl flex items-center justify-between px-6 py-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>MIT &copy; Venkatesh Sirigineedi</span>
              <div className="flex items-center gap-3">
                <a href="https://github.com/venkateshwebdev" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors" aria-label="GitHub">
                  <Github size={16} />
                </a>
                <a href="https://www.linkedin.com/in/venkatesh-sirigineedi" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors" aria-label="LinkedIn">
                  <Linkedin size={16} />
                </a>
                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=venkateshsirigineedi32@gmail.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                  aria-label="Email"
                >
                  <Mail size={16} />
                </a>
              </div>
            </div>
            <a href="https://www.npmjs.com/package/bolt-table" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">
              npm install bolt-table
            </a>
          </div>
        </footer>
      </div>
    </SiteThemeContext.Provider>
  );
}
