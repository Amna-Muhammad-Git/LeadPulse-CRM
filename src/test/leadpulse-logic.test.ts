import { describe, expect, it } from "vitest";

import { DEMO_DATE, STAGES, STORAGE_KEYS } from "@/data/config.js";
import { HELP_SUGGESTIONS, KNOWLEDGE_BASE } from "@/data/knowledgeBase.js";
import {
  getAssistantReply,
  getDashboardMetrics,
  getDueThisWeek,
  getStageTotals,
  resetDemoStorage,
  type LeadRecord,
  type TaskRecord,
} from "@/lib/leadpulse-logic";

const metricLeads: LeadRecord[] = [
  {
    id: "open",
    company: "Open Co",
    contact: "Ari Lee",
    role: "Founder",
    email: "ari@example.com",
    dealValue: 12000,
    stage: "New Inquiry",
    source: "Referral",
    intentScore: 70,
    createdAt: "2026-12-07T09:00:00",
    lastActivityAt: "2026-12-07T09:00:00",
    summaryInputs: "test",
    nextStep: "Follow up",
    nextStepDue: "2026-12-10",
    events: [],
  },
  {
    id: "won",
    company: "Won Co",
    contact: "Sam Kim",
    role: "CEO",
    email: "sam@example.com",
    dealValue: 9000,
    stage: "Closed Won",
    source: "Email",
    intentScore: 90,
    createdAt: "2026-12-04T09:00:00",
    lastActivityAt: "2026-12-09T09:00:00",
    summaryInputs: "test",
    nextStep: "Onboard",
    nextStepDue: "2026-12-11",
    events: [],
  },
  {
    id: "lost",
    company: "Lost Co",
    contact: "Dev Rao",
    role: "VP Sales",
    email: "dev@example.com",
    dealValue: 5000,
    stage: "Closed Lost",
    source: "LinkedIn",
    intentScore: 45,
    createdAt: "2026-12-03T09:00:00",
    lastActivityAt: "2026-12-05T09:00:00",
    summaryInputs: "test",
    nextStep: "None",
    nextStepDue: "2026-12-06",
    events: [],
  },
];

const metricTasks: TaskRecord[] = [
  { id: "due", leadId: "open", text: "Follow up", dueDate: "2026-12-10", done: false },
  { id: "done", leadId: "won", text: "Onboard", dueDate: "2026-12-09", done: true },
  { id: "later", leadId: "won", text: "Check in", dueDate: "2026-12-11", done: false },
];

describe("LeadPulse demo rules", () => {
  it("keeps the six pipeline stages in the requested order and uses the fixed demo date", () => {
    expect(STAGES).toEqual(["New Inquiry", "Qualified", "Demo Booked", "Proposal Sent", "Closed Won", "Closed Lost"]);
    expect(DEMO_DATE).toBe("2026-12-10");
  });

  it("calculates open value, current-week leads, win rate, and follow-ups through December 10", () => {
    expect(getDashboardMetrics(metricLeads, metricTasks)).toEqual({
      openPipelineValue: 12000,
      newThisWeek: 1,
      winRate: 50,
      closedCount: 2,
      followUpsDue: 1,
    });
  });

  it("counts each lead and deal amount in its pipeline stage", () => {
    expect(getStageTotals(metricLeads)).toEqual([
      { stage: "New Inquiry", count: 1, value: 12000 },
      { stage: "Qualified", count: 0, value: 0 },
      { stage: "Demo Booked", count: 0, value: 0 },
      { stage: "Proposal Sent", count: 0, value: 0 },
      { stage: "Closed Won", count: 1, value: 9000 },
      { stage: "Closed Lost", count: 1, value: 5000 },
    ]);
  });

  it("lists only incomplete tasks scheduled within the demo week", () => {
    expect(getDueThisWeek(metricTasks).map((task) => task.id)).toEqual(["due", "later"]);
  });

  it.each([
    ["How do I add a lead?", "add-lead"],
    ["How do I move a lead between stages?", "move-stage"],
    ["What does the intent score mean?", "intent-score"],
    ["How are lead summaries generated?", "summary-generation"],
    ["Where can I find follow-up tasks?", "follow-ups"],
    ["How do I filter leads?", "filter-leads"],
    ["What do the dashboard numbers mean?", "dashboard-numbers"],
    ["How do I reset the demo?", "reset-demo"],
    ["How does website chat create leads?", "website-chat"],
    ["How do I open a lead's timeline?", "lead-timeline"],
  ])("matches the built-in help guide question: %s", (question, id) => {
    const reply = getAssistantReply(question, KNOWLEDGE_BASE);
    expect(reply.matched).toBe(true);
    expect(KNOWLEDGE_BASE.find((entry) => entry.id === id)?.answer).toBe(reply.answer);
  });

  it("shows the explicit suggestions when a question is outside the guide", () => {
    expect(getAssistantReply("Can you explain quantum banana navigation?", KNOWLEDGE_BASE)).toEqual({
      answer: "I don't have that in the guide yet. Try one of these:",
      suggestions: HELP_SUGGESTIONS,
      matched: false,
    });
  });

  it("clears all local storage keys used for new leads, timeline events, tasks, and stage changes", () => {
    const removed: string[] = [];
    resetDemoStorage({ removeItem: (key) => removed.push(key) });
    expect(removed).toEqual(Object.values(STORAGE_KEYS));
  });
});