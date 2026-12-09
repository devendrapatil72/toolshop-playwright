import { expect, test } from '@fixtures';
import { createUser, strongPassword, uniqueEmail } from '@data/userFactory';

test.describe('Authentication API', () => {
  test('valid login returns a bearer token that works on a protected endpoint', async ({ api }) => {
    const user = await createUser(api);

    const response = await api.rawLogin(user.email, user.password);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.token_type).toBe('bearer');
    expect(body.expires_in).toBeGreaterThan(0);
    // A JWT is three base64url segments separated by dots.
    expect(body.access_token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);

    const me = await api.rawMe(body.access_token);
    expect(me.status()).toBe(200);
    expect(await me.json()).toMatchObject({
      id: user.id,
      email: user.email,
      first_name: user.firstName,
      last_name: user.lastName,
    });
  });

  test('invalid credentials are rejected with 401 and an error body', async ({ api }) => {
    const user = await createUser(api);

    await test.step('wrong password for an existing user', async () => {
      const response = await api.rawLogin(user.email, strongPassword());
      expect(response.status()).toBe(401);
      expect(await response.json()).toEqual({ error: 'Unauthorized' });
    });

    await test.step('unknown email', async () => {
      const response = await api.rawLogin(uniqueEmail(), strongPassword());
      expect(response.status()).toBe(401);
      expect(await response.json()).toEqual({ error: 'Unauthorized' });
    });
  });

  test('protected endpoints reject missing and invalid tokens', async ({ api }) => {
    await test.step('GET /users/me without a token', async () => {
      expect((await api.rawMe()).status()).toBe(401);
    });
    await test.step('GET /users/me with a malformed token', async () => {
      expect((await api.rawMe('not.a.token')).status()).toBe(401);
    });
    await test.step('GET /invoices without a token', async () => {
      expect((await api.rawInvoices()).status()).toBe(401);
    });
  });
});
