import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import type { VueWrapper } from '@vue/test-utils'
import KeyboardShortcuts from '../components/KeyboardShortcuts.vue'
import DeckPage from '../pages/decks/[id].vue'
import { SHORTCUT_GROUPS, HINT_SHORTCUTS, isHelpKey } from '../utils/shortcuts'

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
    expect(w.find(`#${id}`).text()).toBe('Keyboard shortcuts')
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

  it('a click on the backdrop closes it; a click inside does not', async () => {
    const w = await mount()
    press(document.body)
    await w.find('dialog h2').trigger('click')
    expect(isOpen(w)).toBe(true)
    await w.find('dialog').trigger('click')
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
})
