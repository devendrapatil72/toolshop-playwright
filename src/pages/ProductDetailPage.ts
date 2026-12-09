import type { Locator, Page } from '@playwright/test';
import { env } from '../config/env';

export class ProductDetailPage {
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly quantity: Locator;
  readonly addToCartButton: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
  }

  async goto(productId: string): Promise<void> {
    await this.page.goto(`/product/${productId}`);
    await this.name.waitFor();
  }

  /** Adds the product and waits for the "add item" API call to succeed. */
  async addToCart(quantity = 1): Promise<void> {
    if (quantity !== 1) {
      await this.quantity.fill(String(quantity));
    }
    const apiOrigin = new URL(env.apiUrl).origin;
    const added = this.page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        response.request().method() === 'POST' &&
        url.origin === apiOrigin &&
        /^\/carts\/[^/]+$/.test(url.pathname) &&
        response.ok()
      );
    });
    await this.addToCartButton.click();
    await added;
  }
}
