import type { Locator, Page } from '@playwright/test';
import { NavBar } from './components/NavBar';

/** "My account" overview, "Profile" and "Invoices" pages (all share the same page-title hook). */
export class AccountPage {
  readonly nav: NavBar;
  readonly title: Locator;
  readonly invoiceRows: Locator;

  constructor(private readonly page: Page) {
    this.nav = new NavBar(page);
    this.title = page.getByTestId('page-title');
    this.invoiceRows = page.getByRole('row').filter({ hasText: /INV-/ });
  }

  async gotoInvoices(): Promise<void> {
    await this.page.goto('/account/invoices');
  }

  invoiceRow(invoiceNumber: string): Locator {
    return this.page.getByRole('row').filter({ hasText: invoiceNumber });
  }
}
