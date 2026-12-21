import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import DeckCard from '../components/DeckCard.vue'
import type { DeckFrontmatter } from '../types'

// #88: the share control was opacity-0 until hover, so on touch devices it was
// invisible but still tappable. Since #105 the card uses the home card's
// always-visible copy button, so nothing hides it on any device.
describe('#88 card share button on touch', () => {
  it('is never hidden behind a hover reveal', async () => {
    const deck = { id: 'networking-talk', title: 'Networking', tags: [] } as unknown as DeckFrontmatter
    const wrapper = await mountSuspended(DeckCard, { props: { deck } })
    let el: Element | null = wrapper.find('button[aria-label="Copy link to Networking"]').element
    for (; el && el !== wrapper.element.parentElement; el = el.parentElement) {
      expect(el.className.toString()).not.toMatch(/(^|\s)opacity-0(\s|$)/)
    }
  })
})
