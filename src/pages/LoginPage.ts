import type { Locator, Page } from '@playwright/test';
import { NavBar } from './components/NavBar';

export class LoginPage {
  readonly nav: NavBar;
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly serverError: Locator;
  readonly emailError: Locator;
  readonly passwordError: Locator;

  constructor(private readonly page: Page) {
    this.nav = new NavBar(page);
    this.email = page.getByLabel('Email address');
    // The password label points at a wrapper element that shares its id with the inner input,
    // so the stable data-test hook is used here instead of getByLabel.
    this.password = page.getByTestId('password');
    this.submit = page.getByTestId('login-submit');
    this.serverError = page.getByTestId('login-error');
    this.emailError = page.getByTestId('email-error');
    this.passwordError = page.getByTestId('password-error');
  }

  async goto(): Promise<void> {
    await this.page.goto('/auth/login');
    await this.submit.waitFor();
  }

  async login(email: string, password: string): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }

  /** True when the SPA has stored a bearer token, i.e. the browser session is authenticated. */
  async hasAuthToken(): Promise<boolean> {
    return this.page.evaluate(() => window.localStorage.getItem('auth-token') !== null);
  }
}
