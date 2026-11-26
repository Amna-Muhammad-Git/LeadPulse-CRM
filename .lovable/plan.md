# LeadPulse implementation plan

## Product experience
- Replace `/` with the requested light-themed LeadPulse marketing page and create `/app`, opening directly to the Pipeline.
- Build the CRM views: Dashboard, draggable Pipeline, searchable/filterable/sortable Leads table, and a three-tab Lead drawer.
- Add the scripted website chat, keyword-based help guide, task completion, reset confirmation, and responsive interactions.

## Data and behavior
- Keep the demo entirely client-side with seeded data modules and browser-local state; do not add authentication, backend services, or external AI.
- Derive dashboard metrics and lead summaries from the seeded lead data, using November 26, 2026 as the demo's fixed reference date.
- Add focused tests for computed business rules and assistant matching.

## Design and validation
- Define the requested typography, color palette, and motion preferences in the global design system; use supplied images only as layout references.
- Verify the central CRM workflows at desktop and 375px widths, run the relevant tests, and check the preview logs.
- Add route-specific metadata and keep the project roadmap current through completion.

## Technical details
- Use TanStack file routes, React state, local data modules, and localStorage persistence; avoid server functions and external integrations.
- Use existing UI primitives and Lucide icons, with reduced-motion behavior and semantic design tokens.