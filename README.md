# LeadPulse — Next Best Prospect

**A portfolio MVP prototype for helping small B2B teams decide which prospect to follow up with next.**

LeadPulse is an interactive CRM demo built to support client conversations and Loom walkthroughs. It brings a sample sales pipeline, follow-up workflows, prospect prioritization, a scripted website chat, and an in-app CRM assistant into one small product experience.

> **Prototype scope:** This repository demonstrates product and engineering work relevant to CRM, ERP, AI automation, and website projects. It is a scripted, client-side MVP—not a production CRM, ERP, or live AI product. All records and calendar entries are fictional sample data.

## Product screenshots

### Landing page

The public-facing product introduction and CRM preview.

![LeadPulse landing page with the product preview and demo entry points](./public/screenshots/leadpulse-landing.png)

### Sales dashboard

The dashboard highlights a sample next-best-prospect recommendation, its reasons, pipeline metrics, activity, and due follow-ups.

![LeadPulse dashboard showing the sample prospect recommendation and pipeline metrics](./public/screenshots/leadpulse-dashboard.png)

### Pipeline

A stage-based board for reviewing sample opportunities and moving them through the sales process.

![LeadPulse pipeline board with sample opportunities grouped by sales stage](./public/screenshots/leadpulse-pipeline.png)

### Leads table

Search, filter, and sort sample leads by stage, source, fit score, and recent activity.

![LeadPulse leads table with search, filters, sample fit scores, and activity dates](./public/screenshots/leadpulse-leads.png)

### In-app CRM assistant

Ask about the sample CRM. This example shows the assistant listing the three meetings scheduled for the demo day.

![LeadPulse CRM assistant answering how many sample meetings are scheduled today](./public/screenshots/leadpulse-crm-assistant.png)

## What the MVP demonstrates

- **Prospect prioritization:** The dashboard recommends an active lead and explains the sample signals behind the recommendation: fit score, follow-up timing, sales stage, and recent activity.
- **Pipeline management:** Review opportunities across New Inquiry, Qualified, Demo Booked, Proposal Sent, Closed Won, and Closed Lost. Drag cards between stages or change the stage from a lead’s detail panel.
- **Dashboard and follow-ups:** Review pipeline value, new leads, win rate, recent activity, and tasks due during the demo week.
- **Lead workspace:** Open a lead to review its summary, activity timeline, next step, and follow-up tasks. Copy a suggested follow-up email or add a task.
- **Searchable lead list:** Search and filter records, adjust the sample-fit range, and sort table columns.
- **Scripted website chat:** Walk through a sample visitor conversation, collect a name and work email, and add a lead to the local pipeline.
- **In-app CRM assistant:** Ask workflow questions, look up sample lead details, or ask how many meetings are scheduled today, tomorrow, or this week.
- **Replayable demo:** Changes are saved in the browser with local storage. Use **Reset demo** to restore the original sample workspace.

## Suggested demo walkthrough

1. Open the landing page and select **See the live demo**.
2. On the Dashboard, review the highlighted prospect and the “Why now” explanation.
3. Select **Ask LeadPulse** and ask, “How many meetings are scheduled today?” The fixed December 10, 2026 sample calendar returns three meetings with times and lead names.
4. Select **Simulate website chat**, complete the scripted name-and-email flow, and find the new sample lead in the pipeline.
5. Open the lead to review its summary and tasks, then move it to another stage if you want to show the timeline update.
6. Select **Reset demo** to return to the original state before another walkthrough.

## How the demo logic works

The prototype is intentionally self-contained so the walkthrough is predictable:

- **No external AI calls:** The “next best prospect” is selected by deterministic rules over seeded fit, follow-up dates, stage, and activity. Its explanation is generated from those same sample signals.
- **Scripted assistant:** The CRM assistant uses a small help guide and rule-based lookups against the sample leads, tasks, and meeting list. It does not use a language model.
- **Sample calendar:** Meeting records are stored separately from lead activity history. For the December 10, 2026 demo snapshot, three sample meetings are scheduled for today and one for the following day.
- **Scripted website chat:** The visitor chat follows preset prompts and creates a local sample lead. It is separate from the in-app CRM assistant.
- **Local-only data:** There is no backend, database, authentication, live calendar, email sending, CRM integration, or external lead source. Browser changes remain in local storage until reset.

These boundaries are part of the demo design: the product flow can be shown without implying that sample scores, meeting details, or assistant answers come from live services.

## Run locally

### Requirements

- [Bun](https://bun.sh/) — the repository includes a `bun.lock` lockfile.

### Start the development server

```sh
bun install
bun run dev
```

Open the local URL printed by Vite (normally `http://localhost:8080`).

### Useful commands

```sh
bun run lint
bun run test
bun run build
```

## Routes

| Route | Experience |
| --- | --- |
| `/` | Public landing page and product overview |
| `/app?view=dashboard` | CRM dashboard and prospect recommendation |
| `/app?view=pipeline` | Sales pipeline board |
| `/app?view=leads` | Searchable leads table |
| `/app?view=pipeline&help=true` | Pipeline with the CRM assistant open |

## Built with

- [TanStack Start](https://tanstack.com/start) and [TanStack Router](https://tanstack.com/router)
- React and TypeScript
- Vite
- Tailwind CSS 4
- Radix UI primitives and Lucide icons
- Vitest and Testing Library

## Project structure

```text
src/
├── components/leadpulse/   Landing page and CRM application
├── components/ui/          Reusable interface components
├── data/                   Seed leads, meetings, help guide, and chat script
├── lib/                    CRM calculations and scripted assistant logic
├── routes/                 Landing and CRM routes
└── test/                   Logic and route tests
public/
└── screenshots/            README product screenshots
```

## Portfolio use

LeadPulse is intended as a concrete demo artifact for client discovery: it gives a prospect something interactive to review while you explain how you approach workflows, CRM product design, prioritization, and automation. It is a prototype foundation that can be adapted to a client’s real requirements; the current sample workflows should not be mistaken for a deployed client system.
