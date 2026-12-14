import { describe, it, expect, vi, afterAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import LegacyDeckGrid from '../components/LegacyDeckGrid.vue'
import { yearOf } from '../utils/date'

const rows = vi.hoisted(() => [
  {
    id: 'legacy/legacy/new-year.md',
    title: 'New Year Talk',
    description: 'Given on 1 January.',
    tags: [],
    format: 'PDF',
    fileUrl: '/legacy-files/new-year.pdf',
    conference: 'Conf',
    date: '2020-01-01',
  },
  {
    id: 'legacy/legacy/keynote.md',
    title: 'Keynote Talk',
    description: 'A Keynote file.',
    tags: [],
    format: 'Keynote',
    fileUrl: '/legacy-files/keynote.key',
    conference: 'Conf',
    date: '2018-01-01',
  },
])

mockNuxtImport('queryCollection', () => () => ({ all: async () => rows }))

const tz = process.env.TZ
afterAll(() => {
  process.env.TZ = tz
})

describe('yearOf (#102)', () => {
  it('reads the year from the string west of UTC', () => {
    process.env.TZ = 'America/Los_Angeles'
    // The bug: a date-only string parses as UTC midnight, i.e. the previous year here.
    expect(new Date('2020-01-01').getFullYear()).toBe(2019)
    expect(yearOf('2020-01-01')).toBe('2020')
    expect(yearOf('2018-01-01')).toBe('2018')
  })

  it('returns an empty string for a missing date', () => {
    expect(yearOf(undefined)).toBe('')
    expect(yearOf('')).toBe('')
  })
})

describe('legacy card year and download links (#102)', () => {
  it('shows the year from the date string', async () => {
    process.env.TZ = 'America/Los_Angeles'
    const wrapper = await mountSuspended(LegacyDeckGrid)
    const meta = wrapper.findAll('.sw-deck-card__meta').map(m => m.text())
    expect(meta).toEqual(['2020', '2018'])
  })

  it('names each download link with its deck title and marks it downloadable', async () => {
    const wrapper = await mountSuspended(LegacyDeckGrid)
    const links = wrapper.findAll('a')
    expect(links).toHaveLength(rows.length)
    links.forEach((a, i) => {
      expect(a.attributes()).toHaveProperty('download')
      expect(a.attributes('href')).toBe(rows[i]!.fileUrl)
      expect(a.text()).toContain(rows[i]!.title)
      expect(a.find('.sr-only').text()).toContain(rows[i]!.title)
    })
    expect(links[0]!.text()).toMatch(/^Download PDF\s*: New Year Talk$/)
  })

  it('no longer parses the date with new Date() in the template', () => {
    const src = readFileSync(resolve('components/LegacyDeckGrid.vue'), 'utf-8')
    expect(src).not.toMatch(/new Date\(/)
    expect(src).toMatch(/<a\b[^>]*\bdownload\b/)
    expect(src).toMatch(/<span class="sr-only">: \{\{ deck\.title \}\}<\/span>/)
  })
})
