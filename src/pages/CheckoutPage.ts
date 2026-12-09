import type { Locator, Page } from '@playwright/test';

export interface BankTransferDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
}

/** Steps 2-4 of the checkout wizard (sign-in, billing address, payment) and the confirmation. */
export class CheckoutPage {
  readonly signInStepContinue: Locator;
  readonly addressStepContinue: Locator;
  readonly paymentMethod: Locator;
  readonly bankName: Locator;
  readonly accountName: Locator;
  readonly accountNumber: Locator;
  readonly finishButton: Locator;
  readonly paymentSuccessMessage: Locator;
  readonly paymentErrorMessage: Locator;
  readonly orderConfirmation: Locator;

  constructor(private readonly page: Page) {
    this.signInStepContinue = page.getByTestId('proceed-2');
    this.addressStepContinue = page.getByTestId('proceed-3');
    this.paymentMethod = page.getByTestId('payment-method');
    this.bankName = page.getByTestId('bank_name');
    this.accountName = page.getByTestId('account_name');
    this.accountNumber = page.getByTestId('account_number');
    this.finishButton = page.getByTestId('finish');
    this.paymentSuccessMessage = page.getByTestId('payment-success-message');
    this.paymentErrorMessage = page.getByTestId('payment-error-message');
    this.orderConfirmation = page.locator('#order-confirmation');
  }

  /**
   * Pays by bank transfer. The wizard validates the payment on the first click of "Finish"
   * (button then turns into "Confirm") and creates the invoice on the second click.
   */
  async payByBankTransfer(details: BankTransferDetails): Promise<void> {
    await this.paymentMethod.selectOption('bank-transfer');
    await this.bankName.fill(details.bankName);
    await this.accountName.fill(details.accountName);
    await this.accountNumber.fill(details.accountNumber);
    await this.finishButton.click();
    await this.paymentSuccessMessage.waitFor();
    await this.finishButton.click();
  }

  /** "Thanks for your order! Your invoice number is INV-2026000123." -> "INV-2026000123" */
  async readInvoiceNumber(): Promise<string> {
    const text = await this.orderConfirmation.innerText();
    const match = /(INV-\d+)/.exec(text);
    if (!match?.[1]) throw new Error(`No invoice number found in confirmation text: "${text}"`);
    return match[1];
  }
}
