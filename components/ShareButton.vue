<script setup lang="ts">
/**
 * The one copy-link control (issue 105). Compact is the icon button on deck cards;
 * full-size is the labelled button. Both copy the absolute URL, announce
 * "Link copied" politely, and fall back to an inline, pre-selected field
 * instead of a blocking prompt dialog.
 */
const props = withDefaults(defineProps<{ url?: string; title?: string; compact?: boolean }>(), {
  url: undefined,
  title: undefined,
  compact: false,
})

const { copied, fallback, copy, dismiss } = useCopyLink()
const btn = ref<HTMLButtonElement | null>(null)
const field = ref<HTMLInputElement | null>(null)
const fieldId = useId()
const root = ref<HTMLElement | null>(null)

// The name says which deck; the visible "Copy Link" text stays inside it (SC 2.5.3).
const label = computed(() => {
  if (props.title) return `Copy link to ${props.title}`
  return props.compact ? 'Copy link to this deck' : undefined
})

async function onCopy() {
  if (await copy(props.url)) return
  await nextTick()
  field.value?.focus()
  field.value?.select()
}

function close() {
  dismiss()
  btn.value?.focus()
}

// Keep the fallback open while focus stays on the field or the button, so a
// keyboard user can copy before it goes. A null relatedTarget (window blur,
// click on blank space) is left to the outside-click handler.
function onEsc(e: KeyboardEvent) {
  if (!fallback.value) return
  e.preventDefault()
  close()
}

function onFocusOut(e: FocusEvent) {
  const next = e.relatedTarget as Node | null
  if (!next || root.value?.contains(next)) return
  dismiss()
}

function onPointerDown(e: PointerEvent) {
  if (root.value?.contains(e.target as Node)) return
  dismiss()
}

watch(fallback, (url) => {
  if (url) document.addEventListener('pointerdown', onPointerDown)
  else document.removeEventListener('pointerdown', onPointerDown)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <span ref="root" class="relative inline-flex" @focusout="onFocusOut" @keydown.esc="onEsc">
    <button
      ref="btn"
      type="button"
      :class="compact
        ? 'sw-btn-icon'
        : 'sw-touch h-9 px-4 text-xs rounded-btn font-medium border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-2)] hover:bg-[var(--sw-surface-2)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--sw-focus-ring)] transition-colors'"
      :aria-label="label"
      @click.prevent="onCopy"
    >
      <template v-if="compact">
        <svg v-if="!copied" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
        <svg v-else aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      </template>
      <span v-else>{{ copied ? 'Copied!' : 'Copy Link' }}</span>
    </button>

    <!-- Always mounted so the change is announced; empty until a copy lands. -->
    <span role="status" aria-live="polite" class="sr-only">{{ copied ? 'Link copied' : '' }}</span>

    <!-- Clipboard refused: show the URL, selected, for a manual copy. Non-blocking. -->
    <span
      v-if="fallback"
      class="absolute right-0 top-full mt-2 z-dropdown w-72 max-w-[80vw] p-3 rounded-btn border border-[var(--sw-border)] bg-[var(--sw-surface)] shadow-lift"
    >
      <label :for="fieldId" class="block font-sans text-xs text-[var(--sw-text-2)] mb-1.5">
        Couldn't copy automatically. Copy this link:
      </label>
      <input
        :id="fieldId"
        ref="field"
        type="text"
        readonly
        :value="fallback"
        class="sw-input text-xs"
        @focus="field?.select()"
      >
    </span>
  </span>
</template>
