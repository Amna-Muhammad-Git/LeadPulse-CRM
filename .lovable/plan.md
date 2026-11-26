# LeadPulse implementation plan

## Product experience
- Replace `/` with the requested light-themed LeadPulse marketing page and create `/app`, opening directly to the Pipeline.
- Build the CRM views: Dashboard, draggable Pipeline, searchable/filterable/sortable Leads table, and a three-tab Lead drawer.
- Add the scripted website chat, keyword-based built-in help guide, task completion, reset confirmation, and responsive interactions; UI copy will not call either feature AI.
- Use the plain-text LeadPulse wordmark consistently and collapse the landing navigation below 768px.
- Add a hover/click mega-menu for Pipeline, Leads, Dashboard, and Assistant with icons and one-line descriptions, plus a short Pricing section linked from navigation.

## Data and behavior
- Keep the demo entirely client-side with seeded data modules and browser-local state; do not add authentication, backend services, or external AI.
- Derive dashboard metrics and lead summaries from the seeded lead data, using November 26, 2026 as the demo's fixed reference date.
- Reset must restore seeds and clear the localStorage keys for added leads, timeline events, and tasks.
- Add focused tests for computed business rules, matched help questions, and the unknown-question fallback.

## Design and validation
- Define the requested typography, color palette, and motion preferences in the global design system; use supplied images only as layout references.
- Keep motion limited to user actions or one-time reveals; reduced-motion mode disables word reveal, phrase rotation, tilt, count-up, and slides while retaining fades.
- Verify central CRM workflows and the full landing page at desktop and 375px widths, run relevant tests, and check preview logs.
- Add route-specific metadata and keep the project roadmap current through completion.

## Technical details
- Use TanStack file routes, React state, local data modules, and localStorage persistence; avoid server functions and external integrations.
- Use existing UI primitives and Lucide icons, with reduced-motion behavior and semantic design tokens.