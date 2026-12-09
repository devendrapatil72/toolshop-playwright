import { expect, test } from '@fixtures';

test.describe('Hybrid API + UI', () => {
  test('API-registered user is signed in the UI via an injected token, with no UI login', async ({
    page,
    authenticatedUser,
    api,
    accountPage,
  }) => {
    // Precondition built entirely through the API (registration + login + token injection).
    const profile = await api.me(authenticatedUser.token);
    expect(profile.email).toBe(authenticatedUser.email);

    await page.goto('/account');

    await expect(accountPage.title).toHaveText('My account');
    await expect(accountPage.nav.userMenu).toHaveText(authenticatedUser.fullName);

    await accountPage.gotoInvoices();
    await expect(accountPage.title).toHaveText('Invoices');
    await expect(accountPage.invoiceRows).toHaveCount(0);
  });

  test('product name and price on the detail page match GET /products/{id}', async ({
    catalog,
    api,
    productDetailPage,
  }) => {
    const picked = await catalog.anyProduct();
    const product = await api.product(picked.id);

    await productDetailPage.goto(product.id);

    await expect(productDetailPage.name).toHaveText(product.name);
    await expect(productDetailPage.unitPrice).toHaveText(
      new RegExp(`^\\$?${product.price.toFixed(2).replace('.', '\\.')}$`),
    );
  });
});
