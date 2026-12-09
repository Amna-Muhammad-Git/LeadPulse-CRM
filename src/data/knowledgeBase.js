/** @type {{id: string, question: string, keywords: string[], answer: string, action?: {label: string, target: string}}[]} */
export const KNOWLEDGE_BASE = [
  {
    id: "add-lead",
    question: "How do I add a lead?",
    keywords: ["add", "create", "new", "lead", "website", "chat", "simulate"],
    answer: "In this scripted prototype, a completed website chat adds a new lead to Qualified. Open Simulate website chat in the app bar and finish the short name-and-email flow.",
    action: { label: "Simulate website chat", target: "chat" },
  },
  {
    id: "move-stage",
    question: "How do I move a lead between stages?",
    keywords: ["move", "change", "stage", "stages", "lead", "between", "pipeline", "drag", "drop", "board"],
    answer: "On Pipeline, drag a lead card into another column. You can also change its stage from the stage menu in the lead drawer; both actions add an entry to the timeline.",
    action: { label: "Open Pipeline", target: "pipeline" },
  },
  {
    id: "intent-score",
    question: "What does the intent score mean?",
    keywords: ["intent", "score", "match", "fit", "qualification", "number"],
    answer: "The fit score is seeded sample data for this demo, not a live AI prediction. The separate priority recommendation uses the sample score, follow-up due date, sales stage, and recent activity to explain who to contact next.",
  },
  {
    id: "summary-generation",
    question: "How are lead summaries generated?",
    keywords: ["summary", "summaries", "generated", "generation", "template", "source", "activity"],
    answer: "Each summary is assembled from the lead's sample need, deal value, stage, and timing. The drawer shows the source and activity date used for that template.",
  },
  {
    id: "follow-ups",
    question: "Where can I find follow-up tasks?",
    keywords: ["follow", "follow-up", "task", "tasks", "due", "next", "step"],
    answer: "The Dashboard lists due follow-ups, and each lead drawer has a Tasks tab for its next step. Mark a task complete there or from the dashboard list.",
    action: { label: "Open Dashboard", target: "dashboard" },
  },
  {
    id: "filter-leads",
    question: "How do I filter leads?",
    keywords: ["filter", "search", "lead", "leads", "stage", "source", "score"],
    answer: "Open Leads and use the search field, stage and source menus, or the score slider. The table can also be sorted by clicking a column heading.",
    action: { label: "Open Leads", target: "leads" },
  },
  {
    id: "dashboard-numbers",
    question: "What do the dashboard numbers mean?",
    keywords: ["dashboard", "numbers", "metrics", "pipeline", "value", "win", "rate", "new", "follow-ups"],
    answer: "Open pipeline value totals active deals, new leads counts records created during the demo week, win rate compares won deals with closed deals, and follow-ups due counts open tasks due by the end of this demo week.",
    action: { label: "Open Dashboard", target: "dashboard" },
  },
  {
    id: "reset-demo",
    question: "How do I reset the demo?",
    keywords: ["reset", "demo", "restore", "seeded", "sample", "clear", "start"],
    answer: "Choose Reset demo in the app bar and confirm. It restores the eight seeded leads and clears locally saved website-chat leads, timeline events, stage changes, and tasks.",
  },
  {
    id: "website-chat",
    question: "How does website chat create leads?",
    keywords: ["website", "chat", "create", "lead", "leads", "scripted", "name", "email", "qualified"],
    answer: "The chat is a scripted prototype: choose a prompt, enter a name, then a work email. Completing it creates a local lead in Qualified and adds a timeline event.",
    action: { label: "Try the chat", target: "chat" },
  },
  {
    id: "lead-timeline",
    question: "How do I open a lead's timeline?",
    keywords: ["open", "lead", "timeline", "history", "events", "activity"],
    answer: "Select a lead card on Pipeline or a row on Leads to open its drawer. Choose Timeline to see its events, newest first.",
    action: { label: "Open Kairo Analytics", target: "lead:Kairo Analytics" },
  },
  {
    id: "sources",
    question: "Which lead sources are included?",
    keywords: ["source", "sources", "website", "chat", "referral", "email", "linkedin"],
    answer: "The sample lead sources are Website chat, Referral, Email, and LinkedIn. You can narrow the Leads table to a single source with its source filter.",
    action: { label: "Filter Leads", target: "leads" },
  },
  {
    id: "copy-email",
    question: "Can I copy the suggested follow-up email?",
    keywords: ["copy", "suggested", "follow-up", "email", "clipboard", "message"],
    answer: "Yes. Open a lead drawer, select Summary, and use Copy on the suggested follow-up email. The text is assembled from that lead's sample details.",
  },
  {
    id: "mark-task",
    question: "How do I mark a follow-up done?",
    keywords: ["mark", "complete", "done", "task", "follow-up", "checkbox"],
    answer: "Use the checkbox beside a follow-up on Dashboard or in the lead drawer's Tasks tab. The task stays saved locally until you reset the demo.",
  },
  {
    id: "demo-date",
    question: "What date is the demo using?",
    keywords: ["date", "demo", "today", "reference", "december", "2026"],
    answer: "This is a fixed sample snapshot dated December 10, 2026. Seeded values and dates are examples; changes you make are saved in this browser until you reset the demo.",
  },
  {
    id: "data-storage",
    question: "Where is my demo data saved?",
    keywords: ["data", "saved", "storage", "local", "browser", "localstorage", "private"],
    answer: "The prototype runs with sample files and your browser's local storage. It has no login, database, or external AI service, and Reset demo clears its saved changes.",
  },
  {
    id: "deal-value",
    question: "How is pipeline value calculated?",
    keywords: ["pipeline", "value", "deal", "amount", "open", "closed", "sum"],
    answer: "Open pipeline value adds deals that are not in Closed Won or Closed Lost. Stage totals on Pipeline show the count and total value for each column.",
    action: { label: "Open Pipeline", target: "pipeline" },
  },
];

export const HELP_SUGGESTIONS = [
  "How do I add a lead?",
  "Where can I find follow-up tasks?",
  "What do the dashboard numbers mean?",
];