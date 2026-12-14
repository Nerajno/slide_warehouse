import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'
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

// Issue 106: focus inside the sandboxed iframe showed nothing on the page. A
// real Tab into the frame doesn't set :focus-within in Chromium, so the page
// tracks it from window blur + activeElement and sets data-focused. The ring is
// a two-tone inset shadow on an ::after overlay above the iframe. Painting is
// verified in a browser.
const RING = 'after:shadow-[inset_0_0_0_3px_var(--sw-focus-ring),inset_0_0_0_5px_var(--sw-bg)]'
const tick = () => new Promise(r => setTimeout(r, 0))

describe('deck viewer focus ring (issue 106)', () => {
  it('the overlay sits above the iframe and rings only when focused', async () => {
    const wrapper = await mountSuspended(DeckPage, { route: '/decks/test' })
    const cls = wrapper.find('iframe').element.parentElement!.classList

    for (const c of ['relative', 'after:absolute', 'after:inset-0', 'after:z-10', 'after:pointer-events-none'])
      expect(cls).toContain(c)
    // Script-driven state first, :focus-within as a fallback. Same two-tone ring.
    expect(cls).toContain(`data-[focused]:${RING}`)
    expect(cls).toContain(`focus-within:${RING}`)
    // Nothing unconditional.
    expect([...cls].filter(c => /(^|:)(ring|shadow)/.test(c) && !/^(data-\[focused\]|focus-within):/.test(c))).toEqual([])
  })

  it('sets data-focused when the page loses focus to the iframe, clears it when focus returns', async () => {
    const wrapper = await mountSuspended(DeckPage, { route: '/decks/test' })
    const iframe = wrapper.find('iframe')
    const box = () => iframe.element.parentElement!
    expect(box().hasAttribute('data-focused')).toBe(false)

    const active = vi.spyOn(document, 'activeElement', 'get').mockReturnValue(iframe.element)
    window.dispatchEvent(new Event('blur'))
    await tick(); await nextTick()
    expect(box().hasAttribute('data-focused')).toBe(true)

    active.mockReturnValue(document.body)
    window.dispatchEvent(new Event('focus'))
    await nextTick()
    expect(box().hasAttribute('data-focused')).toBe(false)

    // Blurring to something other than the frame doesn't set it.
    window.dispatchEvent(new Event('blur'))
    await tick(); await nextTick()
    expect(box().hasAttribute('data-focused')).toBe(false)

    // Iframe blur also clears it.
    active.mockReturnValue(iframe.element)
    window.dispatchEvent(new Event('blur'))
    await tick(); await nextTick()
    expect(box().hasAttribute('data-focused')).toBe(true)
    await iframe.trigger('blur')
    expect(box().hasAttribute('data-focused')).toBe(false)

    // Focus moving to another page element clears it.
    window.dispatchEvent(new Event('blur'))
    await tick(); await nextTick()
    document.body.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await nextTick()
    expect(box().hasAttribute('data-focused')).toBe(false)
    active.mockRestore()
  })
})
