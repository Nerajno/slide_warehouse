<script setup lang="ts">
import type { DeckFrontmatter, DeckPreview } from '~/types'

/**
 * 16:9 title slide preview drawn in HTML from frontmatter (DESIGN.md).
 * Purely decorative — the surrounding card already exposes title and meta.
 */
const props = defineProps<{
  deck: DeckFrontmatter
  variant?: DeckPreview['variant']
  line?: string
}>()

const VARIANT_CLASSES: Record<DeckPreview['variant'], { bg: string; title: string; meta: string; rule: string }> = {
  solid: {
    bg: 'bg-[var(--sw-primary-solid)] border-[var(--sw-primary-solid)]',
    title: 'text-[var(--sw-on-primary)]',
    meta: 'text-[var(--sw-on-primary)] opacity-85',
    rule: 'bg-[var(--sw-on-primary)] opacity-35',
  },
  tint: {
    bg: 'bg-[var(--sw-primary-bg)] border-[var(--sw-primary-bg-2)]',
    title: 'text-[var(--sw-text-1)]',
    meta: 'text-[var(--sw-primary-text)]',
    rule: 'bg-[var(--sw-primary)] opacity-40',
  },
  ink: {
    bg: 'bg-[var(--sw-cta)] border-[var(--sw-cta)]',
    title: 'text-[var(--sw-on-cta)]',
    meta: 'text-[var(--sw-on-cta)] opacity-80',
    rule: 'bg-[var(--sw-on-cta)] opacity-30',
  },
  plain: {
    bg: 'bg-[var(--sw-surface-2)] border-[var(--sw-border)]',
    title: 'text-[var(--sw-text-1)]',
    meta: 'text-[var(--sw-text-2)]',
    rule: 'bg-[var(--sw-border-2)] opacity-60',
  },
}

const activeVariant = computed<DeckPreview['variant']>(() => props.variant ?? props.deck.preview?.variant ?? 'tint')
const style = computed(() => VARIANT_CLASSES[activeVariant.value])
const venue = computed(() => props.deck.events?.at(-1) ?? props.deck.conference ?? '')
const versionLabel = computed(() => props.deck.currentVersion ? `v${props.deck.currentVersion}` : '')
const subtitle = computed(() => props.line ?? props.deck.preview?.line ?? '')
</script>

<template>
  <div
    aria-hidden="true"
    :data-variant="activeVariant"
    class="aspect-video w-full shrink-0 rounded-card border p-5 sm:p-7 flex flex-col justify-between overflow-hidden select-none"
    :class="style.bg"
  >
    <div class="flex items-center justify-between gap-3 font-mono text-xs" :class="style.meta">
      <span class="truncate">{{ venue || 'Slide Warehouse' }}</span>
      <span v-if="versionLabel" class="shrink-0 tabular-nums">{{ versionLabel }}</span>
    </div>

    <div class="my-auto py-2 min-w-0">
      <span class="block w-10 h-0.5 rounded-pill mb-2.5" :class="style.rule" />
      <p class="font-display font-semibold text-xl sm:text-2xl leading-[1.1] line-clamp-2 text-balance" :class="style.title">
        {{ deck.title }}
      </p>
      <p v-if="subtitle" class="mt-2 font-sans text-xs sm:text-sm leading-snug line-clamp-2" :class="style.meta">
        {{ subtitle }}
      </p>
    </div>

    <div class="flex items-center justify-between gap-3 font-mono text-xs tabular-nums" :class="style.meta">
      <span v-if="deck.slideCount">{{ deck.slideCount }} slides</span>
      <span v-if="deck.durationMinutes" class="shrink-0">{{ deck.durationMinutes }} min</span>
    </div>
  </div>
</template>
