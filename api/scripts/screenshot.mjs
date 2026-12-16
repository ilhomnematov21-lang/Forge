import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = process.env.GRAFANA_URL ?? 'http://127.0.0.1:3000';
const folder = process.env.EVIDENCE_DIR ?? 'evidence';
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ headless: true,
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  args: JSON.parse(process.env.CHROMIUM_ARGS ?? '[]'),
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  await page.goto(base + '/login');
  await page.getByLabel('Email or username').fill('admin');
  await page.getByLabel('Password', { exact: true }).fill(process.env.GRAFANA_PASSWORD);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.waitForURL(url => !url.pathname.endsWith('/login'));
  if (page.url().includes('password')) await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.goto(base + '/d/forge-overview/forge-api-overview?from=now-5m&to=now&kiosk');
  await page.getByText('HTTP 5xx per second', { exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelectorAll('canvas').length >= 4);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: `${folder}/grafana.png`, fullPage: true });
} finally { await browser.close(); }
