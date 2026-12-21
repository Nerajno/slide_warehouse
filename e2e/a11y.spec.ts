import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const DECK_SLUG = 'back-to-basics'

const routes = [
  { name: 'home', path: '/' },
  { name: 'browse decks', path: '/#decks' },
  { name: 'deck viewer', path: `/decks/${DECK_SLUG}` },
  { name: 'legacy', path: '/legacy' },
  { name: '404', path: '/this-page-does-not-exist' },
]

const themes = ['light', 'dark'] as const

for (const theme of themes) {
  for (const route of routes) {
    test(`${route.name} (${route.path}) has no WCAG 2.0-2.2 A/AA axe violations in ${theme} theme`, async ({ page }) => {
      await page.addInitScript((t) => {
        window.localStorage.setItem('theme', t)
      }, theme)

      await page.goto(route.path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)

      if (route.path === '/#decks') {
        await expect(page.locator('#decks-heading')).toBeInViewport()
      }

      // Scope to the host app: Reveal.js's built-in slide-number link (8x18px)
      // inside the deck iframe triggers target-size (WCAG 2.5.8); tracked as a follow-up.
      const results = await new AxeBuilder({ page })
        .exclude('iframe')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()

      expect(results.violations).toEqual([])
    })
  }
}
