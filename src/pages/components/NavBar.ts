import type { Locator, Page } from '@playwright/test';

/** The site header, present on every page. */
export class NavBar {
  readonly signInLink: Locator;
  readonly userMenu: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;

  constructor(private readonly page: Page) {
    this.signInLink = page.getByTestId('nav-sign-in');
    this.userMenu = page.getByTestId('nav-menu');
    this.cartLink = page.getByRole('link', { name: 'cart' });
    this.cartBadge = page.getByTestId('cart-quantity');
  }

  async openUserMenuItem(
    testId: 'nav-my-account' | 'nav-my-invoices' | 'nav-my-profile',
  ): Promise<void> {
    await this.userMenu.click();
    await this.page.getByTestId(testId).click();
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
