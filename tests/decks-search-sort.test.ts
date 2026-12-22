import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { filterDecks, sortDecks, normalizeSort } from '../composables/useDecks'
import DecksSection from '../components/DecksSection.vue'
import type { DeckFrontmatter, SearchParams } from '../types'

const fixtures: DeckFrontmatter[] = [
  {
    id: 'vue-router-deep-dive',
    title: 'Vue Router Deep Dive',
    description: 'Nested layouts and guards.',
    tags: ['vue', 'javascript'],
    slideCount: 34,
    durationMinutes: 60,
    createdAt: '2025-09-10',
    updatedAt: '2026-02-15',
    revealBasePath: '/reveals/vue-router-deep-dive',
    currentVersion: 2,
    versions: [],
    events: ['VueConf US 2025', 'DevNexus 2026'],
  },
  {
    id: 'networking-talk',
    title: "Developer's Guide to Networking",
    description: 'Practical connection-building.',
    tags: ['career', 'community'],
    slideCount: 41,
    durationMinutes: 30,
    createdAt: '2026-05-03',
    updatedAt: '2026-05-05',
    revealBasePath: '/reveals/networking-talk',
    currentVersion: 2,
    versions: [],
    conference: 'Boise Code Camp',
  },
  {
    id: 'people-skills-technical-skills',
    title: 'People Skills Are Technical Skills',
    description: 'Soft skills are hard engineering problems.',
    tags: ['career', 'soft-skills'],
    slideCount: 28,
    durationMinutes: 45,
    createdAt: '2025-06-15',
    updatedAt: '2026-03-20',
    revealBasePath: '/reveals/people-skills',
    currentVersion: 2,
    versions: [],
    featured: true,
    events: ['Connect.Tech 2025', 'Orlando Code Camp 2026'],
  },
  {
    id: 'skills-to-bills',
    title: 'Skills to Bills: Landing Your First Dev Job',
    description: 'Tactical career roadmap.',
    tags: ['career'],
    slideCount: 22,
    durationMinutes: 30,
    createdAt: '2025-03-01',
    updatedAt: '2026-06-01',
    revealBasePath: '/reveals/skills-to-bills',
    currentVersion: 1,
    versions: [],
    events: ['TechBridge Spring 2025'],
  },
]

const mockState = vi.hoisted(() => ({
  decks: [] as Array<Record<string, unknown>>,
}))

mockNuxtImport('queryCollection', () => () => {
  const q = {
    select: () => q,
    where: () => q,
    all: async () => mockState.decks,
    first: async () => mockState.decks[0],
  }
  return q
})

describe('#150 filterDecks / sortDecks / normalizeSort', () => {
  it('matches event names and conference names case-insensitively', () => {
    expect(filterDecks(fixtures, { q: 'devnexus' }).map(d => d.id)).toEqual(['vue-router-deep-dive'])
    expect(filterDecks(fixtures, { q: 'BOISE CODE CAMP' }).map(d => d.id)).toEqual(['networking-talk'])
  })

  it('sorts oldest by createdAt (not updatedAt)', () => {
    expect(sortDecks(fixtures, 'oldest').map(d => d.id)).toEqual([
      'skills-to-bills',
      'people-skills-technical-skills',
      'vue-router-deep-dive',
      'networking-talk',
    ])
  })

  it('sorts by slideCount descending for slides', () => {
    expect(sortDecks(fixtures, 'slides').map(d => d.id)).toEqual([
      'networking-talk',
      'vue-router-deep-dive',
      'people-skills-technical-skills',
      'skills-to-bills',
    ])
  })

  it('falls back to newest for unknown sort values', () => {
    expect(normalizeSort('invalid')).toBe('newest')
    expect(normalizeSort(undefined)).toBe('newest')
    expect(sortDecks(fixtures, 'bogus' as SearchParams['sort']).map(d => d.id)).toEqual(
      sortDecks(fixtures, 'newest').map(d => d.id),
    )
  })
})

describe('#150 DecksSection grid, event search, and Most Slides sort', () => {
  beforeEach(async () => {
    mockState.decks = fixtures.map(d => ({ ...d, stem: `decks/${d.id}`, displayedStatus: true }))
    const store = useDeckStore()
    store.clearFilters()
    await refreshNuxtData('decks')
  })

  it('searches events, sorts grid by Most Slides with 41-slide deck first, and uses 2-col grid without row layout', async () => {
    const wrapper = await mountSuspended(DecksSection, { global: { renderStubDefaultSlot: true } })
    await vi.waitFor(() => expect(wrapper.find('[data-spotlight]').exists()).toBe(true))

    const grid = wrapper.find('.grid.grid-cols-1.md\\:grid-cols-2')
    expect(grid.exists()).toBe(true)
    expect(grid.findAll('article').every(a => !a.classes().includes('sm:flex-row'))).toBe(true)

    const store = useDeckStore()
    store.setSort('slides')
    await nextTick()
    const gridLinks = wrapper.find('.grid.grid-cols-1.md\\:grid-cols-2').findAll('.sw-deck-card__link')
    expect(gridLinks[0]?.attributes('href') ?? gridLinks[0]?.attributes('to')).toBe('/decks/networking-talk')
    expect(wrapper.find('#sort-select').text()).toContain('Most Slides')

    store.setSearch('devnexus')
    await nextTick()
    expect(wrapper.find('[data-spotlight]').text()).toContain('Vue Router Deep Dive')
    expect(wrapper.text()).toContain('Showing 1 of 4 decks')
  })

  it('falls back to newest on unknown ?sort= query param', async () => {
    const router = useRouter()
    await router.replace({ query: { sort: 'not-a-sort' } })
    await mountSuspended(DecksSection, { global: { renderStubDefaultSlot: true } })
    const store = useDeckStore()
    expect(store.sort).toBe('newest')
  })
})
