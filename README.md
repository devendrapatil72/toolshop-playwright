# Toolshop QA Automation Framework (Playwright + TypeScript)

Production-style test framework for the public demo shop **https://practicesoftwaretesting.com**
(API: https://api.practicesoftwaretesting.com). It combines UI, API and hybrid tests using the Page
Object Model, custom fixtures and Playwright's `APIRequestContext`.

> **Execution status (verified locally).** The framework was executed against the live demo website and API. All 24 tests passed in Chromium and all 24 tests passed in Firefox (48 total test executions). TypeScript type-check, ESLint, Prettier formatting check and hard-wait scan also passed. The sorting tests were verified in both browsers. See [Run results](#run-results) for details.

## Technologies

TypeScript 6 · Playwright Test 1.65 · Node.js >= 18 (developed on 22) · dotenv · ESLint
(typescript-eslint) · Prettier · GitHub Actions.

## Prerequisites

- Node.js 18 or newer and npm
- Internet access to the demo site and API

## Installation

```bash
npm ci
npx playwright install chromium firefox   # add --with-deps on a fresh Linux machine
cp .env.example .env
```

## Environment configuration

`.env` (git-ignored) is optional; defaults point to the public demo. No credentials exist anywhere:
every test registers its own user through the API.

| Variable      | Default                                   | Purpose                                          |
| ------------- | ----------------------------------------- | ------------------------------------------------ |
| `UI_BASE_URL` | `https://practicesoftwaretesting.com`     | Web application                                  |
| `API_URL`     | `https://api.practicesoftwaretesting.com` | REST API                                         |
| `WORKERS`     | 4 locally, 2 on CI                        | Parallel workers (kept modest for a shared demo) |

## Running tests

| Goal                       | Command                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------- |
| Everything                 | `npm test`                                                                         |
| UI + hybrid, both browsers | `npm run test:ui`                                                                  |
| API only                   | `npm run test:api`                                                                 |
| Chromium (+ API)           | `npm run test:chromium`                                                            |
| Firefox (+ API)            | `npm run test:firefox`                                                             |
| Headed / debug             | `npm run test:headed` / `npm run test:debug`                                       |
| Flakiness check (3x each)  | `npm run test:repeat`                                                              |
| Open HTML report           | `npm run report`                                                                   |
| Static checks              | `npm run typecheck && npm run lint && npm run format:check && npm run check:waits` |

The HTML report is written to `playwright-report/` after every run.

## Project structure

```
src/
  api/        ApiClient (typed wrapper over APIRequestContext) + TypeScript payload types
  config/     env.ts - typed, environment-based configuration
  data/       userFactory (unique users), catalog (picks products/categories at run time)
  pages/      Page Objects (+ components/NavBar)
  utils/      money parsing/formatting and sort helpers
tests/
  api/        auth, products and negative API tests (no browser)
  ui/         auth, products (sorting, discovery) and checkout tests
  hybrid/     API-driven authentication and UI-vs-API consistency
  fixtures/   test.extend fixtures shared by all tests
scripts/      check-no-hard-waits.mjs
.github/workflows/playwright.yml   CI pipeline
```

## Scenario coverage

| #   | Scenario                                                                                              | Spec file                             |
| --- | ----------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 1   | Login with a newly created user                                                                       | `tests/ui/auth/login.spec.ts`         |
| 2   | Negative login (wrong password, unknown email, empty fields, malformed email)                         | same                                  |
| 3   | Sorting: price asc/desc, name A-Z, full visible list + API cross-check                                | `tests/ui/products/sorting.spec.ts`   |
| 4   | Category filter and keyword search vs API                                                             | `tests/ui/products/discovery.spec.ts` |
| 5   | Two products (one qty 3), totals, checkout, order verified via API and My Invoices                    | `tests/ui/checkout/checkout.spec.ts`  |
| 6   | Update quantity, remove item, totals and badge                                                        | same                                  |
| 7   | Auth API: valid/invalid login, token, protected endpoints                                             | `tests/api/auth.api.spec.ts`          |
| 8   | Products API: structure, sorting, filtering, pagination                                               | `tests/api/products.api.spec.ts`      |
| 9   | Negative API: invalid registration (422), duplicate email (409), unknown product (404), status + body | `tests/api/negative.api.spec.ts`      |
| 10  | API-registered user, signed in via injected token                                                     | `tests/hybrid/hybrid.spec.ts`         |
| 11  | UI product name/price equals API response                                                             | same                                  |

Test execution: 24 tests passed in Chromium + 24 tests passed in Firefox = 48 total test executions.

## Architecture and design decisions

- **Page Object Model.** Page objects hold locators and actions; assertions stay in the tests.
  Synchronisation inside page objects uses `waitFor`/`waitForResponse`, never sleeps.
- **Locators.** `testIdAttribute` is `data-test`. Preference order: `getByRole`, `getByLabel`,
  `getByTestId`. Two deliberate exceptions are commented in code: the password field (label id is
  duplicated by a wrapper element) and the cart's remove icon (no role or test id; scoped CSS class
  inside the product's own row).
- **No hard waits.** The shop UI exposes state markers (`sorting_completed`, `filter_completed`,
  `search_completed`). Page objects combine them with `waitForResponse` set up _before_ the action.
  The product list is fetched with the non-standard HTTP method `QUERY`, so responses are matched on
  origin + path, not on method.
- **Fixtures (`test.extend`).** `api`, `catalog`, `newUser`, `authenticatedUser` and one fixture per
  page object.
- **Test isolation and authentication.** Each test registers a fresh user via `POST /users/register`
  (unique email, strong random password). `authenticatedUser` logs in through the API and injects
  the JWT into `localStorage['auth-token']` with `context.addInitScript`, so UI tests start signed in
  without a shared account or a storage-state file. Only the login tests use the UI form.
- **No hard-coded data.** Product ids, names, prices, categories and search keywords come from the
  API at run time (`Catalog`). Products used for price arithmetic are non-rental and non-eco-friendly
  to avoid the app's mixed-cart and eco discounts.
- **Account lock-out awareness.** The API locks an account after 3 failed logins, so each negative
  case uses a fresh user and exactly one failed attempt.
- **Reliability settings.** `fullyParallel: true`, trace on first retry, screenshot and video on
  failure, 0 retries locally (flakiness stays visible) and 1 on CI. Quality gates: ESLint bans
  `waitForTimeout`, `setTimeout` and `force: true`; `npm run check:waits` re-checks the same rules.

## Known issues and limitations

- Name sorting is compared with JavaScript's `localeCompare`; MySQL collation could order unusual
  names differently.
- The pagination test assumes the catalogue spans more than one page.
- The demo site is shared and resets periodically; heavy parallelism can trigger throttling.
- Bonus items (axe-core accessibility, visual comparison, Docker) were **not** implemented because
  they could not be verified in the build environment.

## Future improvements

Accessibility checks with axe-core, one stable visual test, Docker image, tagging (`@smoke`),
reusing API-created users across a worker with explicit cleanup, contract tests from the OpenAPI
document.

## Run results

- Chromium: 24 passed, 0 failed.
- Firefox: 24 passed, 0 failed.
- Total: 48 test executions passed.
- Sorting tests: 6 passed across Chromium and Firefox.
- Static checks: TypeScript type-check, ESLint, Prettier and hard-wait scan — all passed.
- Tests were executed locally against the live demo website and API.

## AI usage note

- **Tool used:** Claude (Anthropic, Sonnet 5.5) in a chat with a sandboxed shell. It read the
  assessment, studied the application's source code, wrote the framework and tests, and ran the
  static checks. The candidate ran the framework locally against the live demo website and API, with 24 tests passing in Chromium and 24 in Firefox. The candidate also verified all static quality checks.

- **How it helped:** scaffolding, page objects, fixtures, reading the app source to find locators
  and API rules, and the README.
- **Real corrections made during the work:**
  1. The first `tsconfig.json` used `baseUrl`; the type-check failed with TS5101 (deprecated in
     TypeScript 6). Replaced by relative `paths`.
  2. A generated login test used `await import(...)` inside a loop to load `createUser`; replaced by
     a normal static import.
  3. ESLint flagged an unused variable (`_omitted`) in the negative registration test, produced by a
     destructuring trick; rewritten to `delete payload.first_name`.
  4. The assessment implies plain GET calls for product lists, but the app source showed the UI uses
     an HTTP `QUERY` request; response waiting was changed to match on path instead of method.
- **Human review:** the candidate must read and understand every file and run the suite before
  submitting; passing results must come from a real run.

## CI status

**Unresolved.** The latest inspected GitHub Actions run (#5, commit `ea646aa`) reported 30 passed and 8 failed out of 38. `npm ci`, the static checks, the browser install and all API tests passed. Local passing results do not imply that CI passes.

The 8 failures are 4 tests, each failing in Chromium and Firefox (also on retry):

| Test                                      | Failing step                                                                                   |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Login (UI) - logs in a newly created user | `page-title` "My account" not found after the post-login redirect to `/account`                |
| Hybrid API + UI - injected token          | `page-title` "Invoices" not found on `/account/invoices` (the earlier `/account` check passed) |
| Cart and checkout - buys two products     | `product-name` not visible after `page.goto('/product/{id}')`                                  |
| Cart and checkout - updating a quantity   | same, on the second product page (`checkout.spec.ts:92`)                                       |

In the three tests where the order is identifiable (login, hybrid, checkout quantity), the first full page load succeeded and the failure was on a later one. Product discovery, sorting and the negative login tests, which each need one page load, passed.

**Cause: not confirmed.** A Cloudflare security check on GitHub-hosted runners is suspected from earlier report artifacts. Since commit `ea646aa`, failed UI tests record `cloudflareChallenge`, failed API calls and rendered `data-test` hooks (`tests/fixtures/ciDiagnostics.ts`); on the last attempt the summary is also raised as a `ci-diagnostics` annotation on the run. Read that output before changing any test.

If Cloudflare is confirmed, the UI and hybrid tests cannot pass reliably from GitHub-hosted runners unless the site owner allowlists them, or the tests run against an approved environment by setting `UI_BASE_URL` and `API_URL`. No bypass of the site's protection is attempted or planned.
