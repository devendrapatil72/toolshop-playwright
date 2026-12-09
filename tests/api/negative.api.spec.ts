import { randomUUID } from 'node:crypto';
import { expect, test } from '@fixtures';
import { buildRegisterPayload, createUser } from '@data/userFactory';
import type { RegisterUserPayload, ValidationErrors } from '../../src/api/types';

test.describe('Negative API cases', () => {
  test('registering with invalid data returns 422 with per-field errors', async ({ api }) => {
    const payload: Partial<RegisterUserPayload> = buildRegisterPayload({ password: 'abc' });
    delete payload.first_name;

    const response = await api.rawRegister(payload);

    expect(response.status()).toBe(422);
    const errors = (await response.json()) as ValidationErrors;
    expect(Object.keys(errors).sort()).toEqual(['first_name', 'password']);
    expect(errors.first_name?.[0]).toMatch(/required/i);
    expect(errors.password?.length).toBeGreaterThan(0);
    expect(errors.password?.join(' ')).toMatch(/8 characters/i);
  });

  test('registering an already used email returns 409 naming the email field', async ({ api }) => {
    const existing = await createUser(api);

    const response = await api.rawRegister(buildRegisterPayload({ email: existing.email }));

    expect(response.status()).toBe(409);
    const errors = (await response.json()) as ValidationErrors;
    expect(errors.email).toEqual(['A customer with this email address already exists.']);
  });

  test('requesting a non-existent product returns 404 with an error message', async ({ api }) => {
    const response = await api.rawProduct(`does-not-exist-${randomUUID()}`);

    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ message: 'Requested item not found' });
  });
});
