import { describe, it, expect, vi } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import ErrorPage from '../error.vue'

const { clear } = vi.hoisted(() => ({ clear: vi.fn() }))
mockNuxtImport('clearError', () => clear)

// SiteNav/SiteFooter may query content; return empty results.
mockNuxtImport('queryCollection', () => () => {
  const q = { select: () => q, where: () => q, order: () => q, limit: () => q, all: async () => [], first: async () => null, count: async () => 0 }
  return q
})

async function src(path: string): Promise<string> {
  const mod = await import(`../${path}?raw`)
  return mod.default as string
}

const mount = (error: { statusCode: number; message?: string; url?: string }) =>
  mountSuspended(ErrorPage, { props: { error }, route: error.url ?? '/' })

const hrefs = (w: Awaited<ReturnType<typeof mount>>) =>
  w.findAll('#main-content section a, #main-content section nuxt-link-stub')
    .map(a => a.attributes('href') ?? a.attributes('to'))

// #103: the error page dropped all site chrome and said "Deck not found" for every 404.
describe('#103 error page', () => {
  it('renders inside the default layout (skip link, nav, footer, one main)', async () => {
    const page = await src('error.vue')
    const tpl = page.slice(page.indexOf('<template>'))
    expect(tpl).toMatch(/<NuxtLayout>[\s\S]*<\/NuxtLayout>/)
    expect(tpl).not.toMatch(/<main[\s>]/)

    const w = await mount({ statusCode: 404, url: '/no-such-page' })
    expect(w.find('a[href="#main-content"]').exists()).toBe(true)
    expect(w.find('nav[aria-label="Main navigation"]').exists()).toBe(true)
    expect(w.find('footer').exists()).toBe(true)
    const mains = w.findAll('main')
    expect(mains).toHaveLength(1)
    expect(mains[0]!.attributes('id')).toBe('main-content')
    expect(mains[0]!.find('h1').exists()).toBe(true)
  })

  it('has exactly one h1 and an aria-hidden status numeral', async () => {
    const w = await mount({ statusCode: 404, url: '/no-such-page' })
    expect(w.findAll('h1')).toHaveLength(1)
    const code = w.find('[data-testid="error-code"]')
    expect(code.text()).toBe('404')
    expect(code.attributes('aria-hidden')).toBe('true')
  })

  it('missing deck: "Deck not found" with a link to /#decks', async () => {
    const w = await mount({ statusCode: 404, message: 'Deck not found', url: '/decks/nope' })
    expect(w.find('h1').text()).toBe('Deck not found')
    expect(hrefs(w)).toEqual(['/#decks'])
  })

  it('other 404: "Page not found" with Home, Topics and Legacy links', async () => {
    const w = await mount({ statusCode: 404, message: 'Page not found: /topcs', url: '/topcs' })
    expect(w.find('h1').text()).toBe('Page not found')
    expect(w.text()).not.toContain('Deck not found')
    expect(hrefs(w)).toEqual(['/', '/topics', '/legacy'])
  })

  it('5xx: generic copy, never the raw message, and a Try again action', async () => {
    const secret = 'TypeError: cannot read properties of undefined (db.ts:42)'
    const w = await mount({ statusCode: 500, message: secret, url: '/decks/broken' })
    expect(w.find('h1').text()).toBe('Something went wrong')
    expect(w.text()).not.toContain(secret)

    const btn = w.findAll('button').find(b => b.text() === 'Try again')
    expect(btn).toBeDefined()
    await btn!.trigger('click')
    expect(clear).toHaveBeenCalledWith({ redirect: '/' })
  })

  it('uses design tokens only (no raw colours)', async () => {
    const page = await src('error.vue')
    expect(page).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i)
    expect(page).toContain('var(--sw-text-1)')
  })
})
