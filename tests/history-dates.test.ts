import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

interface HistoryEntry {
  id: string
  conference: string
  date: string
  location: string
  status: string
  year: number
}

const REQUIRED_KEYS = ['id', 'conference', 'date', 'location', 'status', 'year'] as const
const VALID_STATUSES = new Set(['delivered', 'confirmed', 'cfp-open'])
const UPCOMING_STATUSES = new Set(['confirmed', 'cfp-open'])
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const historyDir = resolve('content/history')
const files = readdirSync(historyDir).filter(f => f.endsWith('.json')).sort()
const entries: Array<{ file: string; data: HistoryEntry }> = files.map(file => ({
  file,
  data: JSON.parse(readFileSync(resolve(historyDir, file), 'utf-8')) as HistoryEntry,
}))

describe('#143 speaking history dates and schema', () => {
  it('has at least one history entry', () => {
    expect(entries.length).toBeGreaterThan(0)
  })

  it('matches the history collection schema for every JSON file', () => {
    for (const { file, data } of entries) {
      const keys = Object.keys(data).sort()
      expect(keys, `${file} keys mismatch`).toEqual([...REQUIRED_KEYS].sort())

      expect(typeof data.id, `${file}.id`).toBe('string')
      expect(data.id.trim().length, `${file}.id non-empty`).toBeGreaterThan(0)

      expect(typeof data.conference, `${file}.conference`).toBe('string')
      expect(data.conference.trim().length, `${file}.conference non-empty`).toBeGreaterThan(0)

      expect(typeof data.date, `${file}.date`).toBe('string')
      expect(data.date, `${file}.date ISO format`).toMatch(ISO_DATE_RE)

      expect(typeof data.location, `${file}.location`).toBe('string')
      expect(data.location.trim().length, `${file}.location non-empty`).toBeGreaterThan(0)

      expect(typeof data.status, `${file}.status`).toBe('string')
      expect(VALID_STATUSES.has(data.status), `${file}.status "${data.status}"`).toBe(true)

      expect(typeof data.year, `${file}.year`).toBe('number')
      expect(Number.isInteger(data.year), `${file}.year integer`).toBe(true)
      expect(data.date.startsWith(`${data.year}-`), `${file}.date matches year`).toBe(true)
    }
  })

  it('has no duplicate IDs or conference names', () => {
    const ids = new Set<string>()
    const names = new Set<string>()

    for (const { file, data } of entries) {
      expect(ids.has(data.id), `duplicate id "${data.id}" in ${file}`).toBe(false)
      ids.add(data.id)

      const normalizedName = data.conference.trim().toLowerCase()
      expect(names.has(normalizedName), `duplicate conference "${data.conference}" in ${file}`).toBe(false)
      names.add(normalizedName)
    }
  })

  it('has no past events stuck in confirmed or cfp-open status', () => {
    const today = new Date().toISOString().slice(0, 10)
    const stale = entries
      .filter(({ data }) => data.date < today && UPCOMING_STATUSES.has(data.status))
      .map(({ file, data }) => `${file} (${data.date}, ${data.status})`)

    expect(stale, `stale upcoming statuses before ${today}: ${stale.join(', ')}`).toEqual([])
  })
})
