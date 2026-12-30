# curatedheart

Private matchmaking workspace for a single matchmaker. Phase 0 covers planning only. The running app still shows the Next.js starter.

See [the roadmap](PROJECT_PLAN.md), [design system](DESIGN_SYSTEM.md) and [working rules](AGENTS.md).

Use Node.js and npm. Run `npm ci` on a fresh checkout. No credentials are required for the starter. In Phase 2 copy `.env.example` to `.env.local` and supply the project URL and publishable key. Keep real responses and secrets out of Git.

Run `npm run lint`, `npx tsc --noEmit` and `npm run build` for static and production checks. Use `npm start` after a successful build. No automated feature tests exist yet. Deployment requires explicit approval and the release checks in the roadmap.

## Local preview

Run `npm run dev` and open [localhost](http://localhost:3000). The starter entry point is `src/app/page.tsx`.
