import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import DeckCard from '../components/DeckCard.vue'
import type { DeckFrontmatter } from '../types'

const deck = {
  id: 'people-skills',
  title: 'People Skills Are Technical Skills',
  description: 'Why soft skills are hard.',
  tags: ['career'],
  slideCount: 41,
  durationMinutes: 45,
  currentVersion: 1,
  versions: [],
} as unknown as DeckFrontmatter

// NuxtLink is stubbed (tests/setup.ts); render its slot so the title shows.
const mount = (row = false) =>
  mountSuspended(DeckCard, { props: { deck, row }, global: { renderStubDefaultSlot: true } })

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8')

function mockClipboard(writeText: () => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(writeText) }, configurable: true })
  return navigator.clipboard.writeText as ReturnType<typeof vi.fn>
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('#104 the title is the card link', () => {
  it('renders the title as the one link to /decks/<id>, inside the h3', async () => {
    const w = await mount()
    const link = w.find('h3 nuxt-link-stub')
    expect(link.attributes('to')).toBe('/decks/people-skills')
    expect(link.classes()).toContain('sw-deck-card__link')
    expect(link.text()).toBe(deck.title)
    // One deck link per card: "Open deck" is a decorative span, not a second stop.
    expect(w.findAll('[to^="/decks/"]')).toHaveLength(1)
    const cta = w.find('.sw-deck-card__cta')
    expect(cta.element.tagName).toBe('SPAN')
    expect(cta.attributes('aria-hidden')).toBe('true')
  })

  it('raises the copy control and description above the stretched link', async () => {
    const w = await mount()
    expect(w.find('button').element.closest('.z-raised')).not.toBeNull()
    expect(w.find('.sw-deck-card__description').classes()).toContain('z-raised')
  })

  it('stretches the link with ::after and rings the whole card on focus', () => {
    const css = src('assets/css/component.css')
    expect(css).toMatch(/\.sw-deck-card__link::after\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0/)
    expect(css).toMatch(/\.sw-deck-card__link:focus-visible::after\s*\{[^}]*outline:\s*3px solid var\(--sw-focus-ring\)/)
    expect(css).toMatch(/\.sw-deck-card__meta > span\s*\{[^}]*whitespace-nowrap/)
  })

  it('row layout is the home list row', async () => {
    const w = await mount(true)
    expect(w.find('article').classes()).toContain('sm:flex-row')
    expect(w.find('[aria-hidden="true"][data-variant]').exists()).toBe(false)
  })

  it('grid card renders decorative SlidePreview defaulting to tint; spotlight uses solid and line', async () => {
    const w = await mount(false)
    const preview = w.find('[aria-hidden="true"][data-variant]')
    expect(preview.exists()).toBe(true)
    expect(preview.attributes('data-variant')).toBe('tint')
    expect(preview.attributes('aria-hidden')).toBe('true')
    expect(w.find('article').classes()).toContain('h-full')

    const spotlightDeck = {
      ...deck,
      featured: true,
      preview: { variant: 'ink', line: 'Lead subtitle' },
    } as unknown as DeckFrontmatter
    const sw = await mountSuspended(DeckCard, {
      props: { deck: spotlightDeck, spotlight: true },
      global: { renderStubDefaultSlot: true },
    })
    const sp = sw.find('[data-spotlight] [aria-hidden="true"][data-variant]')
    expect(sp.exists()).toBe(true)
    expect(sp.attributes('data-variant')).toBe('solid')
    expect(sp.text()).toContain('Lead subtitle')
  })
})

describe('#105 one copy-link control', () => {
  it('names the copy button after the deck and has a polite live region', async () => {
    const w = await mount()
    expect(w.find('button').attributes('aria-label')).toBe(`Copy link to ${deck.title}`)
    expect(w.find('button svg').exists()).toBe(true)
    const status = w.find('[role="status"]')
    expect(status.attributes('aria-live')).toBe('polite')
    expect(status.text()).toBe('')
  })

  it('copies the absolute URL and announces "Link copied"', async () => {
    const write = mockClipboard(async () => {})
    const w = await mount()
    await w.find('button').trigger('click')
    await flushPromises()
    expect(write).toHaveBeenCalledWith(`${window.location.origin}/decks/people-skills`)
    expect(w.find('[role="status"]').text()).toBe('Link copied')
  })

  it('on clipboard rejection shows the URL inline, never prompt()', async () => {
    mockClipboard(async () => { throw new Error('denied') })
    const prompt = vi.fn()
    vi.stubGlobal('prompt', prompt)
    const w = await mount()
    await w.find('button').trigger('click')
    await flushPromises()
    expect(prompt).not.toHaveBeenCalled()
    const field = w.find('input[readonly]')
    expect((field.element as HTMLInputElement).value).toBe(`${window.location.origin}/decks/people-skills`)
    expect(w.find('[role="status"]').text()).toBe('')
  })

  it('keeps the fallback open while focus stays inside, closes when it leaves or on Esc', async () => {
    mockClipboard(async () => { throw new Error('denied') })
    const w = await mount()
    const btn = w.find('button')
    await btn.trigger('click')
    await flushPromises()
    const field = () => w.find('input[readonly]')
    const outside = document.createElement('a')

    // Focus moves from the field back to the button: still inside, stays open.
    await field().trigger('focusout', { relatedTarget: btn.element })
    expect(field().exists()).toBe(true)
    // Plain blur with no new target (window switch): stays open.
    await field().trigger('focusout', { relatedTarget: null })
    expect(field().exists()).toBe(true)
    // Focus leaves the control entirely: closes.
    await field().trigger('focusout', { relatedTarget: outside })
    expect(field().exists()).toBe(false)

    // Reopen, then Esc closes.
    await btn.trigger('click')
    await flushPromises()
    await field().trigger('keydown', { key: 'Escape' })
    expect(field().exists()).toBe(false)

    // Reopen, then a click outside closes; a click inside does not.
    await btn.trigger('click')
    await flushPromises()
    field().element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(field().exists()).toBe(true)
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(field().exists()).toBe(false)
  })

  it('no card or share source calls prompt(); home renders DeckCard', () => {
    for (const p of ['components/ShareButton.vue', 'components/DeckCard.vue', 'components/DecksSection.vue', 'composables/useCopyLink.ts']) {
      expect(src(p)).not.toContain('prompt(')
    }
    const home = src('components/DecksSection.vue')
    expect(home).toContain('<DeckCard')
    expect(home).not.toContain('<article')
  })
})
