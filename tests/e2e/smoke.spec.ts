import { test, expect } from '@playwright/test';

test('home, template library, and editor save flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Design Studio', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'القوالب' })).toBeVisible();
  await page.getByRole('link', { name: 'القوالب' }).click();
  await expect(page.getByRole('heading', { name: /القوالب/ })).toBeVisible();
  await expect(page.getByText('153', { exact: false }).first()).toBeVisible();

  await page.goto('/');
  await page.getByRole('button', { name: 'تصميم جديد' }).first().click();
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.getByRole('button', { name: 'نص', exact: true }).click();
  await page.getByRole('button', { name: 'إضافة نص' }).click();
  await expect(page.getByRole('textbox', { name: 'نص', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  const projects = await page.evaluate(() => JSON.parse(localStorage.getItem('dsp.projects') || '[]'));
  expect(projects.length).toBe(1);
});

test('card templates provide Arabic RTL, English LTR, and bilingual layouts', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).first().click();
  await page.goto('/templates');
  await page.getByRole('button', { name: 'Cards', exact: true }).click();

  await page.getByRole('button', { name: 'Arabic · RTL', exact: true }).click();
  await expect(page.getByText('ID Card — Studio · Arabic · RTL')).toBeVisible();
  await page.getByRole('button', { name: 'English · LTR', exact: true }).click();
  await expect(page.getByText('ID Card — Studio · English · LTR')).toBeVisible();
  await page.getByRole('button', { name: 'Arabic + English', exact: true }).click();
  await expect(page.getByText('ID Card — Studio · Arabic + English')).toBeVisible();
});

test('English UI switches direction and renders navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).first().click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('link', { name: 'Templates' })).toBeVisible();
});
