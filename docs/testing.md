# Playwright workflows

Run from the repository root with the root, frontend and backend dependencies installed:

```sh
npm install
npx playwright install chromium
npm run e2e
```

The first run may also download a MongoDB binary through the backend's
`mongodb-memory-server`. No running database, development servers, `.env` files,
email provider or production credentials are required.

If Playwright does not provide Chromium for your OS but Google Chrome is already
installed, use `E2E_CHANNEL=chrome npm run e2e`. To run one file, append
`-- e2e/public.spec.ts`, `-- e2e/account.spec.ts` or `-- e2e/staff.spec.ts`.
Use `npm run e2e -- --list` for discovery without starting the app.
To type-check the suite without running it, use `backend/node_modules/.bin/tsc -p e2e`.

## Isolation

- Next builds in production mode and runs on `127.0.0.1:3310` using the installed frontend CLI and
  `NEXT_DIST_DIR=.next-e2e`. The ignored `e2e/.app/site` directory contains copies of
  source, public assets and project metadata plus linked dependencies.
  This keeps Next's generated types and TypeScript config changes out of `frontend`.
  `E2E_REUSE_BUILD=1` skips the build for repeat tests only when frontend source,
  dependencies, configuration and public environment variables have not changed.
- One Playwright worker serves the real Express app and Socket.IO on
  `127.0.0.1:5310`, with a new single-node MongoDB replica set, random signing
  secret and random test password. The worker overrides the database URI before
  loading the backend, disables outbound email and tears down its own services.
  Each scenario starts with a fresh general request budget for loopback;
  all browsers and SSR requests otherwise share one IP. Auth limits remain in effect.
- Leave both test ports free. Existing servers are never reused or stopped.
  Keep `workers: 1` and run one suite at a time. Your regular dev servers can
  remain running.

## What the tests cover

- Public: server-rendered table data with JavaScript disabled, and mobile menu
  navigation to the catalog.
- Route matrix: public, member and authorized staff HTML responses before hydration.
- Layout: viewport overflow checks at 360, 768, 1024 and 1440 pixels, missing records,
  offline and reconnect behavior and a temporary maintenance flag in the test database.
- Account: signup, verification, logout, login, dashboard, persisted profile
  changes and read notifications, and reserving and releasing a seat.
  Guests and members cannot open staff pages.
- Staff: user search, suspension and reactivation, table creation, a verified
  member joining from a separate browser context, participant review, registration closure, draw
  execution, verification, publication, browser proof and member results.
- Operations: announcement publication and a member/staff ticket conversation through closure.

Use `E2E_PREVIEW=1` to save the 1440-pixel home view with isolated fixture data
to `e2e/.app/megadraw.png`. This is not production activity.

Two test-only shortcuts avoid external mail and clock waits. The fixture replaces
the hash on the new account's existing verification record and uses the real
verification page. After registration closes, it moves the table and scheduled
draw timestamps to the present. It does not write winners or change draw status.
