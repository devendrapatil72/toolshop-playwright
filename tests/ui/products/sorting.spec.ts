import { expect, test } from '@fixtures';
import { productRequestParams, type SortOption } from '@pages/ProductsPage';
import { compareNames } from '@utils/format';

interface SortCase {
  title: string;
  option: SortOption;
  /** Returns the expected order of the extracted UI values. */
  expectSorted: (names: string[], prices: number[]) => void;
}

const sortCases: SortCase[] = [
  {
    title: 'price low to high',
    option: 'price,asc',
    expectSorted: (_names, prices) => expect(prices).toEqual([...prices].sort((a, b) => a - b)),
  },
  {
    title: 'price high to low',
    option: 'price,desc',
    expectSorted: (_names, prices) => expect(prices).toEqual([...prices].sort((a, b) => b - a)),
  },
  {
    title: 'name A to Z',
    option: 'name,asc',
    expectSorted: (names) => expect(names).toEqual([...names].sort(compareNames)),
  },
];

test.describe('Product sorting (UI)', () => {
  for (const sortCase of sortCases) {
    test(`sorts the whole visible list by ${sortCase.title}`, async ({
      productsPage,
      api,
    }, testInfo) => {
      await productsPage.goto();
      const uiResponse = await productsPage.sortBy(sortCase.option);

      const names = await productsPage.visibleNames();
      const prices = await productsPage.visiblePrices();
      expect(names.length, 'need several products to prove an ordering').toBeGreaterThan(2);
      expect(prices).toHaveLength(names.length);

      // Every visible item is checked against a sorted copy, not just the first one.
      sortCase.expectSorted(names, prices);

      // The UI sends more than the sort order (e.g. the default price-range slider and the page), so
      // the API is queried with the parameters the UI actually sent: same filters, sort and page.
      const uiRequest = uiResponse.request();
      const uiParams = productRequestParams(uiRequest);
      await testInfo.attach('ui-products-request', {
        contentType: 'application/json',
        body: JSON.stringify(
          {
            method: uiRequest.method(),
            url: uiRequest.url(),
            payload: uiRequest.postData(),
            params: uiParams,
            responseStatus: uiResponse.status(),
          },
          null,
          2,
        ),
      });

      const apiPage = await api.products(uiParams);
      expect([...names].sort()).toEqual(apiPage.data.map((product) => product.name).sort());
    });
  }
});
