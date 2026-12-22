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

test('favicon set and web manifest return 200 with non-empty bodies', async ({ request }) => {
  const assets = [
    { path: '/favicon.ico', contentType: /icon|image|octet-stream/i },
    { path: '/favicon.svg', contentType: /image\/svg\+xml/i },
    { path: '/apple-touch-icon.png', contentType: /image\/png/i },
    { path: '/icon-192.png', contentType: /image\/png/i },
    { path: '/icon-512.png', contentType: /image\/png/i },
    { path: '/site.webmanifest', contentType: /manifest|json/i },
  ]

  for (const asset of assets) {
    const res = await request.get(asset.path)
    expect(res.status(), asset.path).toBe(200)
    const body = await res.body()
    expect(body.byteLength, `${asset.path} body`).toBeGreaterThan(0)
    const type = res.headers()['content-type'] ?? ''
    expect(type, `${asset.path} content-type`).toMatch(asset.contentType)
  }
})

test('hero stats display final values immediately under prefers-reduced-motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto('/')

  const statLinks = page.locator('a.sw-stat-block')
  await expect(statLinks).toHaveCount(4)

  const count = await statLinks.count()
  for (let i = 0; i < count; i++) {
    const link = statLinks.nth(i)
    const label = await link.getAttribute('aria-label')
    const displayed = (await link.locator('.sw-stat-block__number').textContent())?.trim()
    expect(label).toBeTruthy()
    expect(displayed).toBe(label!.split(' ')[0])
  }

  await context.close()
})
