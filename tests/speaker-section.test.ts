import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import SpeakerSection from '../components/SpeakerSection.vue'
import SiteFooter from '../components/SiteFooter.vue'
import SiteNav from '../components/SiteNav.vue'
import { CONTACT_EMAIL, LINKEDIN_URL, GITHUB_URL, TWITTER_URL } from '../utils/constants'

const targets = (html: string) => [...html.matchAll(/(?:href|to)="([^"]*)"/g)].map(m => m[1])

describe('#149 SpeakerSection and slim SiteFooter', () => {
  it('CONTACT_EMAIL is nerando@developingdvlpr.com', () => {
    expect(CONTACT_EMAIL).toBe('nerando@developingdvlpr.com')
  })

  it('SpeakerSection has id="about", id="book", socials, email, and browse links', async () => {
    const wrapper = await mountSuspended(SpeakerSection)
    const html = wrapper.html()
    expect(wrapper.find('section#about').exists()).toBe(true)
    expect(wrapper.find('#book').exists()).toBe(true)
    expect(wrapper.find('section#about').attributes('aria-labelledby')).toBe('speaker-heading')

    const links = targets(html)
    expect(links).toContain(`mailto:${CONTACT_EMAIL}`)
    expect(links).toContain(TWITTER_URL)
    expect(links).toContain(GITHUB_URL)
    expect(links).toContain(LINKEDIN_URL)
    expect(links).toContain('/topics')
    expect(links).toContain('/legacy')

    const cta = wrapper.find('#book a.sw-btn-cta')
    expect(cta.exists()).toBe(true)
    expect(cta.attributes('href')).toBe(`mailto:${CONTACT_EMAIL}`)
    expect(html).not.toContain('sw-btn-accent')
  })

  it('SpeakerSection binds portrait placeholder and falls back to initials on error', async () => {
    const wrapper = await mountSuspended(SpeakerSection)
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('/speaker-portrait-placeholder.jpg')
    expect(img.attributes('alt')?.toLowerCase()).toContain('placeholder')

    await img.trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('NJ')
  })

  it('SiteFooter is a slim single row without id="about", bio, or booking button', async () => {
    const wrapper = await mountSuspended(SiteFooter)
    const footer = wrapper.find('footer')
    expect(footer.exists()).toBe(true)
    expect(footer.attributes('id')).toBeUndefined()

    const html = wrapper.html()
    const links = targets(html)
    expect(links).toContain('/topics')
    expect(links).toContain('/legacy')
    expect(html).toContain('Reveal.js')
    expect(html).not.toContain('mailto:')
    expect(html).not.toContain('sw-btn-accent')
    expect(html).not.toContain('sw-btn-cta')
    expect(wrapper.findAll('h1, h2, h3, h4, h5, h6')).toHaveLength(0)
  })

  it('SiteNav booking links use ink .sw-btn-cta on desktop and mobile', async () => {
    const wrapper = await mountSuspended(SiteNav)
    const ctas = wrapper.findAll('a.sw-btn-cta')
    expect(ctas).toHaveLength(2)
    for (const cta of ctas) {
      expect(cta.attributes('href')).toBe(`mailto:${CONTACT_EMAIL}`)
      expect(cta.classes().join(' ')).not.toContain('sw-primary')
      expect(cta.classes().join(' ')).not.toContain('sw-btn-accent')
    }
  })
})
