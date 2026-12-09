import { test as base, expect } from '@playwright/test';
import { ApiClient } from '../../src/api/ApiClient';
import type { TestUser } from '../../src/api/types';
import { env } from '../../src/config/env';
import { Catalog } from '../../src/data/catalog';
import { createUser } from '../../src/data/userFactory';
import { AccountPage } from '../../src/pages/AccountPage';
import { CartPage } from '../../src/pages/CartPage';
import { CheckoutPage } from '../../src/pages/CheckoutPage';
import { LoginPage } from '../../src/pages/LoginPage';
import { ProductDetailPage } from '../../src/pages/ProductDetailPage';
import { ProductsPage } from '../../src/pages/ProductsPage';
import { watchPage } from './ciDiagnostics';

export interface AuthenticatedUser extends TestUser {
  token: string;
}

interface Fixtures {
  /** Typed client for the REST API (own request context per test). */
  api: ApiClient;
  /** Picks products / categories / keywords from the live catalogue at run time. */
  catalog: Catalog;
  /** A brand-new user, registered through the API for this test only. */
  newUser: TestUser;
  /**
   * A brand-new API-registered user whose bearer token has been injected into the browser, so the
   * `page` fixture starts already signed in (no UI login, no shared account, no storage-state file).
   */
  authenticatedUser: AuthenticatedUser;
  loginPage: LoginPage;
  productsPage: ProductsPage;
  productDetailPage: ProductDetailPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  accountPage: AccountPage;
}

export const test = base.extend<Fixtures>({
  api: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({
      baseURL: env.apiUrl,
      extraHTTPHeaders: { Accept: 'application/json' },
    });
    await use(new ApiClient(context));
    await context.dispose();
  },

  catalog: async ({ api }, use) => {
    await use(new Catalog(api));
  },

  newUser: async ({ api }, use) => {
    await use(await createUser(api));
  },

  authenticatedUser: async ({ api, newUser, context }, use) => {
    const { access_token: token } = await api.login(newUser.email, newUser.password);
    // The SPA keeps its bearer token in localStorage under "auth-token".
    await context.addInitScript((value: string) => {
      window.localStorage.setItem('auth-token', value);
    }, token);
    await use({ ...newUser, token });
  },

  // Same page as Playwright's own fixture; on failure it also records what the browser saw
  // (Cloudflare challenge, failed API calls, rendered data-test hooks). API-only tests never use it.
  page: async ({ page }, use, testInfo) => {
    const diagnostics = watchPage(page);
    await use(page);
    if (testInfo.status !== testInfo.expectedStatus) await diagnostics.report(testInfo);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  productsPage: async ({ page }, use) => use(new ProductsPage(page)),
  productDetailPage: async ({ page }, use) => use(new ProductDetailPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
  accountPage: async ({ page }, use) => use(new AccountPage(page)),
});

export { expect };
