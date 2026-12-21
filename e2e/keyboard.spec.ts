import { expect, test } from '@playwright/test'

const DECK_SLUG = 'back-to-basics'

test('skip link receives first Tab focus and activates jump to main content', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.keyboard.press('Tab')
  const skipLink = page.getByRole('link', { name: 'Skip to main content' })
  await expect(skipLink).toBeFocused()
  await expect(skipLink).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#main-content$/)
  const mainFocusedOrTargeted = await page.evaluate(() => {
    const main = document.getElementById('main-content')
    return !!main && (document.activeElement === main || main.matches(':target'))
  })
  expect(mainFocusedOrTargeted).toBe(true)
})

test('breadcrumb link shows visible focus ring on deck page', async ({ page }) => {
  await page.goto(`/decks/${DECK_SLUG}`)
  const breadcrumbLink = page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Home' })
  await expect(breadcrumbLink).toBeVisible()

  // Drive focus via keyboard so :focus-visible matches.
  let focused = false
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab')
    if (await breadcrumbLink.evaluate(el => el === document.activeElement)) {
      focused = true
      break
    }
  }
  expect(focused).toBe(true)

  const ring = await breadcrumbLink.evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
      boxShadow: style.boxShadow,
    }
  })

  const hasOutline = ring.outlineStyle !== 'none' && ring.outlineWidth > 0
  const hasShadowRing = ring.boxShadow !== 'none' && ring.boxShadow.length > 0
  expect(hasOutline || hasShadowRing).toBe(true)
})

test('deck iframe is reachable by keyboard Tab', async ({ page }) => {
  await page.goto(`/decks/${DECK_SLUG}`)
  const iframe = page.locator('iframe[title="Back to Basics presentation"]')
  await expect(iframe).toBeVisible()

  let reachedIframe = false
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab')
    const isIframeFocused = await page.evaluate(() => document.activeElement?.tagName === 'IFRAME')
    if (isIframeFocused) {
      reachedIframe = true
      break
    }
  }

  expect(reachedIframe).toBe(true)
})
