import { expect, test } from '@fixtures';
import { cents, formatMoney, sum } from '@utils/format';

test.describe('Cart and checkout (UI)', () => {
  test('buys two products (one with quantity > 1) and the order is verifiable in UI and API', async ({
    authenticatedUser,
    api,
    catalog,
    productDetailPage,
    cartPage,
    checkoutPage,
    accountPage,
  }) => {
    const [first, second] = await catalog.purchasableProducts(2);
    const items = [
      { product: first!, quantity: 1 },
      { product: second!, quantity: 3 },
    ];
    const expectedTotal = sum(
      items.map(({ product, quantity }) => cents(product.price * quantity)),
    );

    await test.step('add both products from their detail pages', async () => {
      for (const { product, quantity } of items) {
        await productDetailPage.goto(product.id);
        await productDetailPage.addToCart(quantity);
      }
      await expect(cartPage.nav.cartBadge).toHaveText('4');
    });

    await test.step('cart shows correct items, quantities, line totals and total', async () => {
      await cartPage.nav.openCart();
      await expect(cartPage.rows).toHaveCount(2);
      for (const { product, quantity } of items) {
        await expect(cartPage.quantityInput(product.name)).toHaveValue(String(quantity));
        await expect(cartPage.unitPrice(product.name)).toHaveText(formatMoney(product.price));
        await expect(cartPage.linePrice(product.name)).toHaveText(
          formatMoney(cents(product.price * quantity)),
        );
      }
      await expect(cartPage.total).toHaveText(formatMoney(expectedTotal));
    });

    let invoiceNumber = '';
    await test.step('complete checkout by bank transfer', async () => {
      await cartPage.proceedToCheckout.click();
      await checkoutPage.signInStepContinue.click();
      // The billing address is prefilled from the profile the user was registered with.
      await expect(checkoutPage.addressStepContinue).toBeEnabled();
      await checkoutPage.addressStepContinue.click();
      await checkoutPage.payByBankTransfer({
        bankName: 'Test Bank',
        accountName: 'Test Account',
        accountNumber: '123456789',
      });
      await expect(checkoutPage.paymentSuccessMessage).toHaveText('Payment was successful');
      await expect(checkoutPage.orderConfirmation).toContainText(
        'Thanks for your order! Your invoice number is INV-',
      );
      invoiceNumber = await checkoutPage.readInvoiceNumber();
    });

    await test.step('the order exists in the API with the same total', async () => {
      await expect
        .poll(async () =>
          (await api.invoices(authenticatedUser.token)).data.map((i) => i.invoice_number),
        )
        .toContain(invoiceNumber);
      const invoices = await api.invoices(authenticatedUser.token);
      const invoice = invoices.data.find((i) => i.invoice_number === invoiceNumber);
      expect(Number(invoice?.total)).toBeCloseTo(expectedTotal, 2);
    });

    await test.step('the order appears under My Invoices in the UI', async () => {
      await accountPage.gotoInvoices();
      await expect(accountPage.invoiceRow(invoiceNumber)).toBeVisible();
      await expect(accountPage.invoiceRow(invoiceNumber)).toContainText(formatMoney(expectedTotal));
    });
  });

  test('updating a quantity and removing an item recalculates totals and the cart badge', async ({
    catalog,
    productDetailPage,
    cartPage,
  }) => {
    const [first, second] = await catalog.purchasableProducts(2);
    const kept = first!;
    const removed = second!;

    await productDetailPage.goto(kept.id);
    await productDetailPage.addToCart(1);
    await productDetailPage.goto(removed.id);
    await productDetailPage.addToCart(2);
    await expect(cartPage.nav.cartBadge).toHaveText('3');

    await cartPage.nav.openCart();
    await expect(cartPage.rows).toHaveCount(2);

    await test.step('update quantity of the first product from 1 to 4', async () => {
      await cartPage.setQuantity(kept.name, 4);
      await expect(cartPage.quantityInput(kept.name)).toHaveValue('4');
      await expect(cartPage.linePrice(kept.name)).toHaveText(formatMoney(cents(kept.price * 4)));
      const total = cents(kept.price * 4 + removed.price * 2);
      await expect(cartPage.total).toHaveText(formatMoney(total));
      await expect(cartPage.nav.cartBadge).toHaveText('6');
    });

    await test.step('remove the second product', async () => {
      await cartPage.removeProduct(removed.name);
      await expect(cartPage.rows).toHaveCount(1);
      await expect(cartPage.row(removed.name)).toHaveCount(0);
      await expect(cartPage.total).toHaveText(formatMoney(cents(kept.price * 4)));
      await expect(cartPage.nav.cartBadge).toHaveText('4');
    });
  });
});
