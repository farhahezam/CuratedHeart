# Aika’s guide to a round

1. On Home open Love Rounds to create an event or select an open round. Spring Bloom contains fictional examples.
2. Download Google Sheets responses as UTF-8 CSV or Excel (.xlsx). Convert older .xls files first. Use a values-only copy without formulas. Keep it private. Limits are 2 MB, 1,000 responses per file, 80 columns and 8,000 characters per cell.
3. Select **Import respondents**. Drop or browse for the file. The progress bar tracks reading on your device. Select a worksheet. The headings belong in the first row.
4. Check the summary. For the original **Malaysian Sapphic Matchmaking Form**, expect 40 automatic mappings. Select **Continue to preview**. Use **Review column mapping** only if needed. For ambiguous duplicates, choose Relationship goal for answers like “A serious relationship” and Partner role for “Switch”. Unknown questions require an explicit choice. Keep extra fields for review. To reuse changes, choose **Save a shared mapping preset**, enter a name and version and optionally make it the default. Presets store headings and choices, never response rows.
5. Confirm the mapping. Enter verified current ages in the preview or use **Age verification** after import. Both people need confirmed current ages. Check paired people together. Age checks can release a pairing if either age remains unconfirmed or the pairing violates an age restriction. Use **Import and Find Matches** for a single workflow. Only check group confirmations when every included person has separately confirmed. Otherwise use **Eligibility** for smaller groups. Complete answers pass validation automatically. Open rows to check issues and uncheck unwanted rows. Skip keeps existing profiles. Update replaces current answers on unpaired profiles and resets checks. Review manually stops the entire import if duplicates remain. Check the saved counts and import history.
6. In **Lovely Souls**, search by nickname or username or filter by location, age, eligibility, review or pairing status. Select a person to edit or compare with their original answers. Confirm current adulthood independently. Age in 2027 alone cannot establish adulthood. Never confirm a minor or an uncertain case. Confirm participation separately. Check current age preferences, units, role and type meanings and dealbreakers before marking review complete. Leave unclear cases pending. Editing clears the checkboxes. Unmatch before editing a paired person.
7. In **Settings**, choose required, preferred or ignored for each item. Required must pass both ways. Preferred affects the score when both answers are clear. Choose the minimum and whether to prioritise total alignment or number of pairs. Record confirmed exclusions in a named preset. Changing presets changes which exclusions apply. Preview before saving or matching.
8. **Find Matches Automatically ♡** replaces unlocked suggestions after confirmation. Approved and locked pairs stay. Check coverage, both directions, differences, values and red flags yourself. A high percentage with little evidence can be misleading.
9. Approve, lock, reject, unmatch or add a private note. Rejection excludes the pair from later suggestions. Unmatch releases both without a permanent rejection. Check alternatives for reasons. Both people must be free before manual pairing. Manual pairs start locked and must pass the same checks.
10. Approval creates two pending permissions. It never sends a message or grants permission to share a person’s identity. Keep answers and notes private.

Withdraw ends the active match. Archive removes someone from consideration. Restore requires another review. Deletion removes associated answers and pairs. Retention is a manual cleanup tool. Enter days since initial import and confirm cleanup only after reviewing the period. Original downloads and backups have separate retention needs.

## Meo’s implementation notes

Run the [studio migration](supabase/migrations/202612310001_studio.sql) once after the existing Phase 2 migration. It revokes direct round deletion by app roles, adds revision and retention fields, and creates the following relations. Composite foreign keys bind children to workspace and round.

| Tables | Purpose |
|---|---|
| import_batches, questionnaire_fields | Actor, counts, original header positions and confirmed keys |
| respondents, respondent_answers, matching_preferences | Searchable fields, eligibility flags, original and current values, parsed preferences |
| matching_criteria, matching_runs | Shared presets and versioned settings |
| matches, active_assignments, match_score_details | Review state, unique active participant reservation, explanations and notes |
| consent_records | Separate permissions and delivery states per approved participant |

RLS uses the Phase 2 membership helper. studio_read and studio_totals respect RLS. studio_write explicitly checks membership and locks the round before comparing revisions. Stale writes fail. Existing audit_logs record actor, action, time and opaque IDs. The database enforces core eligibility and occupancy. It trusts authorised reviewers for attestations and the server for scoring. PGlite simulates Auth. Competing requests were tested in one embedded database, not a hosted multi-connection load test.

Files are parsed locally. Only selected rows and mapping are sent to the server. No source file is stored. Expanded XLSX data is limited to 12 MB. CSV is plain text. Future CSV downloads must use exportCell and CSV quoting. Full round data is loaded for authorised reviewers. Pagination is local. Test deployment request limits and larger rounds separately.

## Matching decisions

Exclude people without a reviewed profile, confirmed adulthood, participation consent, usable contact or valid age. Exclude inactive records. Reserve locked and approved pairs and exclude rejected edges. Required comparisons must score 1 both ways. Ranges are inclusive. Use explicit height units such as 165 cm or 1.65 m. Age compares against 2027. Gender and age start required. Sexuality starts ignored. Review these choices before real use.

Default minimum 75. Weights are personality 18, love languages 2, goals 15, lifestyle and sexuality 15 (smoking 3, alcohol 3, sexuality 2, religion 4, openness 3), green flags 15, location 10, type 5, role 5, hobbies 4, ideal date 1, languages 5, music 1.5, fandoms 1.5 and height 2. Confirm type versus identity and desired role versus stated role before use. No role complement is inferred. Location uses general place equality or explicit distance acceptance. Yes to accepting a partner who smokes or drinks permits either yes or no. Ignore comparisons that do not match the actual categories.

Normalise case and whitespace. Split tags on commas, semicolons, pipes and newlines. Interests and languages use the fraction of each person’s tokens shared. Personality and green flags use exact short tags as tentative evidence only. Red flags are never scored. Unknown mandatory comparisons fail. If one direction lacks information or both sides explicitly have no preference, omit the weight. A single unrestricted preference satisfies its own direction.

For each direction round 100 × sum of weight times satisfaction divided by applicable weight. The lower directional result is the pair score. Coverage is applicable weight divided by all enabled weight. Zero evidence is excluded. Below 50% coverage triggers an additional warning. These are alignment measures, not probabilities.

Stable IDs order the graph vertices. Retain eligible edges meeting the minimum. The server uses maximum-weight general graph Blossom with integer optimum verification. The proposed default maximises acceptable pair count first. Failure stops saving. The pinned [solver](https://www.npmjs.com/package/maximum-weight-matching) is GPL-3.0, version 1.0.0, published March 2026 with limited maintenance history. Keep server-only and review licensing before distribution. [read-excel-file](https://security.snyk.io/package/npm/read-excel-file) is MIT.

## Questionnaire mapping

The exact headings supplied by Meo are in src/lib/imports/headers.ts. The table uses shorter display names. Recognition uses normalised headings, aliases and bounded spelling checks. It resolves repeated headings using known answer choices, confirmed layouts and neighbouring fields. A changed filename does not matter. Saved mappings are considered at 80% heading overlap or higher. Closest layouts take precedence, then matching order and the default. Unknown fields stay visible for explicit review. The real export was not used in tests.

Same age and symmetric year offsets use each respondent’s independently verified current age. They never confirm current adulthood. Use both bounds for height bands. Partial overlap needs review. Only designated list fields split at commas. Notes, location and narrative text stay intact.

| Position | Key | Question |
|---|---|---|
| 0 | timestamp | Timestamp |
| 1 | nickname | Name or nickname |
| 2 | handle | Twitter username |
| 3 | age2027 | Age in 2027 |
| 4 | height | Height |
| 5 | location | General location or state |
| 6 | ldr | Acceptance of long-distance relationships |
| 7 | relationship_goal | What are you looking for? (relationship goal) |
| 8 | languages | Languages spoken |
| 9 | sexuality | Sexuality |
| 10 | pronouns | Pronouns |
| 11 | identity | Identity |
| 12 | role | Role |
| 13 | affection | Love language given to others |
| 14 | alcohol | Alcohol consumption |
| 15 | smoking | Smoking |
| 16 | religion | Religious status |
| 17 | openness | Out or closeted status |
| 18 | green | Personal green flags |
| 19 | red | Personal red flags |
| 20 | personality | Personal personality traits |
| 21 | ageRange | Preferred partner age range |
| 22 | heightRange | Preferred partner height range |
| 23 | sexualityPref | Preferred partner sexuality |
| 24 | typePref | Preferred partner type |
| 25 | preferred_partner_role | What are you looking for? (partner role) |
| 26 | alcoholPref | Acceptance of a partner who drinks |
| 27 | smokingPref | Acceptance of a partner who smokes |
| 28 | religionPref | Preferred partner religious status |
| 29 | opennessPref | Preferred partner out or closeted status |
| 30 | greenPref | Preferred partner green flags |
| 31 | redPref | Preferred partner red flags |
| 32 | personalityPref | Preferred partner personality traits |
| 33 | hobbies | Hobbies |
| 34 | music | Music taste |
| 35 | fandoms | Fandoms |
| 36 | date | Ideal first date |
| 37 | message | Additional message to matchmaker |
| 38 | gender | Gender |
| 39 | genderPref | Preferred gender to date |

## Files changed in Phases 3 and 4

- Added STUDIO_GUIDE.md, supabase/migrations/202612310001_studio.sql, src/app/rounds/[id]/page.tsx and src/app/rounds/actions.ts.
- Added src/features/home/{desk,importer,matches,people}.tsx, src/lib/studio.ts and src/lib/supabase/studio.ts.
- Added src/lib/imports/{fields,normalize,parse}.ts and src/lib/matching/{eligibility,explain,optimize,rules,score}.ts.
- Added tests/{engine,import,normalize}.test.ts and tests/studio.test.mjs.
- Updated .gitignore, AGENTS.md, PROJECT_PLAN.md, README.md, package.json, package-lock.json, next.config.ts, src/app/globals.css, src/app/dashboard/page.tsx, src/features/home/{rounds,studio}.tsx and src/lib/supabase/database.ts.


## Choosing the shortlist

Every eligible pair passes mutual restrictions before scoring. The minimum defaults to 75%. Each person with up to five acceptable options keeps them all. Above five, keep up to five at 90% or higher. An optional second tier defaults to 95% above fifteen options. Scores rank first. Equal scores favour nearby positions in stable ID order, then the lower ID. Either person's shortlist keeps the edge. Turn off adaptive filtering to use every acceptable edge directly.

Blossom first optimises the shortlist. With fallback enabled it also solves the full acceptable graph when improvement is possible. It keeps the shortlist on ties. An edge outside both shortlists requires individual review. Fallback never changes the minimum or any mandatory condition.

- Most pairs maximises acceptable pair count, then total score.
- Best total alignment maximises summed scores, allowing fewer pairs.
- Most excellent matches maximises pairs reaching the preferred score, then total score. Each excellent edge earns a solver bonus larger than the largest possible total score. Displayed scores are unchanged.

Excellent starts at 90%, strong at 80% and acceptable at 75%. These configurable labels describe preference alignment. They cannot predict relationship success. Bulk approval excludes fallback, low coverage, unresolved concerns and current conflicts. In Love Letters, prepare both invitations together and copy each separately. Never share a partner's details before permission.
