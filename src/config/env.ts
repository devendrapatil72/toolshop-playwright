import 'dotenv/config';

const stripTrailingSlash = (value: string): string => value.replace(/\/+$/, '');

/** Central, typed access to environment-based configuration (with safe public-demo defaults). */
export const env = {
  uiBaseUrl: stripTrailingSlash(process.env.UI_BASE_URL ?? 'https://practicesoftwaretesting.com'),
  apiUrl: stripTrailingSlash(process.env.API_URL ?? 'https://api.practicesoftwaretesting.com'),
  isCI: Boolean(process.env.CI),
} as const;
