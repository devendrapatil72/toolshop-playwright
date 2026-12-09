import { APIRequestContext, APIResponse, expect } from '@playwright/test';
import type {
  Brand,
  CategoryNode,
  Invoice,
  LoginResponse,
  Paginated,
  Product,
  ProductQuery,
  RegisterUserPayload,
  RegisteredUser,
  UserProfile,
} from './types';

/**
 * Thin typed wrapper over Playwright's APIRequestContext.
 *
 * Two flavours of methods:
 *  - raw*  : return the APIResponse untouched, so negative tests can assert status + body.
 *  - others: assert success and return parsed, typed JSON (used for test set-up).
 */
export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  private bearer(token: string): Record<string, string> {
    return { Authorization: `Bearer ${token}` };
  }

  // ---------- Users / auth ----------

  rawRegister(payload: Partial<RegisterUserPayload>): Promise<APIResponse> {
    return this.request.post('/users/register', { data: payload });
  }

  async register(payload: RegisterUserPayload): Promise<RegisteredUser> {
    const response = await this.rawRegister(payload);
    expect(response.status(), `register failed: ${await response.text()}`).toBe(201);
    return (await response.json()) as RegisteredUser;
  }

  rawLogin(email: string, password: string): Promise<APIResponse> {
    return this.request.post('/users/login', { data: { email, password } });
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await this.rawLogin(email, password);
    expect(response.status(), `login failed: ${await response.text()}`).toBe(200);
    return (await response.json()) as LoginResponse;
  }

  rawMe(token?: string): Promise<APIResponse> {
    return this.request.get('/users/me', { headers: token ? this.bearer(token) : {} });
  }

  async me(token: string): Promise<UserProfile> {
    const response = await this.rawMe(token);
    expect(response.status()).toBe(200);
    return (await response.json()) as UserProfile;
  }

  // ---------- Catalogue ----------

  rawProducts(query: ProductQuery | Record<string, string> = {}): Promise<APIResponse> {
    return this.request.get('/products', { params: { ...query } });
  }

  async products(query: ProductQuery | Record<string, string> = {}): Promise<Paginated<Product>> {
    const response = await this.rawProducts(query);
    expect(response.status(), `GET /products failed: ${await response.text()}`).toBe(200);
    return (await response.json()) as Paginated<Product>;
  }

  /** Same endpoint the UI search box uses. */
  async searchProducts(q: string, page = 1): Promise<Paginated<Product>> {
    const response = await this.request.get('/products/search', { params: { q, page } });
    expect(response.status(), `GET /products/search failed: ${await response.text()}`).toBe(200);
    return (await response.json()) as Paginated<Product>;
  }

  rawProduct(id: string): Promise<APIResponse> {
    return this.request.get(`/products/${id}`);
  }

  async product(id: string): Promise<Product> {
    const response = await this.rawProduct(id);
    expect(response.status()).toBe(200);
    return (await response.json()) as Product;
  }

  async categoryTree(): Promise<CategoryNode[]> {
    const response = await this.request.get('/categories/tree');
    expect(response.status()).toBe(200);
    return (await response.json()) as CategoryNode[];
  }

  async brands(): Promise<Brand[]> {
    const response = await this.request.get('/brands');
    expect(response.status()).toBe(200);
    return (await response.json()) as Brand[];
  }

  // ---------- Orders ----------

  rawInvoices(token?: string): Promise<APIResponse> {
    return this.request.get('/invoices', { headers: token ? this.bearer(token) : {} });
  }

  async invoices(token: string): Promise<Paginated<Invoice>> {
    const response = await this.rawInvoices(token);
    expect(response.status()).toBe(200);
    return (await response.json()) as Paginated<Invoice>;
  }
}
