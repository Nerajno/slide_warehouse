import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('home page renders with no serious axe violations', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()

  expect(results.violations.filter(v => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
})
