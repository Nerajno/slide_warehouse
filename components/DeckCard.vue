<script setup lang="ts">
import type { DeckFrontmatter } from '~/types'
import { tagClass } from '~/types'

/**
 * The one deck card (issue 105). `spotlight` renders the two-column featured
 * lead with a SlidePreview (issue 147); `row` lays it out as a home list row
 * (content left, meta and actions right from `sm`); the default stacks for grids.
 */
const props = defineProps<{ deck: DeckFrontmatter; row?: boolean; spotlight?: boolean }>()

const href = computed(() => `/decks/${props.deck.id}`)
const latestEvent = computed(() => props.deck.events?.at(-1) ?? props.deck.conference ?? '')
const length = computed(() => props.deck.tier ?? `${props.deck.durationMinutes}min`)
</script>

<template>
  <!--
    Stretched link (issue 104): the title is the card's only link; its ::after
    covers the card, so the whole card is the target and the focus ring.
    Copy button, topic chips and description sit above it (relative + z-raised).
  -->
  <article
    v-if="spotlight"
    data-spotlight
    class="sw-deck-card sw-deck-card--featured group grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
  >
    <div class="lg:col-span-5">
      <SlidePreview :deck="deck" variant="solid" :line="deck.preview?.line" />
    </div>

    <div class="lg:col-span-7 flex flex-col gap-3 min-w-0">
      <div class="flex flex-wrap items-center gap-2">
        <span class="sw-badge-featured">Featured</span>
        <span v-if="latestEvent" class="sw-deck-card__conference truncate">{{ latestEvent }}</span>
      </div>

      <h3 class="font-display font-semibold text-3xl sm:text-4xl text-[var(--sw-text-1)] leading-tight text-pretty">
        <NuxtLink :to="href" class="sw-deck-card__link">{{ deck.title }}</NuxtLink>
      </h3>

      <p class="sw-deck-card__description relative z-raised text-pretty max-w-2xl">
        {{ deck.description }}
      </p>

      <div class="flex flex-wrap gap-1.5">
        <NuxtLink v-for="tag in deck.tags" :key="tag" :to="`/topics/${encodeURIComponent(tag)}`" :class="[tagClass(tag), 'z-raised']"><span class="sr-only">Topic: </span>{{ tag }}</NuxtLink>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--sw-border)]">
        <div class="sw-deck-card__meta flex flex-wrap gap-3">
          <span>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
            {{ deck.slideCount }} slides
          </span>
          <span>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            {{ length }}
          </span>
          <span v-if="deck.currentVersion">v{{ deck.currentVersion }}</span>
        </div>

        <div class="flex items-center gap-2">
          <span class="relative z-raised">
            <ShareButton :url="href" :title="deck.title" compact />
          </span>
          <span class="sw-deck-card__cta" aria-hidden="true">Open deck <span aria-hidden="true">→</span></span>
        </div>
      </div>
    </div>
  </article>

  <article
    v-else
    class="sw-deck-card group gap-4"
    :class="[row ? 'sm:flex-row sm:items-start' : 'h-full', { 'sw-deck-card--featured': deck.featured }]"
  >
    <SlidePreview
      v-if="!row"
      :deck="deck"
      :variant="deck.preview?.variant ?? 'tint'"
      :line="deck.preview?.line"
    />

    <div class="flex-1 min-w-0">
      <div v-if="deck.featured || latestEvent" class="flex items-center gap-2 mb-1">
        <span v-if="deck.featured" class="sw-badge-featured">Featured</span>
        <span class="sw-deck-card__conference truncate">{{ latestEvent }}</span>
      </div>
      <h3 class="sw-deck-card__title mb-1.5 text-pretty">
        <NuxtLink :to="href" class="sw-deck-card__link">{{ deck.title }}</NuxtLink>
      </h3>
      <!-- Raised above the stretched link on purpose so its text stays selectable:
           the description is deliberately not a link target. -->
      <p class="sw-deck-card__description relative z-raised text-pretty mb-3 max-w-2xl" :class="{ 'line-clamp-2': !row }">{{ deck.description }}</p>
      <!-- Each chip is raised (a.sw-tag is relative); blank row space stays with the card link. -->
      <div class="flex flex-wrap gap-1.5">
        <NuxtLink v-for="tag in deck.tags" :key="tag" :to="`/topics/${encodeURIComponent(tag)}`" :class="[tagClass(tag), 'z-raised']"><span class="sr-only">Topic: </span>{{ tag }}</NuxtLink>
      </div>
    </div>

    <div
      class="sw-deck-card__footer flex flex-wrap items-center gap-x-4 gap-y-2 shrink-0"
      :class="{ 'sm:flex-col sm:flex-nowrap sm:items-end sm:gap-3': row }"
    >
      <div class="sw-deck-card__meta flex gap-3" :class="{ 'sm:flex-col sm:gap-1.5': row }">
        <span>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          {{ deck.slideCount }} slides
        </span>
        <span>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          {{ length }}
        </span>
        <span v-if="deck.currentVersion">v{{ deck.currentVersion }}</span>
      </div>

      <div class="flex items-center gap-2">
        <span class="relative z-raised">
          <ShareButton :url="href" :title="deck.title" compact />
        </span>
        <!-- Visual affordance only: the title link already covers the card. -->
        <span class="sw-deck-card__cta" aria-hidden="true">Open deck <span aria-hidden="true">→</span></span>
      </div>
    </div>
  </article>
</template>
