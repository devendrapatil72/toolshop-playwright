import type { ApiClient } from '../api/ApiClient';
import type { CategoryNode, Product } from '../api/types';

const MAX_PAGES_TO_SCAN = 5;

/**
 * Picks test data from the live catalogue at run time, so no product id, price or count is ever
 * hard-coded (the public demo data is reset periodically).
 */
export class Catalog {
  constructor(private readonly api: ApiClient) {}

  /**
   * Products that are safe for exact price arithmetic: in stock, not a rental (rentals trigger a
   * 15% mixed-cart discount) and not eco-friendly (eco carts can trigger a 5% discount).
   */
  async purchasableProducts(count: number): Promise<Product[]> {
    const found: Product[] = [];
    for (let page = 1; page <= MAX_PAGES_TO_SCAN && found.length < count; page++) {
      const result = await this.api.products({ page });
      for (const product of result.data) {
        if (product.in_stock && !product.is_rental && !product.is_eco_friendly) {
          found.push(product);
        }
      }
      if (page >= result.last_page) break;
    }
    if (found.length < count) {
      throw new Error(`Catalogue only offers ${found.length} purchasable products, need ${count}.`);
    }
    return found.slice(0, count);
  }

  /** First leaf category that contains at least `minProducts` products. */
  async categoryWithProducts(minProducts = 1): Promise<{ category: CategoryNode; total: number }> {
    const tree = await this.api.categoryTree();
    const leaves = tree.flatMap((node) =>
      node.sub_categories.length ? node.sub_categories : [node],
    );
    for (const category of leaves) {
      const result = await this.api.products({ by_category: category.id });
      if (result.total >= minProducts) return { category, total: result.total };
    }
    throw new Error(`No category with at least ${minProducts} product(s) was found.`);
  }

  /** A search keyword (>= 3 characters, as the UI requires) taken from a real product name. */
  async searchKeyword(): Promise<string> {
    const { data } = await this.api.products({ page: 1 });
    for (const product of data) {
      const word = product.name.split(/\s+/).find((w) => /^[A-Za-z]{4,}$/.test(w));
      if (word) return word;
    }
    throw new Error('Could not derive a search keyword from the catalogue.');
  }

  /** Any single in-stock, non-rental product. */
  async anyProduct(): Promise<Product> {
    const [product] = await this.purchasableProducts(1);
    return product as Product;
  }
}
