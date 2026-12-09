import { createFileRoute } from "@tanstack/react-router";

import { LandingPage } from "@/components/leadpulse/landing-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LeadPulse — Lightweight CRM Demo" },
      { name: "description", content: "See which leads need attention with a lightweight CRM, built-in help guide, and scripted website chat." },
      { property: "og:title", content: "LeadPulse — Lightweight CRM Demo" },
      { property: "og:description", content: "See which leads need attention with a lightweight CRM, built-in help guide, and scripted website chat." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});