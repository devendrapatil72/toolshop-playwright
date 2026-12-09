import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules/**', 'playwright-report/**', 'test-results/**'] },
  ...tseslint.configs.recommended,
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='waitForTimeout']",
          message:
            'Hard waits are forbidden. Use web-first assertions, waitForResponse or expect.poll.',
        },
        {
          selector: "CallExpression[callee.name='setTimeout']",
          message: 'Arbitrary sleeps are forbidden.',
        },
        {
          selector: "Property[key.name='force'][value.value=true]",
          message: 'Do not use force: true; fix the underlying actionability problem.',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
);
