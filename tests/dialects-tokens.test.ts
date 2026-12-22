import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { parse } from 'vue/compiler-sfc'
import { resolveColours } from './helpers/resolve-tokens'

// The --sw-* tokens are aliases over the @nerajno/dialects spine (teach
// surface). These pairs used to carry hand-measured ratios in comments; now
// they are measured on the resolved colours in both modes.
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

const TEXT = 4.5, UI = 3
// [foreground, background, minimum]
const PAIRS: [string, string, number][] = [
  ...['--sw-text-1', '--sw-text-2', '--sw-text-3'].flatMap(t =>
    ['--sw-bg', '--sw-surface', '--sw-surface-2'].map(b => [t, b, TEXT] as [string, string, number])),
  ['--sw-primary', '--sw-surface', TEXT],        // links, "Open deck"
  ['--sw-primary', '--sw-bg', TEXT],
  ['--sw-primary-text', '--sw-primary-bg', TEXT], // SlidePreview tint meta
  ['--sw-text-1', '--sw-primary-bg', TEXT],       // SlidePreview tint title
  ['--sw-on-primary', '--sw-primary-solid', TEXT], // SlidePreview solid title/meta
  ['--sw-accent', '--sw-surface', TEXT],
  ['--sw-accent-text', '--sw-accent-bg', TEXT],
  ['--sw-on-accent', '--sw-accent-solid', TEXT],
  ['--sw-on-cta', '--sw-cta', TEXT],              // SlidePreview ink title/meta
  ['--sw-on-cta', '--sw-cta-hover', TEXT],
  ['--sw-danger-text', '--sw-danger-bg', TEXT],
  ['--sw-success-text', '--sw-success-bg', TEXT],
  ['--sw-warning-text', '--sw-warning-bg', TEXT],
  ['--sw-on-success', '--sw-success-solid', TEXT],
  ['--sw-success', '--sw-surface', UI],          // icons and borders
  ['--sw-warning', '--sw-surface', UI],
  ['--sw-danger', '--sw-surface', UI],
  ['--sw-border-2', '--sw-surface', UI],         // input edges
  // Focus ring on every surface and topic swatch (SC 1.4.11 / 2.4.13). Not
  // checked on --sw-primary-solid: it is the same teal, so fills need an offset.
  ...['--sw-bg', '--sw-surface', '--sw-surface-2', ...['blue', 'cyan', 'violet', 'slate', 'magenta'].map(t => `--tag-${t}-bg`)]
    .map(b => ['--sw-focus-ring', b, UI] as [string, string, number]),
]

describe('Dialects teach tokens', () => {
  for (const mode of ['light', 'dark'] as const) {
    const c = resolveColours(mode)
    it.each(PAIRS)(`${mode}: %s on %s meets %s:1`, (fg, bg, min) => {
      expect(contrast(c(fg), c(bg))).toBeGreaterThanOrEqual(min)
    })
  }

  it('the focus ring is opaque', () => {
    // resolveColours throws on any colour with alpha < 1.
    for (const mode of ['light', 'dark'] as const) expect(resolveColours(mode)('--sw-focus-ring')).toMatch(/^#[0-9a-f]{6}$/)
    const css = readFileSync(resolve(__dirname, '../assets/css/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css.match(/--sw-focus-ring:[^;]*;/g)?.join('')).not.toContain('transparent')
  })

  it('filled controls separate the ring from the fill with a bg-coloured offset', () => {
    // The ring equals --sw-primary-solid, so it must sit on the page bg, not the fill.
    const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const btn = read('assets/css/component.css').match(/\.sw-btn\s*\{[^}]*\}/)?.[0] ?? ''
    expect(btn).toContain('focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sw-bg)]')
    expect(read('components/SkipLink.vue')).toContain('focus:ring-offset-2 focus:ring-offset-[var(--sw-bg)]')
    expect(read('pages/decks/[id].vue')).toMatch(/href="#after-deck"[^>]*focus-visible:ring-offset-2 focus-visible:ring-offset-\[var\(--sw-bg\)\]/)
    expect(read('assets/css/tokens.css')).toMatch(/\.skip-link:focus\s*\{[^}]*box-shadow:\s*0 0 0 2px var\(--sw-bg\),\s*0 0 0 5px var\(--sw-focus-ring\)/)
  })

  it('the focused skip link stacks above the sticky nav', () => {
    // The nav is fixed at z-sticky; a lower skip link is hidden under it (#87).
    const z = (readFileSync(resolve(__dirname, '../tailwind.config.ts'), 'utf8').match(/zIndex:\s*\{[^}]*\}/)?.[0] ?? '')
    const layer = (k: string) => Number(z.match(new RegExp(`${k}:\\s*'(\\d+)'`))?.[1])
    const skip = readFileSync(resolve(__dirname, '../components/SkipLink.vue'), 'utf8').match(/focus:z-(\w+)/)?.[1] ?? ''
    expect(layer(skip)).toBeGreaterThan(layer('sticky'))
  })

  describe('deck page: every outline-none in the tab order brings the focus ring (#98)', () => {
    // Underline-only focus on the breadcrumbs and Back link failed SC 2.4.7.
    // Parsed with the Vue compiler, so a '>' inside an attribute cannot truncate a tag.
    // Minimal view of the compiler AST: 1 = element, 2 = text, 6 = static attribute.
    type Node = { type: number, tag?: string, content?: unknown, children?: Node[], props?: { type: number, name: string, value?: { content: string } }[] }
    type El = { tag: string, attrs: Record<string, string>, text: string }
    const els: El[] = []
    const walk = (n: Node): void => {
      if (n.type === 1) els.push({
        tag: n.tag ?? '',
        attrs: Object.fromEntries((n.props ?? []).filter(p => p.type === 6).map(p => [p.name, p.value?.content ?? ''])),
        text: (n.children ?? []).filter(c => c.type === 2).map(c => c.content).join('').trim(),
      })
      n.children?.forEach(walk)
    }
    walk(parse(readFileSync(resolve(__dirname, '../pages/decks/[id].vue'), 'utf8')).descriptor.template!.ast as unknown as Node)

    // A ring must ride the same variant as the outline it replaces; focus-visible
    // (the keyboard subset of focus) also covers focus:outline-none. hover:/ring-1 fail.
    const ringed = (cls: string) => {
      const c = cls.split(/\s+/)
      const v = c.find(x => /^focus(-visible)?:outline-none$/.test(x))?.split(':')[0]
      return !!v && [v, 'focus-visible'].some(p => c.includes(`${p}:ring-[3px]`) && c.includes(`${p}:ring-[var(--sw-focus-ring)]`))
    }

    it('every tabbable outline-none has a 3px focus ring', () => {
      // tabindex="-1" targets (#after-deck) are focused by script only, never by Tab.
      const exempt = els.filter(e => e.attrs.tabindex === '-1' && /\boutline-none\b/.test(e.attrs.class ?? ''))
      expect(exempt.map(e => e.attrs.id)).toEqual(['after-deck'])
      const tabbable = els.filter(e => e.attrs.tabindex !== '-1' && /\bfocus(-visible)?:outline-none\b/.test(e.attrs.class ?? ''))
      expect(tabbable.length).toBeGreaterThanOrEqual(4)
      for (const e of tabbable) expect(ringed(e.attrs.class), `<${e.tag}> ${e.text}`).toBe(true)
    })

    it.each([['Home', '/'], ['Decks', '/#decks'], ['← Back', '/']])('the %s link has the ring', (text, to) => {
      const link = els.find(e => e.tag === 'NuxtLink' && e.attrs.to === to && e.text === text)
      expect(link, text).toBeDefined()
      expect(ringed(link!.attrs.class)).toBe(true)
    })

    it('rejects a hover-only or 1px ring', () => {
      const base = 'focus-visible:outline-none'
      expect(ringed(`${base} hover:ring-[3px] hover:ring-[var(--sw-focus-ring)]`)).toBe(false)
      expect(ringed(`${base} focus-visible:ring-1 focus-visible:ring-[var(--sw-focus-ring)]`)).toBe(false)
    })
  })

  it('the site runs on the teach surface', () => {
    const config = readFileSync(resolve(__dirname, '../nuxt.config.ts'), 'utf8')
    expect(config).toMatch(/'data-surface':\s*'teach'/)
    expect(config).toContain('@nerajno/dialects/theme-init.js')
  })

  it('every --sw-* colour reads the spine, not a raw value', () => {
    const css = readFileSync(resolve(__dirname, '../assets/css/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const raw = [...css.matchAll(/(--sw-[\w-]+):\s*(#[0-9a-f]{3,8}|rgba?\([^)]*\))\s*;/gi)].map(m => m[1])
    // White text on light-mode fills is the one deliberate literal.
    expect(raw.filter(n => !['--sw-on-primary', '--sw-on-accent', '--sw-on-success'].includes(n))).toEqual([])
  })
})
