<script setup lang="ts">
import { SHORTCUT_GROUPS, SHORTCUT_PREF_KEY, isHelpKey } from '~/utils/shortcuts'

// Keyboard shortcuts dialog for the deck page (issue 12). Native <dialog> with
// showModal() gives the focus trap, Esc and an inert background for free.
// Keydown inside the deck iframe never reaches this page, so `?` there opens
// Reveal's own help instead; the note in the dialog says so.

const dialog = ref<HTMLDialogElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const headingId = useId()
const toggleId = useId()
// WCAG 2.1.4: a single-character shortcut must be possible to turn off.
const enabled = ref(true)
let opener: HTMLElement | null = null
let downOnBackdrop = false

function open() {
  const el = dialog.value
  if (!el || el.open) return
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  el.showModal()
}

function close() {
  dialog.value?.close()
}

// Fires for Esc, the close button and backdrop clicks alike. Opened by `?`
// with nothing focused, there is no opener worth returning to: use the button.
function onClose() {
  const back = opener && opener !== document.body && opener.isConnected ? opener : trigger.value
  back?.focus()
  opener = null
}

// The dialog box has no padding, so an event whose target is the <dialog>
// itself landed on the backdrop. Both ends of the click must be there, so a
// text selection dragged out of the box doesn't close it.
function onPointerdown(e: PointerEvent) {
  downOnBackdrop = e.target === dialog.value
}
function onClick(e: MouseEvent) {
  const hit = downOnBackdrop && e.target === dialog.value
  downOnBackdrop = false
  if (hit) close()
}

function onKeydown(e: KeyboardEvent) {
  if (!enabled.value || !isHelpKey(e)) return
  e.preventDefault()
  open()
}

function onToggle() {
  try {
    localStorage.setItem(SHORTCUT_PREF_KEY, enabled.value ? 'on' : 'off')
  }
  catch { /* storage blocked: the setting lasts for this page only */ }
}

onMounted(() => {
  try {
    enabled.value = localStorage.getItem(SHORTCUT_PREF_KEY) !== 'off'
  }
  catch { /* storage blocked: keep the default */ }
  document.addEventListener('keydown', onKeydown)
})
onUnmounted(() => document.removeEventListener('keydown', onKeydown))

defineExpose({ open, close })
</script>

<template>
  <button
    ref="trigger"
    type="button"
    class="sw-shortcuts-trigger shrink-0 inline-flex items-center gap-1.5 rounded px-2 py-1 font-sans text-xs text-[var(--sw-text-2)] underline underline-offset-2 hover:text-[var(--sw-text-1)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--sw-focus-ring)]"
    aria-haspopup="dialog"
    @click="open"
  >
    Keyboard shortcuts <kbd class="font-mono no-underline" aria-hidden="true">?</kbd>
  </button>

  <dialog
    ref="dialog"
    class="sw-shortcuts m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-[var(--sw-border-2)] bg-[var(--sw-surface)] p-0 text-[var(--sw-text-2)] shadow-lift"
    :aria-labelledby="headingId"
    @close="onClose"
    @pointerdown="onPointerdown"
    @click="onClick"
  >
    <div class="p-6">
      <div class="flex items-start justify-between gap-4">
        <h2 :id="headingId" class="font-display text-xl font-semibold text-[var(--sw-text-1)]">
          Keyboard shortcuts
        </h2>
        <button
          type="button"
          class="sw-btn-icon -mr-2 -mt-2 text-[var(--sw-text-2)]"
          autofocus
          @click="close"
        >
          <span aria-hidden="true">×</span>
          <span class="sr-only">Close</span>
        </button>
      </div>

      <section v-for="g in SHORTCUT_GROUPS" :key="g.id" :aria-labelledby="`${headingId}-${g.id}`" class="mt-5">
        <h3 :id="`${headingId}-${g.id}`" class="font-sans text-sm font-semibold text-[var(--sw-text-1)]">
          {{ g.title }}
        </h3>
        <dl class="mt-2 divide-y divide-[var(--sw-border)] font-sans text-sm">
          <div v-for="s in g.items" :key="s.label" class="flex items-center justify-between gap-4 py-2">
            <dt class="flex shrink-0 items-center gap-1">
              <template v-for="(k, i) in s.keys" :key="k">
                <span v-if="i" class="text-[var(--sw-text-3)]" aria-hidden="true">/</span>
                <kbd class="min-w-[1.75rem] rounded border border-[var(--sw-border-2)] bg-[var(--sw-surface-2)] px-1.5 py-0.5 text-center font-mono text-xs text-[var(--sw-text-1)]">{{ k }}</kbd>
              </template>
            </dt>
            <dd class="text-right text-[var(--sw-text-2)]">{{ s.label }}</dd>
          </div>
        </dl>
      </section>

      <p class="mt-5 font-sans text-xs text-[var(--sw-text-3)]">
        Slide keys work once the deck has focus. Pressing <kbd class="font-mono">?</kbd>
        inside the deck opens the deck’s own help instead of this list.
      </p>

      <div class="mt-4 flex items-center gap-2 font-sans text-sm text-[var(--sw-text-2)]">
        <input
          :id="toggleId"
          v-model="enabled"
          type="checkbox"
          class="h-4 w-4 accent-[var(--sw-primary)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--sw-focus-ring)]"
          @change="onToggle"
        >
        <label :for="toggleId">Enable <kbd class="font-mono">?</kbd> shortcut</label>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
/* A dark scrim in both themes; no animation, so nothing to switch off for
   prefers-reduced-motion. */
.sw-shortcuts::backdrop {
  background: color-mix(in oklch, black 55%, transparent);
}

/* No keyboard on a touch-only device; a hardware keyboard still gets `?`. */
@media (pointer: coarse) {
  .sw-shortcuts-trigger { display: none; }
}
</style>
