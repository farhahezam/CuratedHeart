# curatedheart development plan

**Phase 0 complete · Phase 1 awaits approval**

One matchmaker manages private rounds from a Google Sheets CSV through reviewed introductions on X. Respondents never sign in. The matchmaker decides which suggestions to approve and sends every message manually.

## Starting point

The repository already has Next.js 16.5.3 App Router under `src/app`, React 19, strict TypeScript, Tailwind 4, ESLint and npm. The home page is starter content. Supabase SSR and JS, Zod, Papa Parse and Lucide are listed. The wordmark is in `src/app/assets/logo.svg`. No feature routes, migrations, shadcn configuration or automated test suite were found. No setup reset is needed.

## Roadmap and completion checks

Only planning is complete. Each row requires review before the next begins.

| Phase | Deliverable | Evidence for review |
| --- | --- | --- |
| 0 Planning | Architecture, design, risk and decision records | Review these documents against the brief |
| 1 Design | Tokens, fonts, customised shadcn primitives, shell, navigation, login design and Home | Label fictional data, show populated and empty states, check all widths in DESIGN_SYSTEM.md |
| 2 Access | Migrations, RLS, provisioned admin, login, recovery, logout and round creation | Anonymous and unrelated accounts cannot read or mutate private records |
| 3 Lovely Souls | CSV preview, mapping, validation, duplicate review, confirmed import, search, edit and withdrawal | Reimport a synthetic file with malformed and duplicate rows without silent overwrites |
| 4 Match Studio | Versioned rules, deterministic solver and explanations | Compare small pools with exhaustive solutions and test edge cases below |
| 5 Review | Compare, approve, reject, reassign, lock and regenerate | Concurrent edits cannot double-book anyone or bypass eligibility |
| 6 Love Letters | Templates, consent queue, introductions, copy, open X and manual delivery log | Revocation blocks stale drafts. Copying never marks a message sent |
| 7 Memory Lane and Settings | Round history, export, matching and appearance settings, retention and deletion | Verify round isolation, safe CSV export and deletion across related records |
| 8 Refinement | Integration, accessibility, privacy, performance and end-to-end tests | Run login through recorded introductions on desktop and mobile |
| 9 Release | Private repository, production Supabase and Vercel configuration, account and operator guide | Review access, secrets, recovery and rollback before explicit deployment approval |

## Application boundaries

- `src/app/(auth)/login` hosts email sign-in and recovery. Disable public registration. Route signed-in users to Home after verifying the approved account.
- `src/app/(studio)` shares a responsive layout. Home uses `/dashboard`. Love Rounds uses `/rounds` and `/rounds/[id]`. Lovely Souls uses `/respondents`, `/respondents/import` and `/respondents/[id]`. Match Studio uses `/matches`, `/matches/generate` and `/matches/[id]`. Love Letters uses `/messages` and `/templates`. Memory Lane and Settings use `/history` and `/settings`.
- Keep shared controls, layout and decorations in `src/components`. Group feature-specific views in `src/features`. Use client state for previews, filters and dialogs. Fetch scoped summaries on the server and avoid shared caches for personal data.
- Isolate Supabase clients and authorised queries in `src/lib/supabase` and server-only modules. Use Server Actions for mutations and Route Handlers for file transfers. Recheck access and inputs on every request. Store reviewed SQL in `supabase/migrations`.
- Separate `src/lib/imports`, `src/lib/matching` and `src/lib/messages`. Parse CSV with Papa Parse, preview mappings and row errors before any write, then revalidate and commit accepted rows transactionally. Avoid retaining uploaded files. Keep Google Sheets as a future adapter to the same validation pipeline.

## Proposed PostgreSQL model

These are relationships for review. Actual form fields and scoring rules remain open.

| Records | Relationships and safeguards |
| --- | --- |
| profiles, matchmaking_rounds | Profile keyed to Auth user. Provision admin access separately from editable settings. Each round has an owner, dates and lifecycle status |
| questionnaire_fields, import_batches | Version field definitions per round. Each batch references a version and records mapping, counts and import identity |
| respondents, respondent_answers | Round-scoped records link to a batch. One answer per respondent and field with version-aware validation. Resolve duplicate identity rules after form review |
| matching_preferences, matching_criteria | Separate respondent preferences from versioned round rules, weights, thresholds and missing-data policy |
| matching_runs, matches, match_score_details | Each run records input revision, configuration and solver version. Store canonical distinct pairs, review state, lock and criterion contributions |
| active_assignments | One row per occupied participant with unique round and respondent key. Write both sides atomically to prevent conflicts across pair positions |
| consent_records, message_templates, message_logs | Separate participation from pair-specific permission. Record actor, scope, outcome and time. Track template version, recipient, stage and manual delivery status with minimal content |
| audit_logs | Record actor, operation, opaque record reference and time. Exclude answers, handles and message bodies |

Use foreign keys that prevent cross-round links. Apply owner-based RLS through the round to child rows for reads and writes. Restrict global templates to their owner. Derive Home counts from current records. Archive completed rounds separately from deletion. Define expiry and erasure for source answers, derived scores, drafts, exports and backups before collecting live data.

## Matching and consent

1. Validate and normalise a revision of the round. Quarantine conflicts and missing required answers. Exclude withdrawals and missing participation consent. Reserve valid locked pairs and flag invalid locks for review.
2. Consider each remaining unordered pair once. Both directions must pass every mandatory rule. Apply configured rejection exclusions. Scores cannot override a failed requirement.
3. For each direction compute the weighted mean of applicable normalised preferences. Show missing inputs and denominator. Flag zero usable weight for review. A proposed combined score averages both directions on a 0–100 scale, subject to questionnaire review. Apply the agreed threshold before optimisation.
4. Use maximum-weight matching on a general graph. Each person can appear once or remain unmatched. Prefer maximum total alignment, pending a decision on coverage. Use stable IDs, integer weights and a documented deterministic tie order. Verify solver behaviour before selecting a library.
5. Show both perspectives, contributions, differences and missing information. Explain unmatched outcomes separately for missing data, failed rules, low scores and competing assignments. Scores describe stated preferences only.
6. Recheck the revision before saving. Revalidate manual edits. Approval enables consent requests. Check both current grants for this pair before generating or copying an introduction. Withdrawing permission invalidates pending introductions. Never auto-send.

Test empty and odd pools, self-pairs, one-sided failures, absent answers, threshold equality, ties under shuffled input, exclusions, locked pairs, withdrawal and stale writes. Include a case where choosing the best single edge loses to two compatible disjoint edges.

## Decisions still needed

- **Before import** — real questions, choices, branching, required fields, consent text and a redacted sample CSV. Confirm repeat submissions, identity rules, file sizes and expected round size.
- **Before matching** — confirm adult eligibility checks, mutual exclusions, optional weights, directional aggregation, threshold, missing answers, repeat pairs across rounds and coverage versus total score.
- **Before messaging** — confirm approved languages, templates, disclosure fields, refusal handling and consent expiry.
- **Before live use** — confirm authorised account, recovery process, retention period, export access and deletion policy.

## Phase 0 verification

ESLint and TypeScript passed on the starter. No runtime code changed. No build or feature tests were run. Review DESIGN_SYSTEM.md alongside the SVG, then approve Phase 1 to begin the fictional dashboard.
