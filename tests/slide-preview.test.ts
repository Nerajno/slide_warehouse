import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { parse } from 'yaml'
import SlidePreview from '../components/SlidePreview.vue'
import type { DeckFrontmatter, DeckPreview } from '../types'

const baseDeck: DeckFrontmatter = {
  id: 'sample-deck',
  title: 'A Very Long Talk Title That Should Clamp Cleanly On Narrow Mobile Screens',
  description: 'Sample description.',
  tags: ['vue'],
  slideCount: 34,
  durationMinutes: 45,
  createdAt: '2026-01-10',
  updatedAt: '2026-02-15',
  revealBasePath: '/reveals/sample',
  currentVersion: 2,
  versions: [],
  events: ['VueConf US 2025', 'DevNexus 2026'],
}

describe('#148 SlidePreview', () => {
  it('defaults to tint, is aria-hidden, clamps title to 2 lines, and shows metadata', async () => {
    const w = await mountSuspended(SlidePreview, { props: { deck: baseDeck } })
    const root = w.find('div')
    expect(root.attributes('aria-hidden')).toBe('true')
    expect(root.attributes('data-variant')).toBe('tint')
    expect(root.classes()).toContain('bg-[var(--sw-primary-bg)]')
    expect(w.text()).toContain('DevNexus 2026')
    expect(w.text()).toContain('v2')
    expect(w.text()).toContain('34 slides')
    expect(w.text()).toContain('45 min')
    expect(w.find('p').classes()).toContain('line-clamp-2')
  })

  it.each<[DeckPreview['variant'], string]>([
    ['solid', 'bg-[var(--sw-primary-solid)]'],
    ['tint', 'bg-[var(--sw-primary-bg)]'],
    ['ink', 'bg-[var(--sw-cta)]'],
    ['plain', 'bg-[var(--sw-surface-2)]'],
  ])('renders %s variant using its design token', async (variant, bgClass) => {
    const w = await mountSuspended(SlidePreview, { props: { deck: baseDeck, variant } })
    const root = w.find('div')
    expect(root.attributes('data-variant')).toBe(variant)
    expect(root.classes()).toContain(bgClass)
  })

  it('uses optional line prop over frontmatter preview.line and falls back to frontmatter', async () => {
    const deckWithPreview: DeckFrontmatter = {
      ...baseDeck,
      preview: { variant: 'ink', line: 'Frontmatter line' },
    }
    const w1 = await mountSuspended(SlidePreview, { props: { deck: deckWithPreview } })
    expect(w1.find('div').attributes('data-variant')).toBe('ink')
    expect(w1.text()).toContain('Frontmatter line')

    const w2 = await mountSuspended(SlidePreview, {
      props: { deck: deckWithPreview, variant: 'plain', line: 'Override line' },
    })
    expect(w2.find('div').attributes('data-variant')).toBe('plain')
    expect(w2.text()).toContain('Override line')
    expect(w2.text()).not.toContain('Frontmatter line')
  })

  it('hides version when currentVersion is absent and falls back to conference', async () => {
    const minimal = {
      ...baseDeck,
      events: undefined,
      conference: 'Boise Code Camp',
      currentVersion: 0,
    } as DeckFrontmatter
    const w = await mountSuspended(SlidePreview, { props: { deck: minimal } })
    expect(w.text()).toContain('Boise Code Camp')
    expect(w.text()).not.toContain('v0')
  })

  it('all 5 published deck files define a valid non-ochre preview variant', () => {
    const dir = resolve(__dirname, '../content/decks')
    const published = readdirSync(dir)
      .filter(f => f.endsWith('.md'))
      .map(file => {
        const raw = readFileSync(resolve(dir, file), 'utf8')
        const fm = parse(raw.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as {
          displayedStatus?: boolean
          preview?: { variant?: string }
        }
        return { file, fm }
      })
      .filter(({ fm }) => fm.displayedStatus !== false)

    expect(published).toHaveLength(5)
    for (const { file, fm } of published) {
      expect(['solid', 'tint', 'ink', 'plain'], file).toContain(fm.preview?.variant)
    }
  })
})
