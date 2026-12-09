import type { Page, TestInfo } from '@playwright/test';
import { env } from '../../src/config/env';

const MAX_ENTRIES = 30;
const CLOUDFLARE_TITLE = /just a moment|attention required/i;
const CLOUDFLARE_BODY =
  /performing security verification|verify you are human|checking your browser/i;

/**
 * Failure-only diagnostics for UI tests. It never changes test behaviour: it only records what the
 * browser saw, so a CI failure can be classified from the log/report instead of guessed:
 *  - Cloudflare bot challenge   -> `cloudflareChallenge: true` (title/body text or a `cf-mitigated` header)
 *  - failed or blocked API call -> `failedResponses` / `failedRequests`
 *  - app rendered but empty     -> `renderedDataTests` shows which `data-test` hooks exist
 *  - session problem            -> `hasAuthToken`
 */
export function watchPage(page: Page): { report: (testInfo: TestInfo) => Promise<void> } {
  const origins = new Set([new URL(env.uiBaseUrl).origin, new URL(env.apiUrl).origin]);
  const failedResponses: string[] = [];
  const failedRequests: string[] = [];
  const consoleErrors: string[] = [];
  let challengeHeaderSeen = false;

  const remember = (list: string[], entry: string): void => {
    if (list.length < MAX_ENTRIES) list.push(entry);
  };

  page.on('response', (response) => {
    const request = response.request();
    const mitigated = response.headers()['cf-mitigated'];
    if (mitigated) challengeHeaderSeen = true;
    if (!origins.has(new URL(response.url()).origin)) return;
    if (response.status() >= 400 || mitigated) {
      remember(
        failedResponses,
        `${response.status()} ${request.method()} ${response.url()}${mitigated ? ` [cf-mitigated=${mitigated}]` : ''}`,
      );
    }
  });
  page.on('requestfailed', (request) => {
    remember(
      failedRequests,
      `${request.method()} ${request.url()} -> ${request.failure()?.errorText ?? 'unknown'}`,
    );
  });
  page.on('console', (message) => {
    if (message.type() === 'error') remember(consoleErrors, message.text().slice(0, 300));
  });
  page.on('pageerror', (error) => remember(consoleErrors, `pageerror: ${error.message}`));

  const safe = async <T>(read: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await read();
    } catch {
      return fallback;
    }
  };

  return {
    async report(testInfo: TestInfo): Promise<void> {
      const title = await safe(() => page.title(), '');
      const bodyText = await safe(() => page.locator('body').innerText({ timeout: 3_000 }), '');
      const renderedDataTests = await safe(
        () =>
          page.evaluate(() =>
            [...document.querySelectorAll('[data-test]')]
              .slice(0, 25)
              .map((element) => element.getAttribute('data-test')),
          ),
        [],
      );
      const hasAuthToken = await safe(
        () => page.evaluate(() => window.localStorage.getItem('auth-token') !== null),
        null,
      );
      const payload = {
        test: `${testInfo.project.name} :: ${testInfo.title}`,
        url: page.url(),
        title,
        cloudflareChallenge:
          challengeHeaderSeen || CLOUDFLARE_TITLE.test(title) || CLOUDFLARE_BODY.test(bodyText),
        hasAuthToken,
        bodyExcerpt: bodyText.replace(/\s+/g, ' ').slice(0, 200),
        renderedDataTests,
        failedResponses,
        failedRequests,
        consoleErrors,
      };
      await testInfo.attach('ci-diagnostics', {
        body: JSON.stringify(payload, null, 2),
        contentType: 'application/json',
      });
      // Also written to stdout so it is visible directly in the GitHub Actions log.
      console.log(`[ci-diagnostics] ${JSON.stringify(payload)}`);
      // On the last attempt, a short summary is raised as a run annotation too, so the cause can be
      // read from the run page (and the Checks API) without opening the full log.
      if (process.env.GITHUB_ACTIONS === 'true' && testInfo.retry === testInfo.project.retries) {
        const summary = JSON.stringify({
          cloudflareChallenge: payload.cloudflareChallenge,
          title: payload.title,
          url: payload.url,
          hasAuthToken: payload.hasAuthToken,
          renderedDataTests: payload.renderedDataTests.slice(0, 8),
          failedResponses: payload.failedResponses.slice(0, 4),
          failedRequests: payload.failedRequests.slice(0, 4),
          consoleErrors: payload.consoleErrors.slice(0, 2),
        });
        const message = `${payload.test} ${summary}`
          .slice(0, 1_500)
          .replace(/%/g, '%25')
          .replace(/\r/g, '%0D')
          .replace(/\n/g, '%0A');
        console.log(`::notice title=ci-diagnostics::${message}`);
      }
    },
  };
}
