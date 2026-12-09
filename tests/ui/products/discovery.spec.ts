import { expect, test } from '@fixtures';

test.describe('Product filtering and search (UI vs API)', () => {
  test('category filter shows exactly the products the API returns for that category', async ({
    productsPage,
    api,
    catalog,
  }) => {
    const { category } = await catalog.categoryWithProducts();

    await productsPage.goto();
    await productsPage.filterByCategory(category.id);

    const apiResult = await api.products({ by_category: category.id });
    const uiNames = await productsPage.visibleNames();

    await expect(productsPage.categoryCheckbox(category.id)).toBeChecked();
    // API business rule: nothing outside the requested category is returned.
    for (const product of apiResult.data) {
      expect(product.category.id, `${product.name} belongs to another category`).toBe(category.id);
    }
    // UI == API: same number of cards (one page) and the same products.
    expect(uiNames).toHaveLength(Math.min(apiResult.total, apiResult.per_page));
    expect([...uiNames].sort()).toEqual(apiResult.data.map((p) => p.name).sort());
  });

  test('keyword search shows only matching products and agrees with the API', async ({
    productsPage,
    api,
    catalog,
  }) => {
    const keyword = await catalog.searchKeyword();

    await productsPage.goto();
    await productsPage.search(keyword);

    const apiResult = await api.searchProducts(keyword);
    const uiNames = await productsPage.visibleNames();

    await expect(productsPage.searchCaption).toContainText(keyword);
    const expectedCount =
      apiResult.total === 1
        ? `1 product found for '${keyword}'`
        : `${apiResult.total} products found for '${keyword}'`;
    await expect(productsPage.searchResultCount).toHaveText(expectedCount);

    expect(uiNames.length).toBeGreaterThan(0);
    for (const name of uiNames) {
      expect(name.toLowerCase(), `"${name}" does not match "${keyword}"`).toContain(
        keyword.toLowerCase(),
      );
    }
    expect(uiNames).toHaveLength(Math.min(apiResult.total, apiResult.per_page));
    expect([...uiNames].sort()).toEqual(apiResult.data.map((p) => p.name).sort());
  });
});
