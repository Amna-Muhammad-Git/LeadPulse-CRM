import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Check,
  ChevronDown,
  CircleHelp,
  Copy,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  PanelsTopLeft,
  Plus,
  Search,
  Send,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHAT_QUALIFICATION_PROMPTS, CHAT_QUICK_REPLIES } from "@/data/chatScript.js";
import { DEMO_DATE, DEMO_WEEK_END, SOURCES, STAGES, STORAGE_KEYS } from "@/data/config.js";
import { SEEDED_LEADS } from "@/data/leads.js";
import { DEMO_MEETINGS } from "@/data/meetings.js";
import {
  formatCurrency,
  getAssistantReply,
  getDashboardMetrics,
  getDueThisWeek,
  getWeekEnd,
  getWeekRange,
  getLeadSpecificReply,
  getMeetingReply,
  getNextBestProspect,
  getStageTotals,
  resetDemoStorage,
  safeParseStored,
  type KnowledgeEntry,
  type LeadRecord,
  type TaskRecord,
} from "@/lib/leadpulse-logic";

type CrmView = "dashboard" | "pipeline" | "leads";
type DrawerTab = "summary" | "timeline" | "tasks";
type ChatMessage = { role: "visitor" | "team"; text: string };
type HelpMessage = {
  id: string;
  role: "visitor" | "guide";
  text: string;
  action?: KnowledgeEntry["action"];
  suggestions?: string[];
};

const SEEDED_IDS = new Set(SEEDED_LEADS.map((lead) => lead.id));
const STAGE_DOTS: Record<string, string> = {
  "New Inquiry": "bg-stage-new",
  "Qualified": "bg-stage-qualified",
  "Demo Booked": "bg-stage-demo",
  "Proposal Sent": "bg-stage-proposal",
  "Closed Won": "bg-stage-won",
  "Closed Lost": "bg-muted-foreground",
};
const HELP_QUESTIONS = [
  "How many meetings are scheduled today?",
  "How do I add a lead?",
  "Where can I find follow-up tasks?",
  "What do the dashboard numbers mean?",
];

function makeDefaultTasks(): TaskRecord[] {
  return (SEEDED_LEADS as LeadRecord[]).map((lead) => ({
    id: `task-${lead.id}`,
    leadId: lead.id,
    text: lead.nextStep,
    dueDate: lead.nextStepDue,
    done: false,
  }));
}

function dateLabel(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(parsed);
}

function timestampLabel(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function getSummary(lead: LeadRecord) {
  return `${lead.company} is exploring a way to ${lead.summaryInputs}. The opportunity is valued at ${formatCurrency(lead.dealValue)}, and the team is currently in ${lead.stage}. Their next step is to ${lead.nextStep.toLowerCase()} by ${dateLabel(lead.nextStepDue)}.`;
}

function suggestedEmail(lead: LeadRecord) {
  return `Hi ${lead.contact.split(" ")[0]},\n\nThanks for sharing more about ${lead.company}'s plans. Based on your interest in ${lead.summaryInputs}, I can send over a few useful details and help with the next step: ${lead.nextStep.toLowerCase()}.\n\nWould that be helpful?\n\nBest,\nThe LeadPulse team`;
}

function showValue(value: number, asCurrency = false) {
  return asCurrency ? formatCurrency(value) : new Intl.NumberFormat("en-US").format(value);
}

function CountUp({ value, currency = false, suffix = "" }: { value: number; currency?: boolean; suffix?: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let frame = 0;
    let start: number | undefined;
    const update = (now: number) => {
      if (start === undefined) start = now;
      const progress = Math.min((now - start) / 600, 1);
      setShown(Math.round(value * progress));
      if (progress < 1) frame = window.requestAnimationFrame(update);
    };
    frame = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  return <>{showValue(shown, currency)}{suffix}</>;
}

function MetricCard({ label, value, currency = false, suffix = "", caption, icon: Icon }: {
  label: string;
  value: number;
  currency?: boolean;
  suffix?: string;
  caption: string;
  icon: typeof BarChart3;
}) {
  return (
    <article className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <p className="mt-4 font-display text-3xl text-foreground sm:text-4xl"><CountUp value={value} currency={currency} suffix={suffix} /></p>
      <p className="mt-2 text-xs text-muted-foreground">{caption}</p>
    </article>
  );
}

function DashboardView({ leads, tasks, onOpenLead, onToggleTask }: {
  leads: LeadRecord[];
  tasks: TaskRecord[];
  onOpenLead: (id: string) => void;
  onToggleTask: (id: string, done: boolean) => void;
}) {
  const metrics = getDashboardMetrics(leads, tasks);
  const totals = getStageTotals(leads);
  const maxValue = Math.max(1, ...totals.map((entry) => entry.value));
  const leadById = new Map(leads.map((lead) => [lead.id, lead]));
  const activity = leads.flatMap((lead) => lead.events.map((event) => ({ lead, event })))
    .sort((a, b) => b.event.timestamp.localeCompare(a.event.timestamp)).slice(0, 6);
  const dueTasks = getDueThisWeek(tasks).slice(0, 6);
  const recommendation = getNextBestProspect(leads, tasks);
  const weekStart = new Date(`${getWeekRange(DEMO_DATE).start}T00:00:00Z`);
  const weekEnd = getWeekEnd(DEMO_DATE);

  return (
    <div className="space-y-7">
      {recommendation && <section className="rounded-xl border border-primary/25 bg-primary/[0.04] p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-primary">Next best prospect · sample recommendation</p><h2 className="mt-2 text-lg font-semibold">{recommendation.lead.company}</h2><p className="mt-1 text-sm text-muted-foreground">{recommendation.lead.contact} · {recommendation.lead.stage} · {formatCurrency(recommendation.lead.dealValue)}</p><p className="mt-3 text-sm"><span className="font-medium">Why now:</span> {recommendation.reasons.join(" · ")}</p><p className="mt-1 text-xs text-muted-foreground">Suggested next step: {recommendation.nextStep}</p></div>
          <Button className="shrink-0" onClick={() => onOpenLead(recommendation.lead.id)}>Review lead <ArrowRight className="size-4" /></Button>
        </div>
      </section>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Open pipeline value" value={metrics.openPipelineValue} currency caption="Across active opportunities" icon={BarChart3} />
        <MetricCard label="New leads this week" value={metrics.newThisWeek} caption={`Since ${dateLabel(weekStart.toISOString())}`} icon={Plus} />
        <MetricCard label="Win rate" value={metrics.winRate} suffix="%" caption={`${metrics.closedCount} closed opportunities`} icon={Check} />
        <MetricCard label="Follow-ups due" value={metrics.followUpsDue} caption={`Due through ${dateLabel(`${DEMO_DATE}T00:00:00`)}`} icon={ListChecks} />
      </div>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div><h2 className="text-base font-semibold">Pipeline by stage</h2><p className="mt-1 text-xs text-muted-foreground">Sample deal volume and value</p></div>
          <span className="font-mono text-xs text-muted-foreground">{leads.length} leads</span>
        </div>
        <div className="space-y-4">
          {totals.map((entry) => (
            <div key={entry.stage} className="grid grid-cols-[minmax(104px,1fr)_2fr_auto] items-center gap-3 sm:grid-cols-[minmax(150px,1fr)_3fr_auto] sm:gap-5">
              <div className="flex min-w-0 items-center gap-2"><span className={`size-2 shrink-0 rounded-full ${STAGE_DOTS[entry.stage] ?? "bg-muted-foreground"}`} /><span className="truncate text-xs font-medium sm:text-sm">{entry.stage}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.max(entry.value > 0 ? 5 : 0, (entry.value / maxValue) * 100)}%` }} /></div>
              <div className="min-w-[72px] text-right"><span className="font-mono text-xs text-foreground">{formatCurrency(entry.value)}</span><span className="ml-2 text-[10px] text-muted-foreground">{entry.count}</span></div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="text-base font-semibold">Recent activity</h2><p className="mt-1 text-xs text-muted-foreground">Latest updates across your leads</p></div><MessageSquareText className="size-4 text-muted-foreground" /></div>
          <div className="divide-y divide-border">
            {activity.map(({ lead, event }, index) => (
              <button key={`${lead.id}-${event.timestamp}-${index}`} onClick={() => onOpenLead(lead.id)} className="flex w-full items-start gap-3 py-3 text-left hover:bg-muted/50">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${STAGE_DOTS[lead.stage] ?? "bg-muted-foreground"}`} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{lead.company}</span><span className="mt-0.5 block text-xs text-muted-foreground">{event.text}</span></span>
                <time className="shrink-0 font-mono text-[10px] text-muted-foreground">{dateLabel(event.timestamp)}</time>
              </button>
            ))}
          </div>
        </section>
        <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="text-base font-semibold">Due this week</h2><p className="mt-1 text-xs text-muted-foreground">Open follow-ups through {dateLabel(`${weekEnd}T00:00:00`)}</p></div><ListChecks className="size-4 text-muted-foreground" /></div>
          <div className="divide-y divide-border">
            {dueTasks.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No open follow-ups this week.</p>}
            {dueTasks.map((task) => {
              const lead = leadById.get(task.leadId);
              if (!lead) return null;
              return (
                <div key={task.id} className="flex items-start gap-3 py-3">
                  <Checkbox checked={task.done} onCheckedChange={(checked) => onToggleTask(task.id, checked === true)} aria-label={`Mark ${task.text} ${task.done ? "open" : "done"}`} />
                  <button className="min-w-0 flex-1 text-left" onClick={() => onOpenLead(lead.id)}><span className={`block truncate text-sm font-medium ${task.done ? "text-muted-foreground line-through" : "text-foreground"}`}>{task.text}</span><span className="mt-0.5 block text-xs text-muted-foreground">{lead.company}</span></button>
                  <time className="shrink-0 font-mono text-[10px] text-muted-foreground">{dateLabel(task.dueDate)}</time>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function LeadCard({ lead, isNew, onOpen }: { lead: LeadRecord; isNew: boolean; onOpen: () => void }) {
  return (
    <article
      draggable
      onDragStart={(event) => event.dataTransfer.setData("text/plain", lead.id)}
      onClick={onOpen}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); } }}
      role="button"
      tabIndex={0}
      className={`cursor-pointer rounded-lg border bg-card p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${isNew ? "border-primary ring-1 ring-primary/20" : "border-border"}`}
    >
      <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-semibold">{lead.company}</h3><p className="mt-1 truncate text-xs text-muted-foreground">{lead.contact} · {lead.role}</p></div><span className="shrink-0 rounded-md bg-primary/10 px-2 py-1 font-mono text-[10px] text-primary">{lead.intentScore}%</span></div>
      <div className="mt-4 flex items-center justify-between gap-2"><span className="font-mono text-xs font-medium">{formatCurrency(lead.dealValue)}</span><span className="truncate rounded-md bg-muted px-2 py-1 text-[10px] text-muted-foreground">{lead.source}</span></div>
      <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground"><span>{isNew ? "Just now" : dateLabel(lead.lastActivityAt)}</span><span className="flex items-center gap-1"><span className={`size-1.5 rounded-full ${STAGE_DOTS[lead.stage] ?? "bg-muted-foreground"}`} />{lead.intentScore}% sample fit</span></div>
    </article>
  );
}

function PipelineView({ leads, newlyAddedId, onOpenLead, onMoveLead }: {
  leads: LeadRecord[];
  newlyAddedId: string | null;
  onOpenLead: (id: string) => void;
  onMoveLead: (id: string, stage: string) => void;
}) {
  return (
    <div className="lp-scrollbar flex gap-4 overflow-x-auto pb-5" aria-label="Lead pipeline">
      {STAGES.map((stage: string) => {
        const stageLeads = leads.filter((lead) => lead.stage === stage);
        const total = stageLeads.reduce((sum, lead) => sum + lead.dealValue, 0);
        return (
          <section key={stage} className="lp-stage-column min-h-[420px] rounded-xl border border-border bg-muted/40 p-3" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const id = event.dataTransfer.getData("text/plain"); if (id) onMoveLead(id, stage); }}>
            <div className="mb-3 flex items-start justify-between gap-2 border-b border-border px-1 pb-3">
              <div className="min-w-0"><div className="flex items-center gap-2"><span className={`size-2 rounded-full ${STAGE_DOTS[stage] ?? "bg-muted-foreground"}`} /><h2 className="truncate text-sm font-semibold">{stage}</h2></div><p className="mt-1 pl-4 font-mono text-[10px] text-muted-foreground">{stageLeads.length} leads · {formatCurrency(total)}</p></div>
              <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs text-muted-foreground">{stageLeads.length}</span>
            </div>
            <div className="space-y-2.5">
              {stageLeads.map((lead) => <LeadCard key={lead.id} lead={lead} isNew={lead.id === newlyAddedId} onOpen={() => onOpenLead(lead.id)} />)}
              {stageLeads.length === 0 && <p className="rounded-md border border-dashed border-border px-3 py-5 text-center text-xs text-muted-foreground">Drop a lead here</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

type SortKey = "company" | "contact" | "stage" | "dealValue" | "intentScore" | "source" | "lastActivityAt";

function LeadsTableView({ leads, onOpenLead }: { leads: LeadRecord[]; onOpenLead: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [scoreRange, setScoreRange] = useState([0, 100]);
  const [sortKey, setSortKey] = useState<SortKey>("lastActivityAt");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesQuery = !normalized || lead.company.toLowerCase().includes(normalized) || lead.contact.toLowerCase().includes(normalized);
      const matchesStage = stageFilter === "all" || lead.stage === stageFilter;
      const matchesSource = sourceFilter === "all" || lead.source === sourceFilter;
      return matchesQuery && matchesStage && matchesSource && lead.intentScore >= (scoreRange[0] ?? 0) && lead.intentScore <= (scoreRange[1] ?? 100);
    }).sort((a, b) => {
      const aValue = a[sortKey];
      const bValue = b[sortKey];
      const order = typeof aValue === "number" && typeof bValue === "number" ? aValue - bValue : String(aValue).localeCompare(String(bValue));
      return direction === "asc" ? order : -order;
    });
  }, [direction, leads, query, scoreRange, sourceFilter, stageFilter, sortKey]);

  const changeSort = (key: SortKey) => {
    if (sortKey === key) setDirection((current) => current === "asc" ? "desc" : "asc");
    else { setSortKey(key); setDirection("asc"); }
  };

  const headers: { key: SortKey; label: string }[] = [
    { key: "company", label: "Company" }, { key: "contact", label: "Contact" }, { key: "stage", label: "Stage" },
    { key: "dealValue", label: "Deal value" }, { key: "intentScore", label: "Sample fit" }, { key: "source", label: "Source" }, { key: "lastActivityAt", label: "Last activity" },
  ];

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company or contact" className="pl-9" aria-label="Search leads" /></div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Select value={stageFilter} onValueChange={setStageFilter}><SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="All stages" /></SelectTrigger><SelectContent><SelectItem value="all">All stages</SelectItem>{STAGES.map((stage: string) => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}</SelectContent></Select>
          <Select value={sourceFilter} onValueChange={setSourceFilter}><SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="All sources" /></SelectTrigger><SelectContent><SelectItem value="all">All sources</SelectItem>{SOURCES.map((source: string) => <SelectItem key={source} value={source}>{source}</SelectItem>)}</SelectContent></Select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <span className="text-xs font-medium text-muted-foreground">Sample fit range</span><span className="font-mono text-xs">{scoreRange[0] ?? 0}</span>
        <Slider min={0} max={100} step={1} value={scoreRange} onValueChange={(value) => { const low = value[0]; const high = value[1]; if (low !== undefined && high !== undefined) setScoreRange([low, high]); }} className="max-w-56 flex-1" aria-label="Filter by sample fit score" />
        <span className="font-mono text-xs">{scoreRange[1] ?? 100}</span><span className="ml-auto text-xs text-muted-foreground">{filtered.length} results</span>
      </div>
      <div className="lp-scrollbar overflow-x-auto">
        <table className="w-full min-w-[850px] text-left">
          <thead><tr className="border-b border-border bg-muted/40">{headers.map(({ key, label }) => <th key={key} className="px-4 py-3 text-xs font-medium text-muted-foreground"><Button variant="ghost" size="sm" className="h-7 px-1 text-xs" onClick={() => changeSort(key)}>{label}{sortKey === key ? direction === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ChevronDown className="size-3 opacity-30" />}</Button></th>)}</tr></thead>
          <tbody>{filtered.map((lead) => (
            <tr key={lead.id} tabIndex={0} onClick={() => onOpenLead(lead.id)} onKeyDown={(event) => { if (event.key === "Enter") onOpenLead(lead.id); }} className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
              <td className="px-4 py-3 text-sm font-semibold">{lead.company}</td><td className="px-4 py-3"><span className="block text-sm">{lead.contact}</span><span className="text-xs text-muted-foreground">{lead.role}</span></td>
              <td className="px-4 py-3"><span className="inline-flex items-center gap-2 whitespace-nowrap text-xs"><span className={`size-2 rounded-full ${STAGE_DOTS[lead.stage] ?? "bg-muted-foreground"}`} />{lead.stage}</span></td>
              <td className="px-4 py-3 font-mono text-xs">{formatCurrency(lead.dealValue)}</td><td className="px-4 py-3 font-mono text-xs">{lead.intentScore}%</td><td className="px-4 py-3 text-xs text-muted-foreground">{lead.source}</td><td className="px-4 py-3 font-mono text-[10px] text-muted-foreground">{dateLabel(lead.lastActivityAt)}</td>
            </tr>
          ))}</tbody>
        </table>
        {filtered.length === 0 && <p className="px-5 py-12 text-center text-sm text-muted-foreground">No leads match those filters.</p>}
      </div>
    </section>
  );
}

function LeadDrawer({ lead, tasks, onClose, onMoveLead, onToggleTask, onAddTask, onCopy, notify }: {
  lead: LeadRecord;
  tasks: TaskRecord[];
  onClose: () => void;
  onMoveLead: (id: string, stage: string) => void;
  onToggleTask: (id: string, done: boolean) => void;
  onAddTask: (leadId: string, text: string, dueDate: string) => void;
  onCopy: (text: string) => void;
  notify: (message: string) => void;
}) {
  const [tab, setTab] = useState<DrawerTab>("summary");
  const [taskText, setTaskText] = useState("");
  const [taskDue, setTaskDue] = useState(DEMO_WEEK_END);
  const leadTasks = tasks.filter((task) => task.leadId === lead.id);
  const events = [...lead.events].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const email = suggestedEmail(lead);

  return (
    <div className="fixed inset-0 z-50 bg-foreground/35" onClick={onClose} role="presentation">
      <aside role="dialog" aria-modal="true" aria-label={`${lead.company} lead details`} onClick={(event) => event.stopPropagation()} className="lp-drawer-enter absolute inset-y-0 right-0 flex w-full flex-col border-l border-border bg-background shadow-2xl shadow-foreground/15 md:max-w-[480px]">
        <div className="flex items-start justify-between border-b border-border px-5 py-5 sm:px-6">
          <div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">{lead.contact} · {lead.role}</p><h2 className="mt-1 truncate text-xl font-semibold">{lead.company}</h2><p className="mt-2 font-mono text-sm">{formatCurrency(lead.dealValue)} <span className="ml-1 font-sans text-xs text-muted-foreground">deal value</span></p></div>
          <Button variant="ghost" size="icon" aria-label="Close lead details" onClick={onClose}><X /></Button>
        </div>
        <div className="flex items-center gap-3 border-b border-border px-5 py-3 sm:px-6">
          <span className={`size-2 rounded-full ${STAGE_DOTS[lead.stage] ?? "bg-muted-foreground"}`} />
          <Select value={lead.stage} onValueChange={(stage) => onMoveLead(lead.id, stage)}><SelectTrigger className="h-8 w-full max-w-[190px]"><SelectValue /></SelectTrigger><SelectContent>{STAGES.map((stage: string) => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}</SelectContent></Select>
          <span className="ml-auto rounded-md bg-primary/10 px-2.5 py-1 font-mono text-xs text-primary">{lead.intentScore}% sample fit</span>
        </div>
        <div className="flex gap-1 border-b border-border px-4 py-2 sm:px-5">
          {(["summary", "timeline", "tasks"] as DrawerTab[]).map((name) => <Button key={name} variant="ghost" size="sm" onClick={() => setTab(name)} className={`capitalize ${tab === name ? "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary" : "text-muted-foreground"}`}>{name}</Button>)}
        </div>
        <div className="lp-scrollbar flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {tab === "summary" && (
            <div className="space-y-6">
              <section><h3 className="text-sm font-semibold">Lead summary</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{getSummary(lead)}</p><p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Sample summary dated {dateLabel(`${DEMO_DATE}T00:00:00`)} from {lead.source} activity on {dateLabel(lead.lastActivityAt)}.</p></section>
              <section className="rounded-lg border border-border bg-card p-4"><p className="text-xs font-medium text-muted-foreground">Next step</p><p className="mt-1 text-sm font-medium">{lead.nextStep}</p><p className="mt-1 font-mono text-[10px] text-muted-foreground">Due {dateLabel(lead.nextStepDue)}</p></section>
              <section className="rounded-lg border border-border bg-muted/40 p-4"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Suggested follow-up email</h3><Button variant="outline" size="sm" onClick={() => { onCopy(email); notify("Email copied to clipboard."); }}><Copy className="size-3.5" /> Copy</Button></div><pre className="lp-scrollbar mt-3 max-h-52 overflow-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted-foreground">{email}</pre></section>
            </div>
          )}
          {tab === "timeline" && (
            <section><h3 className="text-sm font-semibold">Timeline</h3><div className="mt-5 space-y-0">{events.map((event, index) => <div key={`${event.timestamp}-${index}`} className="relative flex gap-3 pb-6 last:pb-0"><div className="relative flex w-3 justify-center"><span className={`mt-1.5 size-2 rounded-full ${index === 0 ? "bg-primary" : "bg-muted-foreground/50"}`} />{index < events.length - 1 && <span className="absolute top-4 h-full w-px bg-border" />}</div><div className="min-w-0"><p className="text-sm leading-relaxed">{event.text}</p><time className="mt-1 block font-mono text-[10px] text-muted-foreground">{timestampLabel(event.timestamp)}</time></div></div>)}</div></section>
          )}
          {tab === "tasks" && (
            <section><div className="flex items-center justify-between"><div><h3 className="text-sm font-semibold">Tasks</h3><p className="mt-1 text-xs text-muted-foreground">Follow-up work for this lead</p></div><ListChecks className="size-4 text-muted-foreground" /></div>
              <div className="mt-4 divide-y divide-border">{leadTasks.map((task) => <div key={task.id} className="flex items-start gap-3 py-3"><Checkbox checked={task.done} onCheckedChange={(checked) => onToggleTask(task.id, checked === true)} aria-label={`Mark ${task.text} ${task.done ? "open" : "done"}`} /><div className="min-w-0"><p className={`text-sm ${task.done ? "text-muted-foreground line-through" : "font-medium"}`}>{task.text}</p><p className="mt-1 font-mono text-[10px] text-muted-foreground">Due {dateLabel(task.dueDate)}</p></div></div>)}</div>
              <form className="mt-5 space-y-3 rounded-lg border border-border bg-muted/40 p-4" onSubmit={(event) => { event.preventDefault(); if (!taskText.trim()) return; onAddTask(lead.id, taskText.trim(), taskDue); setTaskText(""); notify("Task added."); }}>
                <label className="block text-xs font-medium" htmlFor="new-task">Add a follow-up</label><Input id="new-task" value={taskText} onChange={(event) => setTaskText(event.target.value)} placeholder="Task name" />
                <div className="flex items-center gap-2"><Input type="date" value={taskDue} onChange={(event) => setTaskDue(event.target.value)} aria-label="Task due date" /><Button type="submit" size="sm"><Plus className="size-4" /> Add task</Button></div>
              </form>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}

function ChatModal({ open, onClose, onComplete }: { open: boolean; onClose: () => void; onComplete: (name: string, email: string, prompt: string) => void }) {
  const [step, setStep] = useState<"quick" | "pending" | "name" | "email">("quick");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep("quick");
    setMessages([{ role: "team", text: "Hi there — what can we help with today?" }]);
    setPrompt("");
    setName("");
    setEmail("");
    setTyping(false);
  }, [open]);

  useEffect(() => {
    if (!open || step !== "pending") return;
    setTyping(true);
    const timer = window.setTimeout(() => {
      const response = CHAT_QUICK_REPLIES.find((item) => item.prompt === prompt)?.reply ?? "Thanks for sharing that. The team can follow up with more information.";
      setMessages((current) => [...current, { role: "team", text: response }, { role: "team", text: CHAT_QUALIFICATION_PROMPTS.name }]);
      setTyping(false);
      setStep("name");
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [open, prompt, step]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/35 p-0 sm:p-5" onClick={onClose} role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="chat-title" onClick={(event) => event.stopPropagation()} className="flex h-full w-full flex-col overflow-hidden border border-border bg-background shadow-2xl shadow-foreground/15 sm:h-[min(680px,90vh)] sm:max-w-[420px] sm:rounded-xl">
        <header className="flex items-start justify-between border-b border-border px-5 py-4"><div><h2 id="chat-title" className="font-semibold">Website chat</h2><p className="mt-1 text-xs text-muted-foreground">Scripted prototype</p></div><Button variant="ghost" size="icon" onClick={onClose} aria-label="Close website chat"><X /></Button></header>
        <div className="lp-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`max-w-[88%] rounded-lg border px-3 py-2.5 text-sm leading-relaxed ${message.role === "team" ? "border-border bg-card text-foreground" : "ml-auto border-primary bg-primary text-primary-foreground"}`}>{message.text}</div>)}
          {typing && <div className="flex w-fit items-center gap-1 rounded-lg border border-border bg-card px-3 py-3" aria-label="The team is typing"><span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-.25s]" /><span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-.1s]" /><span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" /></div>}
          {step === "name" && <form className="flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); if (!name.trim()) return; setMessages((current) => [...current, { role: "visitor", text: name.trim() }, { role: "team", text: CHAT_QUALIFICATION_PROMPTS.email }]); setStep("email"); }}><Input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" aria-label="Your name" /><Button type="submit" size="icon" aria-label="Continue"><ArrowRight /></Button></form>}
          {step === "email" && <form className="flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); if (!email.includes("@")) return; const cleanEmail = email.trim(); setMessages((current) => [...current, { role: "visitor", text: cleanEmail }, { role: "team", text: CHAT_QUALIFICATION_PROMPTS.complete }]); onComplete(name.trim(), cleanEmail, prompt); }}><Input autoFocus type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" aria-label="Work email" required /><Button type="submit" size="icon" aria-label="Finish chat"><Send /></Button></form>}
        </div>
        {step === "quick" && <div className="space-y-2 border-t border-border p-4"><p className="text-xs font-medium text-muted-foreground">Choose a message</p>{CHAT_QUICK_REPLIES.map((item) => <Button key={item.prompt} variant="outline" className="h-auto w-full justify-start whitespace-normal py-2.5 text-left text-xs" onClick={() => { setPrompt(item.prompt); setMessages((current) => [...current, { role: "visitor", text: item.prompt }]); setStep("pending"); }}>{item.prompt}</Button>)}</div>}
        {(step === "name" || step === "email") && <p className="border-t border-border px-4 py-3 text-center text-[10px] text-muted-foreground">Your details stay in this browser demo.</p>}
      </section>
    </div>
  );
}

function HelpPanel({ open, messages, onClose, onAsk, onAction }: {
  open: boolean;
  messages: HelpMessage[];
  onClose: () => void;
  onAsk: (question: string) => void;
  onAction: (target: string) => void;
}) {
  const [question, setQuestion] = useState("");
  if (!open) return null;
  const submit = (value: string) => { if (!value.trim()) return; onAsk(value.trim()); setQuestion(""); };

  return (
    <div className="fixed inset-0 z-40 flex flex-col border border-border bg-background shadow-2xl shadow-foreground/15 md:inset-auto md:bottom-5 md:right-5 md:h-[min(640px,85vh)] md:w-[380px] md:rounded-xl" role="dialog" aria-modal="true" aria-label="LeadPulse CRM Assistant">
      <header className="flex items-start justify-between border-b border-border px-4 py-4"><div><h2 className="text-sm font-semibold">LeadPulse CRM Assistant</h2><p className="mt-1 text-xs text-muted-foreground">Ask about leads, follow-ups, and sample meetings.</p></div><Button variant="ghost" size="icon" onClick={onClose} aria-label="Close CRM assistant"><X /></Button></header>
      <div className="lp-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && <><div className="max-w-[92%] rounded-lg border border-border bg-card p-3 text-sm leading-relaxed">Hi, I can answer questions using the sample CRM data. Try asking about today’s meetings, a lead’s next step, or how a workflow works.</div><div className="space-y-2">{HELP_QUESTIONS.map((item) => <Button key={item} variant="outline" className="h-auto w-full justify-start whitespace-normal py-2 text-left text-xs" onClick={() => submit(item)}>{item}</Button>)}</div></>}
        {messages.map((message) => (
          <div key={message.id} className={`max-w-[94%] rounded-lg border p-3 ${message.role === "visitor" ? "ml-auto border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
            <p className="whitespace-pre-line text-sm leading-relaxed">{message.text}</p>
            {message.action && <Button variant="outline" size="sm" className="mt-3" onClick={() => onAction(message.action?.target ?? "pipeline")}>{message.action.label}<ArrowRight className="size-3.5" /></Button>}
            {message.suggestions && <div className="mt-3 space-y-2">{message.suggestions.map((item) => <Button key={item} variant="outline" className="h-auto w-full justify-start whitespace-normal py-2 text-left text-xs" onClick={() => submit(item)}>{item}</Button>)}</div>}
          </div>
        ))}
      </div>
      <form className="flex items-center gap-2 border-t border-border p-3" onSubmit={(event) => { event.preventDefault(); submit(question); }}><Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about leads, tasks, or meetings" aria-label="Ask the LeadPulse CRM assistant" /><Button type="submit" size="icon" aria-label="Send question"><Send /></Button></form>
    </div>
  );
}

export function LeadPulseApp({ initialView = "pipeline", initialHelp = false }: { initialView?: CrmView; initialHelp?: boolean }) {
  const [page, setPage] = useState<CrmView>(initialView);
  const [leads, setLeads] = useState<LeadRecord[]>(SEEDED_LEADS as LeadRecord[]);
  const [tasks, setTasks] = useState<TaskRecord[]>(makeDefaultTasks());
  const [timelineEvents, setTimelineEvents] = useState<Record<string, LeadRecord["events"]>>({});
  const [hydrated, setHydrated] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(initialHelp);
  const [helpMessages, setHelpMessages] = useState<HelpMessage[]>([]);
  const [resetOpen, setResetOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [newlyAddedId, setNewlyAddedId] = useState<string | null>(null);

  useEffect(() => {
    const overrides = safeParseStored<Record<string, string>>(localStorage.getItem(STORAGE_KEYS.stages), {});
    const extraEvents = safeParseStored<Record<string, LeadRecord["events"]>>(localStorage.getItem(STORAGE_KEYS.events), {});
    const addedLeads = safeParseStored<LeadRecord[]>(localStorage.getItem(STORAGE_KEYS.newLeads), []);
    const storedTasks = safeParseStored<TaskRecord[]>(localStorage.getItem(STORAGE_KEYS.tasks), makeDefaultTasks());
    const restored = (SEEDED_LEADS as LeadRecord[]).map((lead) => ({
      ...lead,
      stage: overrides[lead.id] ?? lead.stage,
      events: [...lead.events, ...(extraEvents[lead.id] ?? [])],
    }));
    setLeads([...restored, ...addedLeads]);
    setTimelineEvents(extraEvents);
    setTasks(storedTasks);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const saveOrRemove = (key: string, value: unknown, hasChanges: boolean) => {
      if (hasChanges) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    };
    const addedLeads = leads.filter((lead) => !SEEDED_IDS.has(lead.id));
    const stageChanges = Object.fromEntries(leads.filter((lead) => {
      const seeded = (SEEDED_LEADS as LeadRecord[]).find((item) => item.id === lead.id);
      return seeded && seeded.stage !== lead.stage;
    }).map((lead) => [lead.id, lead.stage]));
    const defaults = makeDefaultTasks();
    saveOrRemove(STORAGE_KEYS.newLeads, addedLeads, addedLeads.length > 0);
    saveOrRemove(STORAGE_KEYS.events, timelineEvents, Object.keys(timelineEvents).length > 0);
    saveOrRemove(STORAGE_KEYS.stages, stageChanges, Object.keys(stageChanges).length > 0);
    saveOrRemove(STORAGE_KEYS.tasks, tasks, JSON.stringify(tasks) !== JSON.stringify(defaults));
  }, [hydrated, leads, tasks, timelineEvents]);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  const selectedLead = leads.find((lead) => lead.id === selectedLeadId) ?? null;

  const moveLead = (id: string, stage: string) => {
    const current = leads.find((lead) => lead.id === id);
    if (!current || current.stage === stage) return;
    const event = { type: "stage", text: `Moved to ${stage}`, timestamp: new Date().toISOString() };
    setLeads((items) => items.map((lead) => lead.id === id ? { ...lead, stage, lastActivityAt: event.timestamp, events: [...lead.events, event] } : lead));
    if (SEEDED_IDS.has(id)) setTimelineEvents((currentEvents) => ({ ...currentEvents, [id]: [...(currentEvents[id] ?? []), event] }));
  };

  const toggleTask = (id: string, done: boolean) => setTasks((items) => items.map((task) => task.id === id ? { ...task, done } : task));
  const addTask = (leadId: string, text: string, dueDate: string) => setTasks((items) => [...items, { id: crypto.randomUUID(), leadId, text, dueDate, done: false }]);

  const addChatLead = (name: string, email: string, prompt: string) => {
    const leadId = `lead-${crypto.randomUUID()}`;
    const at = `${DEMO_DATE}T12:00:00`;
    const lead: LeadRecord = {
      id: leadId,
      company: email.split("@")[1]?.split(".")[0]?.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) || "New company",
      contact: name,
      role: "New contact",
      email,
      dealValue: prompt.includes("25-person") ? 25000 : 18000,
      stage: "Qualified",
      source: "Website chat",
      intentScore: 88,
      createdAt: at,
      lastActivityAt: at,
      summaryInputs: prompt.toLowerCase(),
      nextStep: "Schedule a discovery call",
      nextStepDue: DEMO_WEEK_END,
      events: [{ type: "chat", text: "Chat completed on website.", timestamp: at }],
    };
    setLeads((items) => [lead, ...items]);
    setTasks((items) => [...items, { id: `task-${leadId}`, leadId, text: lead.nextStep, dueDate: lead.nextStepDue, done: false }]);
    setNewlyAddedId(leadId);
    setChatOpen(false);
    setPage("pipeline");
    notify("New lead added from website chat.");
    window.setTimeout(() => setNewlyAddedId(null), 2200);
  };

  const toggleReset = () => {
    resetDemoStorage(localStorage);
    setLeads(SEEDED_LEADS as LeadRecord[]);
    setTasks(makeDefaultTasks());
    setTimelineEvents({});
    setSelectedLeadId(null);
    setHelpMessages([]);
    setResetOpen(false);
    notify("Demo reset to the original sample data.");
  };

  const copyToClipboard = (text: string) => {
    if (navigator.clipboard) void navigator.clipboard.writeText(text).catch(() => notify("Clipboard access was unavailable."));
  };

  const askHelp = (question: string) => {
    const meetingReply = getMeetingReply(question, leads, DEMO_MEETINGS);
    const leadReply = meetingReply ? null : getLeadSpecificReply(question, leads, tasks);
    const reply = getAssistantReply(question);
    const action = !meetingReply && !leadReply && "action" in reply ? reply.action : undefined;
    const suggestions = !meetingReply && !leadReply && "suggestions" in reply ? reply.suggestions : undefined;
    const visitorMessage: HelpMessage = { id: crypto.randomUUID(), role: "visitor", text: question };
    const guideMessage: HelpMessage = {
      id: crypto.randomUUID(),
      role: "guide",
      text: meetingReply ?? leadReply ?? reply.answer,
      ...(action ? { action } : {}),
      ...(suggestions ? { suggestions } : {}),
    };
    setHelpMessages((items) => [...items, visitorMessage, guideMessage].slice(-16));
  };

  const runHelpAction = (target: string) => {
    if (target === "chat") { setChatOpen(true); setHelpOpen(false); return; }
    if (target.startsWith("lead:")) {
      const company = target.slice("lead:".length).toLowerCase();
      const match = leads.find((lead) => lead.company.toLowerCase().includes(company));
      if (match) setSelectedLeadId(match.id);
      setHelpOpen(false);
      return;
    }
    if (target === "dashboard" || target === "pipeline" || target === "leads") setPage(target);
    setHelpOpen(false);
  };

  const pageMeta = {
    dashboard: { title: "Dashboard", subtitle: "A quick read on your pipeline and follow-ups.", icon: LayoutDashboard },
    pipeline: { title: "Pipeline", subtitle: "Move each opportunity toward its next step.", icon: PanelsTopLeft },
    leads: { title: "Leads", subtitle: "Search and review every active relationship.", icon: Search },
  }[page];
  const PageIcon = pageMeta.icon;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-4 sm:gap-8"><Link to="/" className="shrink-0 text-lg font-semibold">LeadPulse</Link><nav className="flex items-center gap-1 overflow-x-auto" aria-label="CRM pages">{(["dashboard", "pipeline", "leads"] as CrmView[]).map((item) => <Button key={item} size="sm" variant="ghost" onClick={() => setPage(item)} className={`capitalize ${page === item ? "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary" : "text-muted-foreground"}`}>{item}</Button>)}</nav></div>
          <div className="flex items-center gap-1 sm:gap-2"><Button size="sm" variant="outline" onClick={() => setChatOpen(true)} className="px-2 sm:px-3"><MessageSquareText className="size-4" /><span className="hidden sm:inline">Simulate website chat</span><span className="sr-only sm:hidden">Simulate website chat</span></Button><Button size="sm" variant="outline" onClick={() => setHelpOpen(true)} className="px-2 sm:px-3"><CircleHelp className="size-4" /><span className="hidden sm:inline">Ask LeadPulse</span><span className="sr-only sm:hidden">Ask LeadPulse</span></Button><Button size="sm" variant="ghost" onClick={() => setResetOpen(true)} className="px-2 sm:px-3">Reset demo</Button></div>
        </div>
      </header>
      <div className="border-b border-border bg-primary/5 px-4 py-2 text-center text-xs text-muted-foreground">Sample data for demonstration</div>
      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex items-end justify-between gap-3"><div><div className="flex items-center gap-2"><PageIcon className="size-4 text-primary" /><h1 className="text-2xl font-semibold">{pageMeta.title}</h1></div><p className="mt-1 text-sm text-muted-foreground">{pageMeta.subtitle}</p></div><span className="hidden font-mono text-xs text-muted-foreground sm:block">{dateLabel(`${DEMO_DATE}T00:00:00`)}</span></div>
        {page === "dashboard" && <DashboardView leads={leads} tasks={tasks} onOpenLead={setSelectedLeadId} onToggleTask={toggleTask} />}
        {page === "pipeline" && <PipelineView leads={leads} newlyAddedId={newlyAddedId} onOpenLead={setSelectedLeadId} onMoveLead={moveLead} />}
        {page === "leads" && <LeadsTableView leads={leads} onOpenLead={setSelectedLeadId} />}
      </div>

      {selectedLead && <LeadDrawer key={selectedLead.id} lead={selectedLead} tasks={tasks} onClose={() => setSelectedLeadId(null)} onMoveLead={moveLead} onToggleTask={toggleTask} onAddTask={addTask} onCopy={copyToClipboard} notify={notify} />}
      <ChatModal open={chatOpen} onClose={() => setChatOpen(false)} onComplete={addChatLead} />
      <HelpPanel open={helpOpen} messages={helpMessages} onClose={() => setHelpOpen(false)} onAsk={askHelp} onAction={runHelpAction} />

      {resetOpen && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/35 p-4" role="presentation" onClick={() => setResetOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="reset-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-xl shadow-foreground/10"><h2 id="reset-title" className="text-lg font-semibold">Reset this demo?</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">This restores the eight sample leads and removes locally added leads, timeline changes, stage moves, and tasks.</p><div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button><Button onClick={toggleReset}>Reset demo</Button></div></section></div>}
      {toast && <div role="status" className="fixed bottom-4 left-1/2 z-[70] -translate-x-1/2 rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-lg shadow-foreground/10">{toast}</div>}
    </main>
  );
}
