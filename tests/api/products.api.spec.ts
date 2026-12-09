import { expect, test } from '@fixtures';
import type { Product } from '../../src/api/types';
import { compareNames } from '@utils/format';

const names = (products: Product[]): string[] => products.map((p) => p.name);
const prices = (products: Product[]): number[] => products.map((p) => p.price);

test.describe('Products API', () => {
  test('listing has the documented structure and valid business data', async ({ api }) => {
    const response = await api.rawProducts();
    expect(response.status()).toBe(200);
    const page = await response.json();

    expect(page.current_page).toBe(1);
    expect(page.per_page).toBeGreaterThan(0);
    expect(page.total).toBeGreaterThanOrEqual(page.data.length);
    expect(page.data.length).toBeGreaterThan(0);
    expect(page.data.length).toBeLessThanOrEqual(page.per_page);

    for (const product of page.data as Product[]) {
      expect(product.id, 'id').toEqual(expect.any(String));
      expect(product.name.trim(), `name of ${product.id}`).not.toBe('');
      expect(product.price, `price of ${product.name}`).toBeGreaterThan(0);
      expect(typeof product.in_stock).toBe('boolean');
      expect(product.category.id).toEqual(expect.any(String));
      expect(product.brand.id).toEqual(expect.any(String));
      // The default listing excludes rentals (the UI relies on this).
      expect(product.is_rental, `${product.name} is a rental`).toBe(false);
    }
  });

  test('sorting by price and name returns a genuinely ordered list', async ({ api }) => {
    await test.step('price ascending', async () => {
      const { data } = await api.products({ sort: 'price,asc' });
      expect(prices(data)).toEqual([...prices(data)].sort((a, b) => a - b));
    });
    await test.step('price descending', async () => {
      const { data } = await api.products({ sort: 'price,desc' });
      expect(prices(data)).toEqual([...prices(data)].sort((a, b) => b - a));
    });
    await test.step('name ascending', async () => {
      const { data } = await api.products({ sort: 'name,asc' });
      expect(names(data)).toEqual([...names(data)].sort(compareNames));
    });
    await test.step('name descending', async () => {
      const { data } = await api.products({ sort: 'name,desc' });
      expect(names(data)).toEqual([...names(data)].sort((a, b) => compareNames(b, a)));
    });
  });

  test('filtering by category, brand, price range and keyword only returns matches', async ({
    api,
    catalog,
  }) => {
    await test.step('by category', async () => {
      const { category } = await catalog.categoryWithProducts();
      const { data, total } = await api.products({ by_category: category.id });
      expect(total).toBeGreaterThan(0);
      for (const product of data) expect(product.category.id).toBe(category.id);
    });

    await test.step('by brand', async () => {
      const brands = await api.brands();
      expect(brands.length).toBeGreaterThan(0);
      let checked = false;
      for (const brand of brands) {
        const { data } = await api.products({ by_brand: brand.id });
        if (data.length === 0) continue;
        for (const product of data) expect(product.brand.id).toBe(brand.id);
        checked = true;
        break;
      }
      expect(checked, 'no brand with products was found').toBe(true);
    });

    await test.step('by price range', async () => {
      const { data: sample } = await api.products({ sort: 'price,asc' });
      const low = Math.min(...prices(sample));
      const high = low + (Math.max(...prices(sample)) - low) / 2;
      const { data } = await api.products({ between: `price,${low},${high}` });
      expect(data.length).toBeGreaterThan(0);
      for (const product of data) {
        expect(product.price).toBeGreaterThanOrEqual(low);
        expect(product.price).toBeLessThanOrEqual(high);
      }
    });

    await test.step('by keyword search', async () => {
      const keyword = await catalog.searchKeyword();
      const { data, total } = await api.searchProducts(keyword);
      expect(total).toBeGreaterThan(0);
      for (const product of data) {
        expect(product.name.toLowerCase()).toContain(keyword.toLowerCase());
      }
    });
  });

  test('pagination returns distinct, consistent pages', async ({ api }) => {
    const first = await api.products({ page: 1 });
    expect(first.last_page, 'catalogue should span several pages').toBeGreaterThan(1);

    const second = await api.products({ page: 2 });
    expect(second.current_page).toBe(2);
    expect(second.total).toBe(first.total);
    expect(second.per_page).toBe(first.per_page);

    const firstIds = new Set(first.data.map((p) => p.id));
    for (const product of second.data) {
      expect(firstIds.has(product.id), `${product.name} appears on both pages`).toBe(false);
    }
  });
});
