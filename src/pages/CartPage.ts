import type { Locator, Page } from '@playwright/test';
import { env } from '../config/env';
import { NavBar } from './components/NavBar';
import { parseMoney } from '../utils/format';

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Step 1 of the checkout wizard: the cart table. */
export class CartPage {
  readonly nav: NavBar;
  readonly rows: Locator;
  readonly total: Locator;
  readonly proceedToCheckout: Locator;
  readonly emptyMessage: Locator;

  constructor(private readonly page: Page) {
    this.nav = new NavBar(page);
    this.rows = page.getByRole('row').filter({ has: page.getByTestId('product-title') });
    this.total = page.getByTestId('cart-total');
    this.proceedToCheckout = page.getByTestId('proceed-1');
    this.emptyMessage = page.getByText('The cart is empty', { exact: false });
  }

  async goto(): Promise<void> {
    await this.page.goto('/checkout');
  }

  /** Row of one product, matched by its exact title (a discount badge suffix is tolerated). */
  row(productName: string): Locator {
    const exactTitle = new RegExp(`^\\s*${escapeRegExp(productName)}\\s*(-\\d+%)?\\s*$`);
    return this.page
      .getByRole('row')
      .filter({ has: this.page.getByTestId('product-title').filter({ hasText: exactTitle }) });
  }

  quantityInput(productName: string): Locator {
    return this.row(productName).getByTestId('product-quantity');
  }

  unitPrice(productName: string): Locator {
    return this.row(productName).getByTestId('product-price');
  }

  linePrice(productName: string): Locator {
    return this.row(productName).getByTestId('line-price');
  }

  async readTotal(): Promise<number> {
    return parseMoney(await this.total.innerText());
  }

  async setQuantity(productName: string, quantity: number): Promise<void> {
    const apiOrigin = new URL(env.apiUrl).origin;
    const updated = this.page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        response.request().method() === 'PUT' &&
        url.origin === apiOrigin &&
        /^\/carts\/[^/]+\/product\/quantity$/.test(url.pathname) &&
        response.ok()
      );
    });
    const input = this.quantityInput(productName);
    await input.fill(String(quantity));
    // The cart listens to the native "change" event, which fires when the field loses focus.
    await input.blur();
    await updated;
  }

  async removeProduct(productName: string): Promise<void> {
    const apiOrigin = new URL(env.apiUrl).origin;
    const removed = this.page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        response.request().method() === 'DELETE' &&
        url.origin === apiOrigin &&
        /^\/carts\/[^/]+\/product\/[^/]+$/.test(url.pathname) &&
        response.ok()
      );
    });
    // The remove control is an icon-only anchor without a role or test id; its Bootstrap class is
    // the only hook, so it is scoped to the product's own row.
    await this.row(productName).locator('.btn-danger').click();
    await removed;
  }
}
