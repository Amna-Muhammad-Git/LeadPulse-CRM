import { DEMO_DATE, DEMO_WEEK_END, STAGES, STORAGE_KEYS } from "@/data/config.js";
import { HELP_SUGGESTIONS, KNOWLEDGE_BASE } from "@/data/knowledgeBase.js";

export type LeadRecord = {
  id: string;
  company: string;
  contact: string;
  role: string;
  email: string;
  dealValue: number;
  stage: string;
  source: string;
  intentScore: number;
  createdAt: string;
  lastActivityAt: string;
  summaryInputs: string;
  nextStep: string;
  nextStepDue: string;
  events: { type: string; text: string; timestamp: string }[];
};

export type TaskRecord = {
  id: string;
  leadId: string;
  text: string;
  dueDate: string;
  done: boolean;
};

export type KnowledgeEntry = {
  id: string;
  question: string;
  keywords: string[];
  answer: string;
  action?: { label: string; target: string };
};

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "can", "do", "does", "for", "how", "i", "in", "is", "it",
  "me", "my", "of", "on", "the", "to", "what", "where", "which", "with", "you", "your",
]);

export function tokenizeQuestion(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

export function matchKnowledgeQuestion(
  question: string,
  entries: KnowledgeEntry[] = KNOWLEDGE_BASE as KnowledgeEntry[],
) {
  const tokens = new Set(tokenizeQuestion(question));
  if (tokens.size === 0) return null;

  let best: KnowledgeEntry | null = null;
  let bestScore = 0;
  for (const entry of entries) {
    const keywords = new Set(entry.keywords.flatMap((keyword) => tokenizeQuestion(keyword)));
    const matches = [...tokens].filter((token) => keywords.has(token)).length;
    const score = matches / tokens.size;
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }

  return bestScore >= 0.28 ? { entry: best, score: bestScore } : null;
}

export function getAssistantReply(question: string, entries: KnowledgeEntry[] = KNOWLEDGE_BASE as KnowledgeEntry[]) {
  const match = matchKnowledgeQuestion(question, entries);
  if (match?.entry) return { answer: match.entry.answer, action: match.entry.action, matched: true };
  return {
    answer: "I don't have that in the guide yet. Try one of these:",
    suggestions: HELP_SUGGESTIONS,
    matched: false,
  };
}

export function getLeadSpecificReply(question: string, leads: LeadRecord[], tasks: TaskRecord[]) {
  const normalized = question.toLowerCase();
  const lead = leads.find((item) => normalized.includes(item.company.toLowerCase()));
  if (!lead) return null;

  if (normalized.includes("next step") || normalized.includes("follow up") || normalized.includes("follow-up")) {
    const task = tasks.find((item) => item.leadId === lead.id && !item.done);
    return `${lead.company}'s next step is ${task?.text ?? lead.nextStep}, due ${task?.dueDate ?? lead.nextStepDue}.`;
  }

  if (normalized.includes("timeline") || normalized.includes("last activity") || normalized.includes("latest")) {
    const latest = [...lead.events].sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
    return latest ? `${lead.company}: ${latest.text} (${latest.timestamp.slice(0, 10)}).` : `There are no timeline events for ${lead.company} yet.`;
  }

  return `${lead.company} is in ${lead.stage} with a ${lead.intentScore}% match score and a ${formatCurrency(lead.dealValue)} deal value.`;
}

export function getWeekRange(referenceDate: string = DEMO_DATE) {
  const date = new Date(`${referenceDate}T00:00:00Z`);
  const day = date.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + mondayOffset);
  const start = date.toISOString().slice(0, 10);
  const weekEndDate = new Date(`${start}T00:00:00Z`);
  weekEndDate.setUTCDate(weekEndDate.getUTCDate() + 6);
  return { start, end: weekEndDate.toISOString().slice(0, 10) };
}

export function getDashboardMetrics(
  leads: LeadRecord[],
  tasks: TaskRecord[],
  referenceDate: string = DEMO_DATE,
) {
  const closedLeads = leads.filter((lead) => lead.stage === "Closed Won" || lead.stage === "Closed Lost");
  const openLeads = leads.filter((lead) => !closedLeads.includes(lead));
  const wonLeads = closedLeads.filter((lead) => lead.stage === "Closed Won");
  const range = getWeekRange(referenceDate);
  return {
    openPipelineValue: openLeads.reduce((sum, lead) => sum + lead.dealValue, 0),
    newThisWeek: leads.filter((lead) => {
      const created = lead.createdAt.slice(0, 10);
      return created >= range.start && created <= referenceDate;
    }).length,
    winRate: closedLeads.length === 0 ? 0 : Math.round((wonLeads.length / closedLeads.length) * 100),
    closedCount: closedLeads.length,
    followUpsDue: tasks.filter((task) => !task.done && task.dueDate <= referenceDate).length,
  };
}

export function getStageTotals(leads: LeadRecord[]) {
  return STAGES.map((stage: string) => {
    const stageLeads = leads.filter((lead) => lead.stage === stage);
    return {
      stage,
      count: stageLeads.length,
      value: stageLeads.reduce((sum, lead) => sum + lead.dealValue, 0),
    };
  });
}

export function getDueThisWeek(tasks: TaskRecord[], referenceDate: string = DEMO_DATE) {
  const { start, end } = getWeekRange(referenceDate);
  return tasks.filter((task) => !task.done && task.dueDate >= start && task.dueDate <= end);
}

export function getWeekEnd(referenceDate: string = DEMO_DATE) {
  return getWeekRange(referenceDate).end ?? DEMO_WEEK_END;
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function resetDemoStorage(storage: Pick<Storage, "removeItem">) {
  Object.values(STORAGE_KEYS).forEach((key) => storage.removeItem(key));
}

export function safeParseStored<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}