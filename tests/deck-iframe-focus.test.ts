import { describe, it, expect, vi } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import DeckPage from '../pages/decks/[id].vue'

// nuxt-og-image is off in the test env (no SSR), so its auto-import is missing.
vi.hoisted(() => vi.stubGlobal('defineOgImage', () => {}))

const row = vi.hoisted(() => ({
  id: 'decks/decks/test.md', stem: 'decks/test', path: '/decks/test', title: 'Test Deck', tags: [],
  revealBasePath: '/reveals/test', currentVersion: 1,
  versions: [{ version: 1, label: 'Original', date: '2025-01-01', revealFile: 'v1.html' }],
}))
mockNuxtImport('queryCollection', () => () => {
  const q = { select: () => q, where: () => q, all: async () => [row], first: async () => row }
  return q
})

// #106: focus inside the sandboxed iframe showed nothing on the page. The
// wrapper draws the standard 3px ring on an ::after overlay above the iframe,
// only while focus is within it. Painting is verified in a browser.
describe('#106 deck viewer focus ring', () => {
  it('the iframe wrapper shows an inset 3px focus ring above the iframe only while focus is within', async () => {
    const wrapper = await mountSuspended(DeckPage, { route: '/decks/test' })
    const cls = wrapper.find('iframe').element.parentElement!.classList

    // Overlay sits above the iframe and never eats clicks.
    for (const c of ['relative', 'after:absolute', 'after:inset-0', 'after:z-10', 'after:pointer-events-none'])
      expect(cls).toContain(c)

    // Ring only under :focus-within, using the shared token.
    for (const c of ['focus-within:after:ring-[3px]', 'focus-within:after:ring-inset', 'focus-within:after:ring-[var(--sw-focus-ring)]'])
      expect(cls).toContain(c)

    // No unconditional ring.
    expect([...cls].filter(c => /(^|:)ring/.test(c) && !c.startsWith('focus-within:'))).toEqual([])
  })
})
