import { expect, test } from '@playwright/test'

const DECK_SLUG = 'back-to-basics'

const routes = [
  {
    name: 'home',
    path: '/',
    assertVisible: async (page: import('@playwright/test').Page) => {
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Talks that')
    },
  },
  {
    name: 'browse decks',
    path: '/#decks',
    assertVisible: async (page: import('@playwright/test').Page) => {
      await expect(page.locator('#decks-heading')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Browse Decks' })).toBeVisible()
    },
  },
  {
    name: 'deck viewer',
    path: `/decks/${DECK_SLUG}`,
    assertVisible: async (page: import('@playwright/test').Page) => {
      await expect(page.getByRole('heading', { level: 1, name: 'Back to Basics' })).toBeVisible()
      await expect(page.locator('iframe[title="Back to Basics presentation"]')).toBeVisible()
    },
  },
  {
    name: 'legacy',
    path: '/legacy',
    assertVisible: async (page: import('@playwright/test').Page) => {
      await expect(page.getByRole('heading', { level: 1, name: 'Legacy Presentations' })).toBeVisible()
    },
  },
  {
    name: '404',
    path: '/this-page-does-not-exist',
    expectedStatus: 404,
    assertVisible: async (page: import('@playwright/test').Page) => {
      await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
      await expect(page.getByTestId('error-code')).toHaveText('404')
    },
  },
]

for (const route of routes) {
  test(`${route.name} (${route.path}) renders without unexpected console or page errors`, async ({ page }) => {
    const consoleErrors: string[] = []
    const pageErrors: string[] = []

    page.on('console', (msg) => {
      if (msg.type() !== 'error') return
      const text = msg.text()
      const url = msg.location().url
      if (route.expectedStatus === 404 && text.includes('404') && url.endsWith(route.path)) return
      if (text.includes('404') && url.endsWith('/.netlify/functions/track-deck-view')) return
      consoleErrors.push(`${text} (${url})`)
    })
    page.on('pageerror', (err) => {
      pageErrors.push(String(err))
    })

    const response = await page.goto(route.path)
    if (route.expectedStatus) {
      expect(response?.status()).toBe(route.expectedStatus)
    } else {
      expect(response?.ok()).toBe(true)
    }

    await route.assertVisible(page)
    await page.waitForLoadState('networkidle')

    expect(pageErrors).toEqual([])
    expect(consoleErrors).toEqual([])
  })
}
