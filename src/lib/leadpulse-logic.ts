import { DEMO_DATE, DEMO_WEEK_END, STAGES, STORAGE_KEYS } from "@/data/config.js";
import { HELP_SUGGESTIONS, KNOWLEDGE_BASE } from "@/data/knowledgeBase.js";
import { DEMO_MEETINGS } from "@/data/meetings.js";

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

export type MeetingRecord = {
  id: string;
  leadId: string;
  title: string;
  date: string;
  time: string;
  status: "scheduled" | "completed" | "canceled";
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

export function getMeetingReply(
  question: string,
  leads: LeadRecord[],
  meetings: MeetingRecord[] = DEMO_MEETINGS as MeetingRecord[],
  referenceDate: string = DEMO_DATE,
) {
  const normalized = question.toLowerCase();
  const hasMeetingIntent = /\b(meeting|meetings|appointment|appointments|calendar)\b/.test(normalized);
  if (!hasMeetingIntent) return null;

  const { start, end } = getWeekRange(referenceDate);
  let rangeStart = referenceDate;
  let rangeEnd = referenceDate;
  let rangeLabel = "today";
  if (normalized.includes("tomorrow")) {
    const tomorrow = new Date(`${referenceDate}T00:00:00Z`);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    rangeStart = rangeEnd = tomorrow.toISOString().slice(0, 10);
    rangeLabel = "tomorrow";
  } else if (normalized.includes("this week") || normalized.includes("weekly")) {
    rangeStart = start;
    rangeEnd = end;
    rangeLabel = "this week";
  }

  const scheduled = meetings
    .filter((meeting) => meeting.status === "scheduled" && meeting.date >= rangeStart && meeting.date <= rangeEnd)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  const dateLabel = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${rangeStart}T00:00:00Z`));
  if (scheduled.length === 0) {
    return `There are no sample meetings scheduled for ${rangeLabel} (${dateLabel}).`;
  }

  const details = scheduled.map((meeting) => {
    const [hourText, minute] = meeting.time.split(":");
    const hour = Number(hourText);
    const time = `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}`;
    const company = leads.find((lead) => lead.id === meeting.leadId)?.company ?? "a prospect";
    return `${time} — ${meeting.title} with ${company}`;
  });
  return `You have ${scheduled.length} sample ${scheduled.length === 1 ? "meeting" : "meetings"} scheduled ${rangeLabel}${rangeLabel === "this week" ? ` (${dateLabel}–${new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${rangeEnd}T00:00:00Z`))})` : ` (${dateLabel})`}:\n${details.join("\n")}\n\nThese are demo calendar entries.`;
}

export function getLeadPriority(lead: LeadRecord, tasks: TaskRecord[], referenceDate: string = DEMO_DATE) {
  const openTask = tasks.find((task) => task.leadId === lead.id && !task.done);
  const dueDate = openTask?.dueDate ?? lead.nextStepDue;
  const dueDelta = Math.round((Date.parse(`${dueDate}T00:00:00Z`) - Date.parse(`${referenceDate}T00:00:00Z`)) / 86400000);
  const lastActivity = lead.events.reduce((latest, event) => event.timestamp > latest ? event.timestamp : latest, lead.lastActivityAt);
  const activityDelta = Math.max(0, Math.round((Date.parse(`${referenceDate}T00:00:00Z`) - Date.parse(`${lastActivity.slice(0, 10)}T00:00:00Z`)) / 86400000));
  const reasons: string[] = [];
  let score = lead.intentScore * 0.45;
  if (dueDelta <= 0) { score += 35; reasons.push(dueDelta < 0 ? `Follow-up is ${Math.abs(dueDelta)} day${Math.abs(dueDelta) === 1 ? "" : "s"} overdue` : "Follow-up is due today"); }
  else if (dueDelta <= 3) { score += 25; reasons.push(`Follow-up is due in ${dueDelta} day${dueDelta === 1 ? "" : "s"}`); }
  else if (dueDelta <= 7) { score += 12; reasons.push("Follow-up is due this week"); }
  if (activityDelta <= 2) { score += 20; reasons.push("Recent lead activity"); }
  else if (activityDelta <= 5) { score += 10; reasons.push("Lead activity within five days"); }
  if (lead.stage === "Demo Booked" || lead.stage === "Proposal Sent") { score += 8; reasons.push(`Active ${lead.stage.toLowerCase()} opportunity`); }
  if (!reasons.length) reasons.push("Strongest sample fit score among active leads");
  return { score: Math.round(score), reasons, dueDate, nextStep: openTask?.text ?? lead.nextStep };
}

export function getNextBestProspect(leads: LeadRecord[], tasks: TaskRecord[], referenceDate: string = DEMO_DATE) {
  return leads.filter((lead) => lead.stage !== "Closed Won" && lead.stage !== "Closed Lost")
    .map((lead) => ({ lead, ...getLeadPriority(lead, tasks, referenceDate) }))
    .sort((a, b) => b.score - a.score || a.lead.company.localeCompare(b.lead.company))[0] ?? null;
}

export function getLeadSpecificReply(question: string, leads: LeadRecord[], tasks: TaskRecord[]) {
  const normalized = question.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const paddedQuestion = ` ${normalized.replace(/[^a-z0-9]+/g, " ").trim()} `;
  const lead = [...leads].sort((a, b) => b.company.length - a.company.length).find((item) => {
    const name = item.company.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    return paddedQuestion.includes(` ${name} `);
  });
  if (!lead) return null;
  const questionTokens = new Set(tokenizeQuestion(normalized));
  const priority = getLeadPriority(lead, tasks);
  if (["why", "priority", "prioritize", "call", "contact"].some((token) => questionTokens.has(token))) {
    return `${lead.company} is ranked highly for follow-up because ${priority.reasons.join(" and ").toLowerCase()}. The suggested next step is ${priority.nextStep}. This is a sample-data recommendation, not a live AI prediction.`;
  }
  if (["next", "step", "follow", "follow-up", "due", "task"].some((token) => questionTokens.has(token))) {
    return `${lead.company}'s next step is ${priority.nextStep}, due ${priority.dueDate}.`;
  }
  if (["timeline", "history", "activity", "latest", "recent"].some((token) => questionTokens.has(token))) {
    const latest = [...lead.events].sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
    return latest ? `${lead.company}: ${latest.text} (${latest.timestamp.slice(0, 10)}).` : `There are no timeline events for ${lead.company} yet.`;
  }
  if (["score", "fit", "match", "qualified"].some((token) => questionTokens.has(token))) {
    return `${lead.company} has a ${lead.intentScore}% sample fit score and is in ${lead.stage}. The score is seeded demo data, not a live prediction.`;
  }
  return `${lead.company} is in ${lead.stage} with a ${lead.intentScore}% sample fit score and a ${formatCurrency(lead.dealValue)} deal value. Its next step is ${priority.nextStep}, due ${priority.dueDate}.`;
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
