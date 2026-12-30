<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## curatedheart

Read PROJECT_PLAN.md and DESIGN_SYSTEM.md before editing. Inspect the working tree and preserve existing changes. Work within the approved phase. Ask before moving to the next major phase, committing, pushing, deploying or deleting important files.

- Build a private workspace for one authorised matchmaker. Respondents have no accounts. Use fictional, visibly labelled fixtures for previews and tests. Never commit real responses, credentials or message contents.
- Keep strict TypeScript. Use App Router server components for reads, client components for interaction and server-side Zod validation for writes. Keep matching logic pure and independent of React and Supabase.
- Verify identity and ownership at every private server entry point. Enforce Supabase RLS on every exposed table. Keep privileged credentials server-only. Keep personal data out of URLs, telemetry and errors.
- Wait for the real form before defining answer fields, eligibility rules or scoring criteria. Enforce mutual requirements and withdrawals even on manual edits. Require both parties’ current consent before exposing contact details in introductions. Delivery stays manual.
- Follow the supplied wordmark and design tokens. Check keyboard access, reduced motion, small screens and desktop layouts. Pair status colours with text.
- At each phase boundary update the plan and relevant docs. Report files, decisions, actual tests, lint, type checks, build when applicable, outstanding issues and local verification steps. Clearly label unfinished features.
