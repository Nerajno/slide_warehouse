import { describe, it, expect } from 'vitest'

async function src(path: string): Promise<string> {
  const mod = await import(`../${path}?raw`)
  return mod.default as string
}

const CORRECT_ARROW = '<span aria-hidden="true">→</span>'

describe('#22 CTA button text consistency', () => {
  // Hero "Most recent" card moved to the DecksSection spotlight (rendered via DeckCard).
  it('DeckCard spotlight "Open deck" CTA uses aria-hidden arrow span', async () => {
    const text = await src('components/DeckCard.vue')
    expect(text).toContain(`Open deck ${CORRECT_ARROW}`)
  })

  // Home cards render DeckCard since #105.
  it('DeckCard "Open deck" CTA uses aria-hidden arrow span', async () => {
    const text = await src('components/DeckCard.vue')
    expect(text).toContain(`Open deck ${CORRECT_ARROW}`)
  })

})
