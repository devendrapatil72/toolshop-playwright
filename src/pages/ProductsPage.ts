import type { Locator, Page, Request, Response } from '@playwright/test';
import { env } from '../config/env';
import { parseMoney } from '../utils/format';

export type SortOption = 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc';

/**
 * Flattens the parameters the SPA sent for a products request into one string map. The SPA uses a
 * custom QUERY method, so parameters may be in the URL query string, a JSON body, or both.
 */
export function productRequestParams(request: Request): Record<string, string> {
  const params: Record<string, string> = Object.fromEntries(new URL(request.url()).searchParams);
  let body: unknown = null;
  try {
    body = request.postDataJSON();
  } catch {
    // Body is absent or not JSON: the URL parameters are all there is.
  }
  if (body && typeof body === 'object') {
    for (const [key, value] of Object.entries(body)) {
      if (value === null || value === undefined) continue;
      params[key] = Array.isArray(value)
        ? value.join(',')
        : typeof value === 'object'
          ? JSON.stringify(value)
          : String(value);
    }
  }
  return params;
}

/** Home page: product grid with sorting, category filters and keyword search. */
export class ProductsPage {
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly sortSelect: Locator;
  readonly searchInput: Locator;
  readonly searchSubmit: Locator;
  readonly searchCaption: Locator;
  readonly searchResultCount: Locator;
  readonly noResults: Locator;

  constructor(private readonly page: Page) {
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
    this.sortSelect = page.getByTestId('sort');
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
    this.searchCaption = page.getByTestId('search-caption');
    this.searchResultCount = page.getByTestId('search-result-count');
    this.noResults = page.getByTestId('no-results');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
    await this.productNames.first().waitFor();
  }

  /**
   * The SPA fetches products with a custom HTTP method (QUERY) and a JSON body, so the response is
   * matched on path + origin only. OPTIONS (CORS pre-flight) is excluded.
   */
  private productsResponse(path: '/products' | '/products/search'): Promise<Response> {
    const apiOrigin = new URL(env.apiUrl).origin;
    return this.page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        url.origin === apiOrigin &&
        url.pathname === path &&
        response.request().method() !== 'OPTIONS' &&
        response.ok()
      );
    });
  }

  /** Returns the products response the SPA received, so callers can inspect the request it made. */
  async sortBy(option: SortOption): Promise<Response> {
    const refreshed = this.productsResponse('/products');
    await this.sortSelect.selectOption(option);
    const response = await refreshed;
    // The grid container carries a data-test state marker; it flips to "sorting_completed" only
    // after the new results have been rendered.
    await this.page.getByTestId('sorting_completed').waitFor();
    return response;
  }

  categoryCheckbox(categoryId: string): Locator {
    return this.page.getByTestId(`category-${categoryId}`);
  }

  async filterByCategory(categoryId: string): Promise<void> {
    const refreshed = this.productsResponse('/products');
    await this.categoryCheckbox(categoryId).check();
    await refreshed;
    await this.page.getByTestId('filter_completed').waitFor();
  }

  async search(term: string): Promise<void> {
    const refreshed = this.productsResponse('/products/search');
    await this.searchInput.fill(term);
    await this.searchSubmit.click();
    await refreshed;
    await this.page.getByTestId('search_completed').waitFor();
  }

  async visibleNames(): Promise<string[]> {
    const names = await this.productNames.allTextContents();
    return names.map((name) => name.trim());
  }

  async visiblePrices(): Promise<number[]> {
    const prices = await this.productPrices.allTextContents();
    return prices.map(parseMoney);
  }

  async openProduct(name: string): Promise<void> {
    await this.productNames.getByText(name, { exact: true }).click();
  }
}
