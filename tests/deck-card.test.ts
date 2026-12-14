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
    expect((await mount(true)).find('article').classes()).toContain('sm:flex-row')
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

  it('no card or share source calls prompt(); home renders DeckCard', () => {
    for (const p of ['components/ShareButton.vue', 'components/DeckCard.vue', 'components/DecksSection.vue', 'composables/useCopyLink.ts']) {
      expect(src(p)).not.toContain('prompt(')
    }
    const home = src('components/DecksSection.vue')
    expect(home).toContain('<DeckCard')
    expect(home).not.toContain('<article')
  })
})
