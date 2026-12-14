// One source for every keyboard shortcut the deck page mentions (issue 12).
// The hint row under the deck and the shortcuts dialog both render from here,
// so the two can't drift apart.

export interface Shortcut {
  /** Keys as printed inside <kbd>, e.g. ['←', '→']. */
  keys: string[]
  /** Full description, shown in the dialog. */
  label: string
  /** Short phrase for the hint row under the deck; omitted = not in the row. */
  hint?: string
}

export interface ShortcutGroup {
  id: string
  title: string
  items: Shortcut[]
}

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    id: 'slides',
    title: 'In the slides',
    items: [
      { keys: ['←', '→'], label: 'Previous / next slide', hint: 'move through slides' },
      { keys: ['Space'], label: 'Next slide' },
      { keys: ['F'], label: 'Full screen', hint: 'full screen' },
      { keys: ['Esc', 'O'], label: 'Slide overview' },
      { keys: ['?'], label: 'The deck’s own help' },
    ],
  },
  {
    id: 'page',
    title: 'On this page',
    items: [
      { keys: ['Tab'], label: 'Move past the deck to the rest of the page', hint: 'continues past the deck’s links' },
      { keys: ['?'], label: 'Open this list of shortcuts' },
    ],
  },
]

/** Shortcuts shown in the hint row, in order. */
export const HINT_SHORTCUTS: Shortcut[] = SHORTCUT_GROUPS.flatMap(g => g.items.filter(s => s.hint))

/** localStorage key for the `?` shortcut on/off setting ('off' disables it). */
export const SHORTCUT_PREF_KEY = 'sw-shortcut-help'

const TYPING = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

/** True when a keydown should open the shortcuts dialog. */
export function isHelpKey(e: KeyboardEvent): boolean {
  if (e.key !== '?') return false
  // Layouts that type `?` via AltGr (Ctrl+Alt) are ignored on purpose.
  if (e.ctrlKey || e.metaKey || e.altKey) return false
  if (e.defaultPrevented || e.isComposing) return false
  const el = e.target as HTMLElement | null
  if (!el || !el.tagName) return true
  if (TYPING.has(el.tagName)) return false
  return !el.isContentEditable && !el.closest?.('[contenteditable]:not([contenteditable="false"])')
}
