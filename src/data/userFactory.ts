import { randomBytes, randomUUID } from 'node:crypto';
import type { Address, RegisterUserPayload, TestUser } from '../api/types';
import type { ApiClient } from '../api/ApiClient';

/**
 * The API enforces: min 8 chars, upper + lower case, digit, symbol, and "not in a known breach".
 * Random hex guarantees the last rule; the fixed pieces guarantee the others.
 */
export function strongPassword(): string {
  return `Pw!${randomBytes(6).toString('hex')}Aa9#`;
}

export function uniqueEmail(): string {
  return `qa.${randomUUID()}@example.test`;
}

const defaultAddress: Address = {
  street: 'Test Street',
  house_number: '10',
  city: 'Springfield',
  state: 'IL',
  country: 'US',
  postal_code: '12345',
};

/** Builds a valid, unique registration payload. Every call returns a brand-new identity. */
export function buildRegisterPayload(
  overrides: Partial<RegisterUserPayload> = {},
): RegisterUserPayload {
  const suffix = randomBytes(3).toString('hex');
  return {
    first_name: 'Test',
    last_name: `User${suffix}`,
    dob: '1990-01-15',
    phone: '0612345678',
    email: uniqueEmail(),
    password: strongPassword(),
    address: { ...defaultAddress },
    ...overrides,
  };
}

/** Registers a fresh user through the API and returns it together with its clear-text password. */
export async function createUser(
  api: ApiClient,
  overrides: Partial<RegisterUserPayload> = {},
): Promise<TestUser> {
  const payload = buildRegisterPayload(overrides);
  const registered = await api.register(payload);
  return {
    id: registered.id,
    firstName: payload.first_name,
    lastName: payload.last_name,
    fullName: `${payload.first_name} ${payload.last_name}`,
    email: payload.email,
    password: payload.password,
    address: payload.address,
  };
}
