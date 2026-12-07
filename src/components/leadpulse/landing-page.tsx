import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  PanelsTopLeft,
  Search,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type CrmView = "dashboard" | "pipeline" | "leads";

const appSearch = { view: "pipeline" as CrmView, help: false };

const menuItems: {
  label: string;
  description: string;
  icon: typeof PanelsTopLeft;
  view: CrmView;
  help: boolean;
}[] = [
  { label: "Pipeline", description: "Kanban view of every deal.", icon: PanelsTopLeft, view: "pipeline", help: false },
  { label: "Leads", description: "Searchable table with filters and scores.", icon: Search, view: "leads", help: false },
  { label: "Dashboard", description: "Pipeline value, win rate, and follow-ups at a glance.", icon: LayoutDashboard, view: "dashboard", help: false },
  { label: "Assistant", description: "Built-in help guide for everyday questions.", icon: CircleHelp, view: "pipeline", help: true },
];

const previewLeads = [
  { company: "Kairo Analytics", contact: "Amina Rahman", stage: "New Inquiry", score: "94%", value: "$42,000" },
  { company: "Feltline", contact: "Marcus Chen", stage: "AI Qualified", score: "87%", value: "$29,000" },
  { company: "Stackmere", contact: "Joanne Patel", stage: "Demo Booked", score: "81%", value: "$68,000" },
];

function FeatureReveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.14 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`lp-feature-reveal ${visible ? "lp-feature-visible" : ""} ${className}`}>
      {children}
    </div>
  );
}

function ProductPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.08 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`lp-preview-tilt mx-auto w-full max-w-6xl ${visible ? "lp-preview-visible" : ""}`}>
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xl shadow-foreground/10">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-foreground">LeadPulse</span>
            <span className="hidden h-5 w-px bg-border sm:block" />
            <span className="hidden text-sm text-muted-foreground sm:block">Pipeline</span>
          </div>
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-muted-foreground/30" />
            <span className="size-2 rounded-full bg-muted-foreground/30" />
            <span className="size-2 rounded-full bg-muted-foreground/30" />
          </div>
        </div>
        <div className="grid min-h-[310px] grid-cols-3 gap-3 overflow-hidden bg-muted/40 p-3 sm:min-h-[360px] sm:gap-4 sm:p-6">
          {[
            { stage: "New Inquiry", color: "bg-stage-new", count: "2" },
            { stage: "AI Qualified", color: "bg-stage-qualified", count: "2" },
            { stage: "Demo Booked", color: "bg-stage-demo", count: "1" },
          ].map((column, index) => {
            const lead = previewLeads[index];
            return (
              <div key={column.stage} className="min-w-0 space-y-3">
                <div className="flex items-center justify-between gap-1 border-b border-border pb-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`size-2 shrink-0 rounded-full ${column.color}`} />
                    <span className="truncate text-xs font-medium text-foreground sm:text-sm">{column.stage}</span>
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground sm:text-xs">{column.count}</span>
                </div>
                {lead ? (
                  <div className="rounded-lg border border-border bg-card p-3 text-left sm:p-4">
                    <p className="truncate text-xs font-semibold text-foreground sm:text-sm">{lead.company}</p>
                    <p className="mt-1 truncate text-[10px] text-muted-foreground sm:text-xs">{lead.contact}</p>
                    <div className="mt-4 flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] text-foreground sm:text-xs">{lead.value}</span>
                      <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] text-primary sm:text-[10px]">{lead.score}</span>
                    </div>
                  </div>
                ) : (
                  <div className="hidden h-24 rounded-lg border border-dashed border-border sm:block" />
                )}
                {index === 0 && <div className="hidden h-20 rounded-lg border border-dashed border-border sm:block" />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function FeatureIllustration({ type }: { type: "pipeline" | "score" | "guide" }) {
  if (type === "pipeline") {
    return (
      <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-3" aria-hidden="true">
        {[["bg-stage-new", "w-4/5", "w-3/5"], ["bg-stage-qualified", "w-3/4", "w-1/2"], ["bg-stage-demo", "w-2/3"]].map((column, index) => (
          <div key={index} className="space-y-2">
            <span className={`block size-2 rounded-full ${column[0]}`} />
            {column.slice(1).map((width, itemIndex) => <span key={itemIndex} className={`block h-8 rounded border border-border bg-card ${width}`} />)}
          </div>
        ))}
      </div>
    );
  }
  if (type === "score") {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4" aria-hidden="true">
        {[94, 81, 67].map((score) => (
          <div key={score} className="flex items-center gap-3">
            <span className="w-8 font-mono text-[10px] text-muted-foreground">{score}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-border"><span className="block h-full rounded-full bg-primary" style={{ width: `${score}%` }} /></span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3" aria-hidden="true">
      <div className="flex items-center gap-2 rounded-md border border-border bg-card p-2 text-[10px] text-muted-foreground"><MessageSquareText className="size-3 text-primary" /> How do I add a lead?</div>
      <div className="ml-4 rounded-md bg-primary/10 p-2 text-[10px] leading-relaxed text-foreground">Complete a website chat to add a new lead to the pipeline.</div>
    </div>
  );
}

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phrases = ["next", "close", "follow up", "book"];

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      setPhraseIndex((index) => (index + 1) % phrases.length);
    }, 2500);
    return () => window.clearInterval(interval);
  }, [paused, phrases.length]);

  const openMenu = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setMenuOpen(true);
  };

  const scheduleClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenuOpen(false), 200);
  };

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  const closeMobile = () => setMobileOpen(false);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="relative z-30 border-b border-border bg-background/95">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="font-sans text-xl font-semibold text-foreground" aria-label="LeadPulse home">LeadPulse</Link>
          <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
            <div className="relative" onMouseEnter={openMenu} onMouseLeave={scheduleClose}>
              <Button variant="ghost" className="gap-1 px-2 text-sm" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
                Product <ChevronDown className={`size-4 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
              </Button>
              {menuOpen && (
                <div className="lp-menu-enter absolute left-1/2 top-[calc(100%+12px)] z-40 w-[620px] -translate-x-1/2 rounded-xl border border-border bg-card p-4 shadow-xl shadow-foreground/10" onMouseEnter={openMenu} onMouseLeave={scheduleClose}>
                  <div className="grid grid-cols-2 gap-2">
                    {menuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link key={item.label} to="/app" search={{ view: item.view, help: item.help }} onClick={() => setMenuOpen(false)} className="group flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-muted">
                          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-primary"><Icon className="size-4" /></span>
                          <span><span className="block text-sm font-semibold text-foreground">{item.label}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{item.description}</span></span>
                          <ArrowUpRight className="ml-auto size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <a href="#pricing" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Pricing</a>
            <Link to="/app" search={appSearch} className="text-sm text-muted-foreground transition-colors hover:text-foreground">Demo</Link>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <Button asChild variant="outline" size="sm"><Link to="/app" search={appSearch}>Log in</Link></Button>
            <Button asChild size="sm"><Link to="/app" search={appSearch}>Try now <ArrowRight className="size-4" /></Link></Button>
          </div>
          <Button className="md:hidden" variant="ghost" size="icon" aria-label={mobileOpen ? "Close menu" : "Open menu"} onClick={() => setMobileOpen((open) => !open)}>
            {mobileOpen ? <X /> : <Menu />}
          </Button>
        </div>
        {mobileOpen && (
          <div className="border-t border-border bg-background px-4 py-4 md:hidden">
            <div className="mx-auto max-w-7xl space-y-2">
              <p className="px-3 pb-1 text-xs font-semibold uppercase text-muted-foreground">Product</p>
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.label} to="/app" search={{ view: item.view, help: item.help }} onClick={closeMobile} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-muted">
                    <Icon className="size-4 text-primary" /><span className="flex-1 font-medium">{item.label}</span><span className="sr-only">{item.description}</span>
                  </Link>
                );
              })}
              <a href="#pricing" onClick={closeMobile} className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">Pricing</a>
              <Link to="/app" search={appSearch} onClick={closeMobile} className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">Demo</Link>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button asChild variant="outline"><Link to="/app" search={appSearch} onClick={closeMobile}>Log in</Link></Button>
                <Button asChild><Link to="/app" search={appSearch} onClick={closeMobile}>Try now</Link></Button>
              </div>
            </div>
          </div>
        )}
      </header>

      <section className="border-b border-border px-4 pb-14 pt-16 sm:px-6 sm:pb-20 sm:pt-24 lg:pt-28">
        <div className="mx-auto max-w-5xl text-center">
          <p className="mb-5 text-xs font-semibold uppercase text-primary">A lighter way to manage your pipeline</p>
          <h1 className="mx-auto max-w-4xl font-display text-5xl leading-[1.02] text-foreground sm:text-6xl md:text-7xl" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            {"Know which leads to call".split(" ").map((word, index) => <span key={`${word}-${index}`} className="lp-word-reveal mr-[0.22em] inline-block">{word}</span>)}
            <span className="lp-word-reveal inline-block min-w-[2.4em] text-primary" key={phraseIndex}>{phrases[phraseIndex]}.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">A lightweight CRM with a built-in help guide and live website chat.</p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg"><Link to="/app" search={appSearch}>See the live demo <ArrowRight className="size-4" /></Link></Button>
            <Button asChild variant="outline" size="lg"><a href="https://www.loom.com/share/replace-this-demo-video" target="_blank" rel="noreferrer">Watch 45s Loom <ArrowUpRight className="size-4" /></a></Button>
          </div>
        </div>
        <div className="mx-auto mt-14 max-w-6xl px-1 sm:mt-20 sm:px-4"><ProductPreview /></div>
      </section>

      <section className="border-b border-border px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div><p className="text-xs font-semibold uppercase text-primary">Built for the next step</p><h2 className="mt-3 font-display text-4xl sm:text-5xl">A clear view of every conversation.</h2></div>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Keep the important details close, from the first inquiry to the next follow-up.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            <FeatureReveal><article className="h-full rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md"><FeatureIllustration type="pipeline" /><h3 className="mt-5 text-base font-semibold">Pipeline</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Move deals through a simple board and see the next conversation at a glance.</p></article></FeatureReveal>
            <FeatureReveal><article className="h-full rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md"><FeatureIllustration type="score" /><h3 className="mt-5 text-base font-semibold">Lead scoring</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Scan sample match scores alongside deal value and recent activity.</p></article></FeatureReveal>
            <FeatureReveal><article className="h-full rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md"><FeatureIllustration type="guide" /><h3 className="mt-5 text-base font-semibold">Built-in help guide</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Find answers to common workflow questions without leaving the app.</p></article></FeatureReveal>
          </div>
        </div>
      </section>

      <section id="pricing" className="scroll-mt-8 border-b border-border px-4 py-14 sm:px-6 sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-xs font-semibold uppercase text-primary">Pricing</p><h2 className="mt-2 font-display text-4xl">Try the complete prototype.</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Plans and billing are not part of this demonstration. Explore the sample CRM and its workflows at no charge.</p></div>
          <Button asChild><Link to="/app" search={appSearch}>Open the demo <ArrowRight className="size-4" /></Link></Button>
        </div>
      </section>

      <section className="px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center gap-2 text-sm text-muted-foreground"><Check className="size-4 text-primary" /><span>Sample data for demonstration</span></div>
      </section>

      <footer className="border-t border-border px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <span className="font-semibold text-foreground">LeadPulse</span>
          <span className="text-xs text-muted-foreground">A scripted prototype for small B2B teams.</span>
          <Link to="/app" search={appSearch} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Open the demo <ArrowUpRight className="size-4" /></Link>
        </div>
      </footer>
    </main>
  );
}