import { expect, test } from '@fixtures';
import { createUser, strongPassword, uniqueEmail } from '@data/userFactory';

test.describe('Login (UI)', () => {
  test('logs in a newly created user and the session is genuinely authenticated', async ({
    page,
    newUser,
    loginPage,
    accountPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(newUser.email, newUser.password);

    await expect(page).toHaveURL(/\/account$/);
    await expect(accountPage.title).toHaveText('My account');
    await expect(loginPage.nav.userMenu).toHaveText(newUser.fullName);
    expect(await loginPage.hasAuthToken()).toBe(true);

    // Proof that the session is real: a protected page opens and shows this user's (empty) data.
    await accountPage.nav.openUserMenuItem('nav-my-invoices');
    await expect(page).toHaveURL(/\/account\/invoices$/);
    await expect(accountPage.title).toHaveText('Invoices');
  });

  interface NegativeCase {
    title: string;
    /** Whether a registered user is needed (only the wrong-password case, so we do not waste data). */
    needsUser: boolean;
    credentials: (user: { email: string }) => { email: string; password: string };
    expectation: { emailError?: string; passwordError?: string; serverError?: string };
  }

  // One fresh user per case and exactly one failed attempt: the API locks an account after 3.
  const negativeCases: NegativeCase[] = [
    {
      title: 'wrong password',
      needsUser: true,
      credentials: (user) => ({ email: user.email, password: strongPassword() }),
      expectation: { serverError: 'Invalid email or password' },
    },
    {
      title: 'unknown email',
      needsUser: false,
      credentials: () => ({ email: uniqueEmail(), password: strongPassword() }),
      expectation: { serverError: 'Invalid email or password' },
    },
    {
      title: 'empty fields',
      needsUser: false,
      credentials: () => ({ email: '', password: '' }),
      expectation: { emailError: 'Email is required', passwordError: 'Password is required' },
    },
    {
      title: 'malformed email',
      needsUser: false,
      credentials: () => ({ email: 'not-an-email', password: strongPassword() }),
      expectation: { emailError: 'Email format is invalid' },
    },
  ];

  for (const negativeCase of negativeCases) {
    test(`rejects login with ${negativeCase.title} and stays unauthenticated`, async ({
      page,
      api,
      loginPage,
    }) => {
      const user = negativeCase.needsUser ? await createUser(api) : { email: uniqueEmail() };
      const { email, password } = negativeCase.credentials(user);

      await loginPage.goto();
      await loginPage.login(email, password);

      const { emailError, passwordError, serverError } = negativeCase.expectation;
      if (emailError) await expect(loginPage.emailError).toHaveText(emailError);
      else await expect(loginPage.emailError).toBeHidden();
      if (passwordError) await expect(loginPage.passwordError).toHaveText(passwordError);
      else await expect(loginPage.passwordError).toBeHidden();
      if (serverError) await expect(loginPage.serverError).toHaveText(serverError);
      else await expect(loginPage.serverError).toBeHidden();

      await expect(page).toHaveURL(/\/auth\/login$/);
      await expect(loginPage.nav.signInLink).toBeVisible();
      await expect(loginPage.nav.userMenu).toBeHidden();
      expect(await loginPage.hasAuthToken()).toBe(false);
    });
  }
});
