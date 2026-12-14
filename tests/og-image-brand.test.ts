import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { resolveColours } from './helpers/resolve-tokens'

// #107: the generated deck OG card uses the site's tokens, faces and wordmark.
const root = resolve(__dirname, '..')
const card = readFileSync(resolve(root, 'components/OgImage/DeckCard.vue'), 'utf8')
const config = readFileSync(resolve(root, 'nuxt.config.ts'), 'utf8')

const map = [...card.matchAll(/(\w+): '(#[0-9a-f]{6})', \/\/ (--sw-[\w-]+)/g)].map(m => ({ key: m[1], hex: m[2], token: m[3] }))
const hex = (key: string) => map.find(m => m.key === key)!.hex

const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe('#107 OG deck card is on brand', () => {
  it('has no Tailwind palette classes, raw palette hexes or Plus Jakarta literal', () => {
    expect(card).not.toMatch(/\b(?:bg|text|border)-(?:gray|slate|zinc|neutral|emerald|green|teal)-\d{2,3}\b/)
    expect(card).not.toMatch(/Plus Jakarta/)
    const hexes = card.match(/#[0-9a-fA-F]{6}\b/g) ?? []
    expect(hexes.length).toBe(map.length)
  })

  it('every colour is a commented dark-theme token that matches the resolved value', () => {
    expect(map.length).toBeGreaterThanOrEqual(5)
    const dark = resolveColours('dark')
    for (const { hex: h, token } of map) expect(h, token).toBe(dark(token))
  })

  it('all text clears 4.5:1 on its background', () => {
    for (const fg of ['text1', 'text2', 'text3', 'primary']) expect(ratio(hex(fg), hex('bg')), fg).toBeGreaterThanOrEqual(4.5)
    expect(ratio(hex('text2'), hex('surface'))).toBeGreaterThanOrEqual(4.5)
  })

  it('shows the SiteNav wordmark instead of an icon', () => {
    expect(card).toMatch(/>slides\.<\/span>/)
    expect(card).toMatch(/>developingdvlpr<\/span>/)
    expect(card).not.toMatch(/<svg/)
  })

  it('clamps the title and caps tags at four', () => {
    expect(card).toMatch(/lineClamp: 3/)
    expect(card).toMatch(/slice\(0, 4\)/)
  })

  it('registers the display, body and mono faces with the OG renderer', () => {
    const fonts = config.slice(config.indexOf('ogImage:'))
    expect(fonts).toMatch(/'Plus\+Jakarta\+Sans:400'/)
    expect(fonts).toMatch(/'Fraunces:600'/)
    expect(fonts).toMatch(/name: 'JetBrains Mono'/)
    expect(card).toMatch(/const display = 'Fraunces'/)
  })
})
