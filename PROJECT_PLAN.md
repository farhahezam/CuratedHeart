# curatedheart development plan

## Current age protection

Added separate current age verification, symmetric ceilings of 20, 22 and 24 for ages 18, 19 and 20, and mandatory mutual current-age preferences. Automation, alternatives, manual pairing, fallback, approval and database writes use the protections. Administrators may tighten the limits. Recheck existing pairs and newly imported profiles after applying migration 202612310004 in staging. Hosted verification remains pending.

## Automatic matching and adaptive filtering

Implemented locally for shared rounds. CSV and XLSX preview feeds automatic answer validation, a separate confirmation queue, staged matching, global shortlist and fallback optimisation, saved summaries, history, selective regeneration, bulk review and invitation drafts. Manual pairing remains optional.

Before live use, apply the automation migration in staging, verify both roles against a synthetic round, close the browser during a run, check hosting duration and memory, and confirm thresholds and the objective with Aika. Pending items include live infrastructure verification, delivery workflows and consented disclosure templates.

**Phases 3 and 4 implemented locally · Hosted studio migration and acceptance tests pending**

Meo confirmed both Phase 2 accounts. The new [studio guide](STUDIO_GUIDE.md) covers the wizard, data model, 40-field mapping, scoring, solver, file list and limits. The actual export remains unverified.

- Phase 3A–D delivered CSV and XLSX import, transactional persistence, deterministic validation, review, filters, lifecycle and retention controls.
- Phase 4A–F delivered eligibility, mutual constraints, scoring, global matching, presets, match review, alternatives and pending consent records. The review controls originally planned for Phase 5 are included.
- Local verification passed for lint, TypeScript, production build, isolated SQL and synthetic TypeScript tests. Headless Chrome used simulated authentication and isolated PostgreSQL for import, review, generation and approval. Layout checks covered 360, 390, 768 and 1440 px.
- Next verify the studio migration with both hosted accounts and a synthetic round. Confirm any export variations, category meanings, reference year, scoring choices and retention before using personal data. Love Letters delivery remains out of scope.

Aika (admin) and Meo (owner) share private rounds from a Google Sheets CSV through reviewed introductions on X. Respondents never sign in. The matchmaker decides which suggestions to approve and sends every message manually.

## Import correction · Malaysian Sapphic Matchmaking Form

The original detector compared headings to abbreviated profile labels. The dedicated recogniser now uses the 40 supplied headings and shared versioned layouts. All 30 local tests passed with synthetic data. Production Chrome checks used simulated Auth and isolated PostgreSQL to import, save, reload, remap a renamed file and generate and approve a pair. Apply 202612310002_import_layouts.sql after the studio migration to enable shared presets. Verify hosted access before storing real responses. No new phase was started.

## Phase 2 delivery

Meo maintains the code, repository, database, access, security, releases and support. Only Meo manages administrators. Aika is the primary user. Both roles have equal matchmaking permissions. Infrastructure access is separate from application roles.

The migration defines profiles, workspaces, workspace_members, matchmaking_rounds and audit_logs. Server checks and RLS enforce session validity, membership and password rotation. The owner terminal handles provisioning and recovery. Home loads shared rounds and offers a separate fictional preview. The first-login screen and Studio help guide Aika. Round creation, renaming, archiving and restoration are connected. Authentication and shared data require the hosted setup in README.md.

Local checks passed for lint, types, production build and eight PostgreSQL policy scenarios using simulated Auth tables. A temporary Chrome harness tested production routes with simulated Auth and REST responses for invalid credentials, nonmember rejection, first password change, sign-in, reload, logout and private redirects. Login widths passed at 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px. No hosted accounts or migrations were created. Public signup was enabled at inspection. Complete the owner checklist before use.

**31 December 2026 prerequisite check** — The hosted Auth endpoint now reports public signup disabled. Anonymous zero-row requests to all five Phase 2 tables returned HTTP 401 with PostgreSQL permission denial 42501. The eight isolated policy scenarios, lint, TypeScript and production build passed again. These checks do not verify actual signed-in sessions. Meo subsequently confirmed the account checks.

Meo requested Phases 3 and 4 and supplied an ordered list of 40 fields. Meo confirmed both accounts before studio development.

### Confirmed duplicate questionnaire headings

Both required questions are labelled “What are you looking for?”. Timestamp is column 0. Preserve the original values separately. If reordered columns are ambiguous, ask Aika to confirm the mapping before matching.

| Original position | Stable field ID | Options supplied by Meo |
| --- | --- | --- |
| 7 | `relationship_goal` | A serious relationship · Casual/fling · I'm open to anything |
| 25 | `preferred_partner_role` | Stone top · Top · Switch · Bottom · Pillow princess · An asexual · Prefer not to say |

Keep column 25 distinct from the respondent’s own role (12) and preferred partner sexuality (23). Do not infer identity, automatic role pairings or dealbreakers from these choices. “Prefer not to say” leaves the preference undisclosed. Age in 2027 does not establish present adult eligibility. No spreadsheet was attached. Use synthetic fixtures for development.

### Operational UX and proposed storage

Every future round record carries workspace_id and round_id with a composite foreign key to matchmaking_rounds(workspace_id,id). Include both in references between children. Apply the same membership policy to reads and writes. Workspace-wide template versions are scoped by workspace and linked to a round before use.

- Phase 3 — Guide Aika through CSV selection, reliable header suggestions, mapping confirmation, validation with row-level fixes, duplicate review and a final count. Store versioned questionnaire_fields and import_batches before respondents and respondent_answers. Use the confirmed positional mapping in STUDIO_GUIDE.md.
- Phases 4–5 — One action starts matching. Explain each result in everyday language. Support approval, rejection and manual pairing. Store matching_preferences, matching_criteria, matching_runs, matches and match_score_details scoped to a round.
- Phases 6–7 — Use message_templates, message_logs and consent_records for personalised drafts, copy, direct X links and progress. Confirm consent before disclosure. Keep delivery manual. Provide both roles with history, exports and confirmed deletion.

## Phase 1 delivery (historical)

Home at `/` and `/dashboard` uses a shared fictional preview with an active round and an empty draft. The studio has locally served fonts, pastel tokens, original SVG stationery and animal portraits, statistic cards, a loading skeleton, responsive navigation and a login design at `/login`. Custom Radix dialogs hold profile cards, pair comparisons and consent letter drafts. No shadcn generator was needed.

The existing logo and written visual direction were available. No separate reference images were supplied. The compact summary grid stays two across on phones while content panels and comparison cards stack.

**Preview boundaries** — The counts illustrate a larger round than the sample cards. Scores are fixtures. Import, generation, settings and history show explanatory previews. Login, recovery, storage and message delivery are disconnected. No Supabase calls or matching engine are included.

**Verification** — ESLint, TypeScript and production compilation passed. Chrome checked dashboard and login overflow at 1920, 1440, 1280, 1024, 768, 430, 390 and 360 px with reduced motion enabled. Card dialogs, drawer navigation, Escape, round changes and password visibility were exercised. The browser check used a temporary script. No permanent test suite is included. Turbopack uses experimental worker threads because local TCP connections between CSS workers were blocked.

The standalone preview has since moved behind sign-in.

## Starting point before Phase 1

The repository already has Next.js 16.5.3 App Router under `src/app`, React 19, strict TypeScript, Tailwind 4, ESLint and npm. The home page is starter content. Supabase SSR and JS, Zod, Papa Parse and Lucide are listed. The wordmark is in `src/app/assets/logo.svg`. No feature routes, migrations, shadcn configuration or automated test suite were found. No setup reset is needed.

## Roadmap and completion checks

Each row requires review before the next begins.

| Phase | Deliverable | Evidence for review |
| --- | --- | --- |
| 0 Planning | Architecture, design, risk and decision records | Review these documents against the brief |
| 1 Design (complete) | Tokens, fonts, custom Radix UI, shell, navigation, login design and Home | Fictional cards, populated and empty states and responsive checks |
| 2 Access | Migrations, RLS, owner and admin provisioning, login, recovery, logout and round creation | Anonymous and unrelated accounts cannot read or mutate private records |
| 3 Lovely Souls | CSV preview, mapping, validation, duplicate review, confirmed import, search, edit and withdrawal | Reimport a synthetic file with malformed and duplicate rows without silent overwrites |
| 4 Match Studio | Versioned rules, deterministic solver and explanations | Compare small pools with exhaustive solutions and test edge cases below |
| 5 Review | Compare, approve, reject, reassign, lock and regenerate | Concurrent edits cannot double-book anyone or bypass eligibility |
| 6 Love Letters | Templates, consent queue, introductions, copy, open X and manual delivery log | Revocation blocks stale drafts. Copying never marks a message sent |
| 7 Memory Lane and Settings | Round history, export, matching and appearance settings, retention and deletion | Verify round isolation, safe CSV export and deletion across related records |
| 8 Refinement | Integration, accessibility, privacy, performance and end-to-end tests | Run login through recorded introductions on desktop and mobile |
| 9 Release | Private repository, production Supabase and Vercel configuration, account and operator guide | Review access, secrets, recovery and rollback before explicit deployment approval |

## Application boundaries

- `src/app/login` hosts username sign-in and recovery help. Disable public registration. Route signed-in users to Home after verifying the approved account.
- The shared studio component lives in `src/features/home`. Home uses `/dashboard`. Love Rounds uses `/rounds` and `/rounds/[id]`. Lovely Souls uses `/respondents`, `/respondents/import` and `/respondents/[id]`. Match Studio uses `/matches`, `/matches/generate` and `/matches/[id]`. Love Letters uses `/messages` and `/templates`. Memory Lane and Settings use `/history` and `/settings`.
- Keep shared controls, layout and decorations in `src/components`. Group feature-specific views in `src/features`. Use client state for previews, filters and dialogs. Fetch scoped summaries on the server and avoid shared caches for personal data.
- Isolate Supabase clients and authorised queries in `src/lib/supabase` and server-only modules. Use Server Actions for mutations and Route Handlers for file transfers. Recheck access and inputs on every request. Store reviewed SQL in `supabase/migrations`.
- Separate `src/lib/imports`, `src/lib/matching` and `src/lib/messages`. Parse CSV with Papa Parse, preview mappings and row errors before any write, then revalidate and commit accepted rows transactionally. Avoid retaining uploaded files. Keep Google Sheets as a future adapter to the same validation pipeline.

## Proposed PostgreSQL model

These are relationships for review. Actual form fields and scoring rules remain open.

| Records | Relationships and safeguards |
| --- | --- |
| profiles, matchmaking_rounds | Profile keyed to Auth user. Provision admin access separately from editable settings. Each round belongs to a workspace and records its creator and status |
| questionnaire_fields, import_batches | Version field definitions per round. Each batch references a version and records mapping, counts and import identity |
| respondents, respondent_answers | Round-scoped records link to a batch. One answer per respondent and field with version-aware validation. Resolve duplicate identity rules after form review |
| matching_preferences, matching_criteria | Separate respondent preferences from versioned round rules, weights, thresholds and missing-data policy |
| matching_runs, matches, match_score_details | Each run records input revision, configuration and solver version. Store canonical distinct pairs, review state, lock and criterion contributions |
| active_assignments | One row per occupied participant with unique round and respondent key. Write both sides atomically to prevent conflicts across pair positions |
| consent_records, message_templates, message_logs | Separate participation from pair-specific permission. Record actor, scope, outcome and time. Track template version, recipient, stage and manual delivery status with minimal content |
| audit_logs | Record actor, operation, opaque record reference and time. Exclude answers, handles and message bodies |

Use foreign keys that prevent cross-round links. Apply workspace membership RLS through the round to child rows for reads and writes. Restrict global templates to their workspace. Derive Home counts from current records. Archive completed rounds separately from deletion. Define expiry and erasure for source answers, derived scores, drafts, exports and backups before collecting live data.

## Matching and consent

1. Validate and normalise a revision of the round. Quarantine conflicts and missing required answers. Exclude withdrawals and missing participation consent. Reserve valid locked pairs and flag invalid locks for review.
2. Consider each remaining unordered pair once. Both directions must pass every mandatory rule. Apply configured rejection exclusions. Scores cannot override a failed requirement.
3. For each direction compute the weighted mean of applicable normalised preferences. Show missing inputs and denominator. Flag zero usable weight for review. Use the lower directional score on a 0–100 scale. Apply the agreed threshold before optimisation.
4. Use maximum-weight matching on a general graph. Each person can appear once or remain unmatched. Propose most acceptable pairs first and confirm the objective with Aika. Use stable IDs, integer weights and a documented deterministic tie order. Verify solver behaviour against exhaustive small examples.
5. Show both perspectives, contributions, differences and missing information. Explain unmatched outcomes separately for missing data, failed rules, low scores and competing assignments. Scores describe stated preferences only.
6. Recheck the revision before saving. Revalidate manual edits. Approval enables consent requests. Check both current grants for this pair before generating or copying an introduction. Withdrawing permission invalidates pending introductions. Never auto-send.

Test empty and odd pools, self-pairs, one-sided failures, absent answers, threshold equality, ties under shuffled input, exclusions, locked pairs, withdrawal and stale writes. Include a case where choosing the best single edge loses to two compatible disjoint edges.

## Decisions still needed

- **Before import** — real questions, choices, branching, required fields, consent text and a redacted sample CSV. Confirm repeat submissions, identity rules, file sizes and expected round size.
- **Before matching** — confirm adult eligibility checks, mutual exclusions, optional weights, directional aggregation, threshold, missing answers, repeat pairs across rounds and coverage versus total score.
- **Before messaging** — confirm approved languages, templates, disclosure fields, refusal handling and consent expiry.
- **Before live use** — verify both accounts, recovery process, retention period, export access and deletion policy.

## Phase 0 verification

ESLint and TypeScript passed on the starter. No runtime code changed during planning.
