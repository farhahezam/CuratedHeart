# curatedheart

A private matchmaking studio for Aika and Meo. Both can manage the same rounds. Meo alone manages accounts and infrastructure. CSV and XLSX imports, respondent management, matching and review require the studio migration. See [Aika’s guide and Meo’s technical notes](STUDIO_GUIDE.md).

## Current age safeguards

After the automation migration, apply [202612310004_age_protection.sql](supabase/migrations/202612310004_age_protection.sql) once in staging. Back up the round first. This resets legacy adult confirmations because they contain no verified numeric age. Existing pair history is retained. Check both members of existing pairs together. Saving an age check releases a pairing when either member lacks confirmation or the pair conflicts with the rules.

In a fictional round, enter independently verified current ages in import preview or **Age verification**. Unchecked or missing ages remain excluded. The separate participation checkbox is still required. Do not enter birthdays or upload documents. Recheck ages for each event and update them when they change. The reported 2027 age remains a separate form answer.

Under **Settings → Young Adult Protection**, lower the limits if needed and save a preset. Check that 18 and 20 are allowed when both preferences agree, while 18 and 21 are blocked even with an excellent score. Try lowering the cap for age 18 to 19 and regenerate. Review the exclusion count and unmatched explanations. Run `node --import tsx --test tests/age.test.ts tests/automation.test.mjs` for the boundary and PostgreSQL checks.

## Automatic matchmaking

Apply migrations in filename order. After the workspace, studio and import layouts, apply [202612310003_automation.sql](supabase/migrations/202612310003_automation.sql) once before testing this version. It adds run progress, settings history support, summary statistics and bulk operations. No service key is needed in the application.

Use a fictional round. Open Import, upload CSV or XLSX, check the preview and enter verified ages and only confirm participation if verified for everyone included. Choose **Import and Find Matches** or import first and review unresolved people in **Eligibility**. In **Settings**, save a named preset to share it. Match Studio recalls the last completed automatic run. Confirm the objective and replacement scope. Try **Regenerate unmatched only** to keep every current pair. Check warnings individually before approval. **Love Letters** creates private invitations for approved pairs and sends nothing.

Run `npm run lint`, `npx tsc --noEmit --incremental false`, `node --import tsx --test tests/*.test.ts tests/*.test.mjs` and `npm run build`. The automation test uses local PGlite, synthetic CSV and simulated authenticated roles. Verify staging separately. Server-side work continues after the response using Next.js after. The route requests 300 seconds. The host must support this runtime. If the process dies, retry after ten minutes. Stale runs are marked failed on the next start.

## Automatic questionnaire mapping

The Malaysian Sapphic Matchmaking Form is built in. The standard 40 headings need no manual setup. For shared custom presets, run [202612310002_import_layouts.sql](supabase/migrations/202612310002_import_layouts.sql) once in Supabase SQL Editor after the studio migration. If the previous two migrations are installed, run only this new one. It adds a workspace-scoped table, RLS and one authenticated save function. The built-in mapping works without this table. The save controls require read access to it. No new keys or environment settings are needed.

Verify a synthetic upload shows 40 automatically mapped, zero requiring review and zero extra. Save a version, refresh and upload the same columns with a different filename as the second matchmaker. Check that an unrelated workspace cannot load that preset.

## Upgrade an existing Phase 2 project

1. Keep the existing accounts and configuration. Run `npm ci --legacy-peer-deps` to install the updated lockfile.
2. Check the selected Supabase project. Review [202612310001_studio.sql](supabase/migrations/202612310001_studio.sql) and run the entire file once in SQL Editor as the database owner, first in development. Do not rerun the earlier migration. The new file expects the existing curated_private.member helper. Check RLS on all 12 new tables, with curated_private still unexposed.
3. Run `npm run dev` and sign in. Use a new fictional round to test importing, repeats, reviewing, matching and approving across both accounts. Check anonymous and nonmember rejection before live use. No project secret is needed for the web app.
4. Run `node --test tests/workspace.test.mjs tests/studio.test.mjs` and `node --import tsx --test tests/import.test.ts tests/normalize.test.ts tests/engine.test.ts tests/mapping.test.ts` for local verification. These use synthetic data.


## Aika’s quick start

1. Open the private link from Meo. Sign in with username `aika` and the temporary password delivered privately.
2. Replace it with a unique password of at least 12 characters. Sign in again with your new password.
3. Choose an event on Home or use **Love Rounds** to create one. Changes are shared. Refresh to see changes from another device.
4. Choose **Spring Bloom · Sample** for fictional examples of respondents, matches and letters. Choosing Love Rounds still manages shared events. Use a shared round for actual imports and review. Messaging remains a preview.
5. Use **Studio help** in the sidebar or mobile menu. Sign out when finished. For a forgotten password, contact Meo privately. Never send your password.

## Meo’s setup

Use Node 24 and npm. Install with `npm ci --legacy-peer-deps` for the existing ESLint peer dependency combination. Keep `.env.local` private. Copy `.env.example` only if the local file does not exist. Set NEXT_PUBLIC_SUPABASE_URL to the hosted HTTPS project URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to the project's sb_publishable_ key. Both are public client settings. Never place a project secret or password in the app, a command argument, SQL, Git, screenshots or chat.

### Supabase dashboard for a new project

1. Select the correct project. Under Authentication → Sign In / Providers, turn **Allow new users to sign up** off and save. Disable anonymous users and unused providers. Keep email/password enabled, email confirmation and secure email changes enabled. The owner tool explicitly confirms internal aliases. Do not send email to them.
2. Configure a minimum password length of 12. Enable current-password verification for password changes where available. Keep normal rate limits and multiple sessions enabled. The app verifies the current password using a separate short-lived login. If secure password change requires reauthentication, sign out and back in immediately before changing it. Review existing users for unexpected accounts or alias conflicts before provisioning.
3. Set the local Site URL to http://localhost:3000 for development. Restrict redirect URLs to trusted origins. Keep curated_private outside exposed schemas. Enable the Data API for public tables. Only Meo needs dashboard access.
4. Review [the migration](supabase/migrations/202612300001_workspace.sql). In a clean development project, use SQL Editor → New query, paste the entire migration and run once as the database owner. It creates five public tables, a private helper schema and Auth password-change trigger. It expects Supabase auth.users, auth.sessions and the standard roles. Check for existing objects first. If anything conflicts, review it before proceeding. Do not reset or drop existing data.
5. Apply the studio upgrade above after the base migration. Check that RLS is active on all five tables, that only the intended schemas are exposed, and that the curatedheart workspace exists. Keep the migration under version control. Do not also apply the same migration through the CLI without reconciling migration history.

The [Supabase SSR guide](https://supabase.com/docs/guides/auth/server-side/nextjs) describes session refresh. See [Auth settings](https://supabase.com/docs/guides/auth/general-configuration) and [password security](https://supabase.com/docs/guides/auth/password-security) for project controls.

### Provisioning and recovery

Use a trusted interactive terminal in the repository. Only Meo should run these commands. The script checks public registration is disabled. Hidden prompts accept a Supabase project secret key (sb_secret_ from Project Settings → API Keys) and unique temporary passwords of 16 or more characters, at most 72 UTF-8 bytes. Use a password manager. No privileged key is needed by the website.

```powershell
node --env-file=.env.local scripts/accounts.mjs bootstrap meo Meo
npm run dev
```

Sign in at [local login](http://localhost:3000/login) as `meo`, rotate the temporary password, then sign in again. In another terminal run

```powershell
node --env-file=.env.local scripts/accounts.mjs add aika Aika
```

Enter Meo’s current password when asked. The tool verifies owner membership before managing admins. Supply a different temporary password for Aika. Share it via a trusted private channel after verifying her identity. Do not share your project key. Future admins use the same add command with a unique lowercase username and display name.

Usernames map to internal aliases such as `aika@login.invalid`. These are not mailboxes. Supabase Auth handles password storage. The app has no signup or email reset endpoint. To assist Aika after verifying her identity outside the app, run the reset command. Disabling access requires the separate disable command. Reset restores a disabled account and requires password rotation.

```powershell
node --env-file=.env.local scripts/accounts.mjs reset aika
node --env-file=.env.local scripts/accounts.mjs disable aika
```

Run only the intended command. For emergency owner recovery Meo can use `node --env-file=.env.local scripts/accounts.mjs recover-owner meo` with the infrastructure secret. Bootstrap and emergency recovery rely on physical control of the trusted terminal and that key. Treat that key as full infrastructure access. Never issue it to Aika.

Operations span Auth and PostgreSQL. If provisioning stops partway, inspect the alias, profile and membership by UUID before retrying. An incomplete account without membership cannot open the workspace. An interrupted reset can leave access disabled. Verify identity again before repeating reset. Never grant access based on a display name alone.

### Verification before live use

Run `npm run lint`, `npx tsc --noEmit`, `node --test tests/workspace.test.mjs` and `npm run build`. Use `npm start` to check the production build. The isolated PostgreSQL test simulates Auth tables and claims. It never connects to the hosted database.

- In separate browser profiles, sign in as Meo and Aika. Verify first-login rotation, password mismatch feedback, rejected old passwords, persistence after reload and names on Home.
- Create a fictional round as Aika. Refresh as Meo, rename it and verify the change appears after Aika refreshes. Confirm archive and restore. Confirm two actor IDs in audit_logs.
- Check wrong passwords and unknown usernames give generic feedback. Verify anonymous access redirects from /dashboard and /password. Confirm an unrelated Auth account without membership cannot read private rows or assign roles. Verify no public registration through the Auth API.
- Sign out and revisit protected routes. Test assisted reset on a disposable development admin and verify the old session loses access. Confirm an admin cannot manage another account. Test mobile and desktop.
- Never use live respondent data until hosted checks, consent requirements and retention rules are approved. No deployment without explicit approval.

See [project plan](PROJECT_PLAN.md), [design system](DESIGN_SYSTEM.md) and [working rules](AGENTS.md).
