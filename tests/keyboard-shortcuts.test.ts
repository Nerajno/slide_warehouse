import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import type { VueWrapper } from '@vue/test-utils'
import KeyboardShortcuts from '../components/KeyboardShortcuts.vue'
import DeckPage from '../pages/decks/[id].vue'
import { SHORTCUT_GROUPS, HINT_SHORTCUTS, SHORTCUT_PREF_KEY, isHelpKey } from '../utils/shortcuts'

// nuxt-og-image is off in the test env (no SSR), so its auto-import is missing.
vi.hoisted(() => vi.stubGlobal('defineOgImage', () => {}))

const row = vi.hoisted(() => ({
  id: 'decks/decks/test.md', stem: 'decks/test', path: '/decks/test', title: 'Test Deck', tags: [],
  revealBasePath: '/reveals/test', currentVersion: 1,
  versions: [{ version: 1, label: 'Original', date: '2025-01-01', revealFile: 'v1.html' }],
}))
mockNuxtImport('queryCollection', () => () => {
  const q = { select: () => q, where: () => q, all: async () => [row], first: async () => row }
  return q
})

// The test DOM may not implement the modal dialog API; stub just enough of it.
beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & Record<string, unknown>
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
    this.querySelector<HTMLElement>('[autofocus]')?.focus()
  }
  proto.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
  localStorage.clear()
})

const mount = async () => {
  wrapper = await mountSuspended(KeyboardShortcuts, { attachTo: document.body })
  return wrapper
}
const isOpen = (w: VueWrapper) => w.find('dialog').element.hasAttribute('open')
const press = (target: EventTarget, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true, cancelable: true, ...init }))

describe('issue 12 keyboard shortcut key handling', () => {
  it('isHelpKey accepts a bare ? and rejects other keys and modifiers', () => {
    expect(isHelpKey(new KeyboardEvent('keydown', { key: '?' }))).toBe(true)
    expect(isHelpKey(new KeyboardEvent('keydown', { key: '/' }))).toBe(false)
    for (const mod of ['ctrlKey', 'metaKey', 'altKey'])
      expect(isHelpKey(new KeyboardEvent('keydown', { key: '?', [mod]: true }))).toBe(false)
  })

  it('opens the dialog on ? outside a text field', async () => {
    const w = await mount()
    expect(isOpen(w)).toBe(false)
    press(document.body)
    expect(isOpen(w)).toBe(true)
  })

  it('ignores ? typed into inputs, textareas, selects and contenteditable', async () => {
    const w = await mount()
    for (const html of ['<input>', '<textarea></textarea>', '<select></select>', '<div contenteditable="true"><span>x</span></div>']) {
      const host = document.createElement('div')
      host.innerHTML = html
      document.body.appendChild(host)
      const el = host.querySelector('span') ?? host.firstElementChild!
      press(el)
      expect(isOpen(w), html).toBe(false)
      host.remove()
    }
  })

  it('ignores ? with Ctrl, Meta or Alt held', async () => {
    const w = await mount()
    press(document.body, { ctrlKey: true })
    press(document.body, { metaKey: true })
    press(document.body, { altKey: true })
    expect(isOpen(w)).toBe(false)
  })

  it('stops listening once unmounted', async () => {
    const w = await mount()
    const dialog = w.find('dialog').element
    w.unmount()
    wrapper = undefined
    press(document.body)
    expect(dialog.hasAttribute('open')).toBe(false)
  })
})

describe('issue 12 keyboard shortcuts dialog', () => {
  it('is a dialog labelled by its heading', async () => {
    const w = await mount()
    const dialog = w.find('dialog')
    const id = dialog.attributes('aria-labelledby')!
    expect(w.find(`[id="${id}"]`).text()).toBe('Keyboard shortcuts')
  })

  it('the trigger button opens it, focus moves in, and returns to the button on close', async () => {
    const w = await mount()
    const trigger = w.find('button[aria-haspopup="dialog"]')
    expect(trigger.text()).toContain('Keyboard shortcuts')
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    expect(isOpen(w)).toBe(true)
    const close = w.find('dialog button')
    expect(close.text()).toContain('Close')
    expect(document.activeElement).toBe(close.element)
    await close.trigger('click')
    expect(isOpen(w)).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('closes on the backdrop only when pointerdown and click both land there', async () => {
    const w = await mount()
    const dialog = w.find('dialog')
    const h2 = w.find('dialog h2')
    press(document.body)
    // Inside the box: stays open.
    await h2.trigger('pointerdown')
    await h2.trigger('click')
    expect(isOpen(w)).toBe(true)
    // Pressed inside, released on the backdrop (e.g. a dragged selection): stays open.
    await h2.trigger('pointerdown')
    await dialog.trigger('click')
    expect(isOpen(w)).toBe(true)
    // Click with no pointerdown on the backdrop: stays open.
    await dialog.trigger('click')
    expect(isOpen(w)).toBe(true)
    // Both on the backdrop: closes.
    await dialog.trigger('pointerdown')
    await dialog.trigger('click')
    expect(isOpen(w)).toBe(false)
  })

  it('returns focus to the trigger button when opened by ? with nothing focused', async () => {
    const w = await mount()
    ;(document.activeElement as HTMLElement | null)?.blur()
    expect(document.activeElement).toBe(document.body)
    press(document.body)
    expect(isOpen(w)).toBe(true)
    await w.find('dialog button').trigger('click')
    expect(isOpen(w)).toBe(false)
    expect(document.activeElement).toBe(w.find('button[aria-haspopup="dialog"]').element)
  })

  it('a checkbox turns the ? shortcut off, persisted; the button still works', async () => {
    const w = await mount()
    const box = w.find('dialog input[type="checkbox"]')
    expect((box.element as HTMLInputElement).checked).toBe(true)
    expect(w.find(`label[for="${box.attributes('id')}"]`).text()).toBe('Enable ? shortcut')
    await box.setValue(false)
    expect(localStorage.getItem(SHORTCUT_PREF_KEY)).toBe('off')
    press(document.body)
    expect(isOpen(w)).toBe(false)
    await w.find('button[aria-haspopup="dialog"]').trigger('click')
    expect(isOpen(w)).toBe(true)
  })

  it('reads the stored setting on mount', async () => {
    localStorage.setItem(SHORTCUT_PREF_KEY, 'off')
    const w = await mount()
    expect((w.find('dialog input[type="checkbox"]').element as HTMLInputElement).checked).toBe(false)
    press(document.body)
    expect(isOpen(w)).toBe(false)
  })

  it('lists every shortcut from utils/shortcuts.ts, grouped, in <kbd>', async () => {
    const w = await mount()
    const sections = w.findAll('dialog section')
    expect(sections.map(s => s.find('h3').text())).toEqual(SHORTCUT_GROUPS.map(g => g.title))
    SHORTCUT_GROUPS.forEach((g, i) => {
      const items = sections[i].findAll('dl > div')
      expect(items.map(d => d.find('dd').text())).toEqual(g.items.map(s => s.label))
      expect(items.map(d => d.findAll('kbd').map(k => k.text()))).toEqual(g.items.map(s => s.keys))
    })
    const all = SHORTCUT_GROUPS.flatMap(g => g.items.flatMap(s => s.keys))
    expect(all).toEqual(expect.arrayContaining(['←', '→', 'Space', 'F', 'Esc', 'O', '?', 'Tab']))
  })

  it('notes that ? inside the deck opens the deck’s own help', async () => {
    const w = await mount()
    expect(w.find('dialog').text()).toMatch(/inside the deck opens the deck’s own help/)
  })
})

describe('issue 12 hint row shares the same source', () => {
  it('renders the hint keys and text from HINT_SHORTCUTS and offers the dialog', async () => {
    const page = await mountSuspended(DeckPage, { route: '/decks/test' })
    const hint = page.find('#deck-keyboard-hint')
    expect(hint.findAll('kbd').map(k => k.text())).toEqual(HINT_SHORTCUTS.flatMap(s => s.keys))
    for (const s of HINT_SHORTCUTS) expect(hint.text()).toContain(s.hint)
    expect(hint.text().replace(/\s+/g, ' ')).toBe('← → move through slides · F full screen · Tab continues past the deck’s links')
    expect(page.find('button[aria-haspopup="dialog"]').text()).toContain('Keyboard shortcuts')
    expect(page.find('dialog[aria-labelledby]').exists()).toBe(true)
  })

  it('keeps sw-keyboard-hint (sr-only on touch) on the <p>, not on the row wrapper', () => {
    const src = readFileSync(resolve(__dirname, '../pages/decks/[id].vue'), 'utf8')
    const hits = src.match(/<[a-z]+\b[^>]*\bsw-keyboard-hint\b[^>]*>/g) ?? []
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatch(/^<p\b[^>]*id="deck-keyboard-hint"/)
  })

  it('collapses the hint row on coarse pointers without hiding the dialog inside it', () => {
    const src = readFileSync(resolve(__dirname, '../pages/decks/[id].vue'), 'utf8')
    const row = src.match(/<div class="sw-hint-row\b[^"]*"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? ''
    expect(row).toContain('id="deck-keyboard-hint"')
    expect(row).toContain('<KeyboardShortcuts />')
    const rule = src.match(/@media \(pointer: coarse\)\s*\{\s*\.sw-hint-row\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(rule).toMatch(/padding:\s*0/)
    expect(rule).toMatch(/border:\s*0/)
    // A display:none ancestor would stop the modal rendering for a hardware keyboard's `?`.
    expect(rule).not.toMatch(/display:\s*none/)
  })
})
