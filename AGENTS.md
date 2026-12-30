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

- Build one shared studio for Aika (admin and primary matchmaker) and Meo (owner, developer and maintainer). Both have equal operational permissions. Only Meo manages administrator accounts, infrastructure, repository, secrets, security and deployment. Respondents have no accounts. Use fictional, visibly labelled fixtures for previews and tests. Never commit real responses, credentials or message contents.
- Keep strict TypeScript. Use App Router server components for reads, client components for interaction and server-side Zod validation for writes. Keep matching logic pure and independent of React and Supabase.
- Verify identity, active workspace membership and password rotation at every private server entry point. Enforce Supabase RLS on every exposed table. Keep privileged credentials server-only. Keep personal data out of URLs, telemetry and errors.
- Design for a nontechnical matchmaker. Offer onboarding, built-in help, clear progress, actionable validation and confirmations for destructive changes. Never show raw backend errors. Keep diagnostics redacted. Preserve username sign-in, assisted recovery and disabled public registration.
- Phase 2 account checks were confirmed by Meo. For imports, preserve positional headers, the original answers, all extra fields and separate keys for goals (7) and partner role (25). Never commit private files. Check STUDIO_GUIDE.md before changing mappings.
- Keep sensitive matching server-side. Current adulthood must be independently confirmed. Require participation consent, review, valid contact and bidirectional constraints. No greedy fallback. Preserve approved and locked pairs. Route writes through the scoped transaction with a round revision. Require both independent permissions for any future disclosure. Never auto-send.
- Use synthetic fixtures only. Run the two test commands in README.md plus lint, type checking and production build. Verify new migrations in isolation before hosted changes.
- Follow the supplied wordmark and design tokens. Check keyboard access, reduced motion, small screens and desktop layouts. Pair status colours with text.
- At each phase boundary update the plan and relevant docs. Report files, decisions, actual tests, lint, type checks, build when applicable, outstanding issues and local verification steps. Clearly label unfinished features.


## Automatic matching safeguards

Keep the default workflow automatic. Aika can record independently checked current ages and participation in batches. Leave both unchecked by default. Age in 2027 never establishes either. Run mutual checks before scoring. Count only acceptable edges for each person. Compare the whole graph when fallback can improve the objective. Never bulk approve a fallback or warning. Preserve approvals, locks, history, workspace membership checks and revision guards. Test with fictional responses only.

Use the adaptive settings and verification commands in README.md. Keep run snapshots compatible with prior settings. Never send DMs or disclose someone else's details in an invitation.


## Mandatory age protection

Never copy an age from age_2027 into current_age. Require an independently confirmed current age of at least 18. Apply both personal age ranges against current ages, including relative expressions. Maximum partner ages for 18, 19 and 20 are 20, 22 and 24 respectively. Enforce in both directions before scoring and in database writes. Never permit an ignored criterion, manual action, fallback or approval to bypass these rules. Keep the TypeScript and PostgreSQL checks aligned. Retain no birth dates or identity documents. Run age and automation regression tests with synthetic people.
