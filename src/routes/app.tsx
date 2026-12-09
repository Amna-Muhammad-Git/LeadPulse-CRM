import { createFileRoute } from "@tanstack/react-router";

import { LeadPulseApp } from "@/components/leadpulse/crm-app";

const CRM_VIEWS = ["dashboard", "pipeline", "leads"] as const;
type CrmView = (typeof CRM_VIEWS)[number];

function isCrmView(value: unknown): value is CrmView {
  return typeof value === "string" && CRM_VIEWS.some((view) => view === value);
}

export const Route = createFileRoute("/app")({
  validateSearch: (search: Record<string, unknown>) => ({
    view: isCrmView(search["view"]) ? search["view"] : "pipeline",
    help: search["help"] === true || search["help"] === "true",
  }),
  head: () => ({
    meta: [
      { title: "LeadPulse CRM — Interactive Demo" },
      { name: "description", content: "Explore the LeadPulse sample dashboard, lead pipeline, searchable leads, tasks, website chat, and built-in help guide." },
      { property: "og:title", content: "LeadPulse CRM — Interactive Demo" },
      { property: "og:description", content: "Explore the LeadPulse sample dashboard, lead pipeline, searchable leads, tasks, website chat, and built-in help guide." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AppRoute,
});

function AppRoute() {
  const search = Route.useSearch();
  return <LeadPulseApp initialView={search.view} initialHelp={search.help} />;
}