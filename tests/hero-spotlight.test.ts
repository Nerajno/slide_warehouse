import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import HeroSection from '../components/HeroSection.vue'
import DecksSection from '../components/DecksSection.vue'

const mockState = vi.hoisted(() => ({
  decks: [] as Array<Record<string, unknown>>,
  speaker: {
    name: 'Nerando Johnson',
    stats: { totalTalks: 12, conferencesCount: 9, since: 2019 },
  },
  history: [{ year: 2025 }, { year: 2026 }],
}))

mockNuxtImport('queryCollection', () => (name: string) => {
  const q = {
    select: () => q,
    where: () => q,
    all: async () => (name === 'history' ? mockState.history : mockState.decks),
    first: async () => (name === 'speaker' ? mockState.speaker : mockState.decks[0]),
  }
  return q
})

describe('#146 HeroSection linked stats & stage figure', () => {
  beforeEach(() => {
    mockState.decks = [
      { id: 'decks/decks/alpha.md', stem: 'decks/alpha', title: 'Alpha Talk', description: 'First', tags: ['vue'], slideCount: 25, durationMinutes: 30, createdAt: '2026-01-01', displayedStatus: true },
      { id: 'decks/decks/beta.md', stem: 'decks/beta', title: 'Beta Talk', description: 'Second', tags: ['career'], slideCount: 35, durationMinutes: 45, createdAt: '2026-03-01', displayedStatus: true },
    ]
  })

  it('links each stat to its section with the final accessible name', async () => {
    const wrapper = await mountSuspended(HeroSection)
    const links = wrapper.findAll('a.sw-stat-block')
    expect(links).toHaveLength(4)
    expect(links.map(l => [l.attributes('href'), l.attributes('aria-label')])).toEqual([
      ['#decks', '2 Decks'],
      ['#decks', '60 Slides'],
      ['#history', '12 Deliveries'],
      ['#history', '9 Conferences'],
    ])
  })

  it('renders stage figure with caption years derived from data and removes Most recent card', async () => {
    const wrapper = await mountSuspended(HeroSection)
    const figure = wrapper.find('figure')
    expect(figure.exists()).toBe(true)
    expect(figure.find('figcaption').text()).toContain('Nerando Johnson')
    expect(figure.find('figcaption').text()).toContain('On Stage')
    expect(figure.find('figcaption').text()).toContain('2019–2026')
    const img = figure.find('img')
    expect(img.attributes('fetchpriority')).toBe('high')
    expect(img.attributes('width')).toBe('800')
    expect(img.attributes('height')).toBe('600')
    expect(wrapper.text()).not.toContain('Most recent')
  })
})

describe('#147 DecksSection spotlight', () => {
  beforeEach(async () => {
    mockState.decks = [
      { id: 'decks/decks/old.md', stem: 'decks/old', title: 'Old Talk', description: 'Legacy vue', tags: ['vue'], slideCount: 20, durationMinutes: 30, createdAt: '2025-01-01', featured: false, displayedStatus: true },
      { id: 'decks/decks/feat.md', stem: 'decks/feat', title: 'Featured Talk', description: 'Lead keynote', tags: ['career'], slideCount: 40, durationMinutes: 45, createdAt: '2026-02-01', featured: true, displayedStatus: true },
      { id: 'decks/decks/new.md', stem: 'decks/new', title: 'Newest Talk', description: 'Latest session', tags: ['vue'], slideCount: 30, durationMinutes: 30, createdAt: '2026-04-01', featured: false, displayedStatus: true },
    ]
    const store = useDeckStore()
    store.clearFilters()
    await refreshNuxtData('decks')
  })

  it('shows the featured deck once in the spotlight and excludes it from the grid', async () => {
    const wrapper = await mountSuspended(DecksSection, { global: { renderStubDefaultSlot: true } })
    await vi.waitFor(() => expect(wrapper.find('[data-spotlight]').exists()).toBe(true))
    expect(wrapper.find('[data-spotlight]').text()).toContain('Featured Talk')
    const hrefs = wrapper.findAll('.sw-deck-card__link').map(a => a.attributes('href') ?? a.attributes('to'))
    expect(hrefs).toEqual(['/decks/feat', '/decks/new', '/decks/old'])
    expect(wrapper.text()).toContain('Showing 3 of 3 decks')
  })

  it('falls back to the newest deck when none have featured: true', async () => {
    mockState.decks = mockState.decks.map(d => ({ ...d, featured: false }))
    await refreshNuxtData('decks')
    const wrapper = await mountSuspended(DecksSection, { global: { renderStubDefaultSlot: true } })
    await vi.waitFor(() => expect(wrapper.find('[data-spotlight]').exists()).toBe(true))
    expect(wrapper.find('[data-spotlight]').text()).toContain('Newest Talk')
  })

  it('hides the spotlight when filters exclude it and shows no empty grid when spotlight is the only match', async () => {
    const wrapper = await mountSuspended(DecksSection, { global: { renderStubDefaultSlot: true } })
    await vi.waitFor(() => expect(wrapper.find('[data-spotlight]').exists()).toBe(true))
    const store = useDeckStore()
    store.setSearch('Lead keynote')
    await nextTick()
    expect(wrapper.find('[data-spotlight]').text()).toContain('Featured Talk')
    expect(wrapper.text()).toContain('Showing 1 of 3 decks')
    expect(wrapper.findAll('article')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('No decks match')

    store.setSearch('Legacy vue')
    await nextTick()
    expect(wrapper.find('[data-spotlight]').text()).toContain('Old Talk')
    expect(wrapper.find('[data-spotlight]').text()).not.toContain('Featured Talk')
  })
})
