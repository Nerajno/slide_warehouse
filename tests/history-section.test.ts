import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import HistorySection from '../components/HistorySection.vue'

const fixtureEvents = vi.hoisted(() => ({
  rows: [] as Array<{
    id: string
    conference: string
    date: string
    location: string
    status: string
    year: number
  }>,
}))

mockNuxtImport('queryCollection', () => () => ({
  all: async () => fixtureEvents.rows,
}))

describe('#21 / #142 HistorySection', () => {
  beforeEach(() => {
    fixtureEvents.rows = [
      { id: 'connect-tech-2026', conference: 'Connect.Tech 2026', date: '2026-10-01', location: 'Atlanta, GA', status: 'cfp-open', year: 2026 },
      { id: 'devnexus-2026', conference: 'DevNexus 2026', date: '2026-03-01', location: 'Atlanta, GA', status: 'delivered', year: 2026 },
      { id: 'nebraska-code-2026', conference: 'Nebraska.Code() 2026', date: '2026-07-17', location: 'Lincoln, NE', status: 'confirmed', year: 2026 },
      { id: 'orlando-2026', conference: 'Orlando Code Camp 2026', date: '2026-04-01', location: 'Orlando, FL', status: 'delivered', year: 2026 },
      { id: 'connect-tech-2025', conference: 'Connect.Tech 2025', date: '2025-10-01', location: 'Atlanta, GA', status: 'delivered', year: 2025 },
    ]
  })

  it('renders without throwing', async () => {
    const wrapper = await mountSuspended(HistorySection)
    expect(wrapper.exists()).toBe(true)
  })

  it('shows event count stat block with chronological label', async () => {
    const wrapper = await mountSuspended(HistorySection)
    const counter = wrapper.find('[aria-label]')
    expect(counter.exists()).toBe(true)
    expect(counter.text()).toBe('5 events · chronological')
  })

  it('orders years newest-first and events earliest-to-latest within a year', async () => {
    const wrapper = await mountSuspended(HistorySection)
    const years = wrapper.findAll('h3').map(h => h.text().trim())
    expect(years).toEqual(['2026', '2025'])

    const items = wrapper.findAll('li').map(li => li.find('p').text().trim())
    expect(items).toEqual([
      'DevNexus 2026',
      'Orlando Code Camp 2026',
      'Nebraska.Code() 2026',
      'Connect.Tech 2026',
      'Connect.Tech 2025',
    ])
  })

  it('uses a two-column layout from lg while preserving the rail', async () => {
    const wrapper = await mountSuspended(HistorySection)
    expect(wrapper.html()).toContain('lg:grid-cols-12')
    expect(wrapper.html()).toContain('lg:col-span-4')
    expect(wrapper.find('.sw-rail.lg\\:col-span-8').exists()).toBe(true)
  })

  it('shows empty state when no events load', async () => {
    fixtureEvents.rows = []
    const wrapper = await mountSuspended(HistorySection)
    const text = wrapper.text()
    expect(text).toMatch(/coming soon|no events|past events/i)
  })
})
