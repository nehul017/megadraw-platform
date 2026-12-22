# MegaDraw delivery checklist

Check a box only with verification evidence. Never use a live database for automated workflows.

- [x] Inspect workspace, manifests, dependencies, routes, component inventory, Mongo connection and baseline diagnostics. Existing Aether App Router / Express v1 foundation; missing routes, fallback statistics, editable money flags, extension-injected DOM warning; no supplied reference asset found.
- [x] Production route compilation, local typography and generated vector assets. Next build lists all requested dynamic routes. HTTP response for `/` included the hero, real table links, statistics and compiled responsive styles.
- [x] Auth API: signup, verification, login, refresh, reset, lockout, expiry and session controls (`auth.test.ts`).
- [x] Member preferences, self-exclusion and results including non-winning entries (`member.test.ts`).
- [x] Table eligibility, registration schedule, protected rules, leave/rejoin, duplicates and concurrent capacity (`tables.test.ts`).
- [x] Draw primitive and lifecycle checks: execution locking, eligibility, frozen configuration, independent replay, verification gate, publication, history and audited cancellation (`draw-engine.test.ts`, `draw-lifecycle.test.ts`).
- [x] User administration, privileges, dashboard data, settings, maintenance, publishing, support ticket access and demo provider denial (`admin-authorization.test.ts`, `publishing.test.ts`, `support.test.ts`).
- [x] Socket authorization, occupancy, status, clock, publication, read state, templates, preferences, email adapter with mocked HTTPS provider (`notifications.test.ts`).
- [x] `npm test --prefix backend` and `DRAW_REPLICA=1 npm test --prefix backend`: 62 tests passed in 9 suites on each of standalone and replica-set ephemeral MongoDB, including actual demo membership history, audited suspended-seat release, table IDs and compatibility with historical unnumbered results. No live accounts were used. Development API and homepage returned 200 after waiting for required indexes; SSR contained live statistics, catalog and artwork without invalid placements.
- [x] Staff member detail: separate participation and published-win pagination. `admin-authorization.test.ts` verified 32 entries and 31 published wins across tied timestamps, excluding a pending result. Both `staff.spec.ts` Chrome workflows passed on a fresh production build, including preserving each history's page while navigating the other.
- [x] `npm run lint`, `npm run typecheck`, backend and frontend production builds passed during integration.
- [x] Chrome + production Next: signup, verification, login/logout, profile persistence, read notifications, table reservation and release, member/staff separation, catalog SSR, staff account suspension/restoration, public/member/staff route matrix and mobile menu (`account.spec.ts`, `public.spec.ts`, `routes.spec.ts`, `staff.spec.ts`).
- [x] `E2E_PREVIEW=1 E2E_CHANNEL=chrome npm run e2e -- --reporter=list`: 14/14 passed on a fresh production build with an isolated API and replica set. Cross-account table creation, registration, participant view, closure, execution, verification, publication, browser replay and member placement. Announcement publication and ticket creation/reply/closure passed.
- [x] Layout smoke tests: no page overflow at 360, 768, 1024 and 1440 pixels on eight public/member/staff routes; mobile navigation at 390 pixels. Missing tables/draws, offline/reconnect and maintenance recovery verified. Desktop home preview reviewed with fixture data.
- [ ] Full visual acceptance: browser/device coverage beyond Chrome, error and empty states on all routes, assistive technology and comparison to the missing reference image.
- [ ] Delivery verification: production-like TLS/cookie/proxy, real email provider, monitoring, backups/restore, staff onboarding, deployment smoke test.
- [x] Architecture, schema, API, authentication, proof, security, deployment and testing guides present and cross-checked with the tested flows. Operator signoff and production rehearsal remain outstanding.

Keep financial features locked. Age and location are declarations, not independently verified. KYC, age and payment provider integration and jurisdiction-specific legal approval are prerequisites for any future money functionality.
