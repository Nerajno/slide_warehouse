<script setup lang="ts">
// Rendered inside the default layout, which supplies SkipLink, SiteNav,
// SiteFooter and the single <main id="main-content"> landmark. Don't add
// another <main> here.
const props = defineProps<{
  error: { statusCode: number; statusMessage?: string; message?: string; url?: string }
}>()

const route = useRoute()

type Kind = 'deck' | 'page' | 'server'

// Missing decks are told apart from missing routes by path, not by message:
// pages/decks/[id].vue throws a 404 when a /decks/:id slug has no content.
const path = computed(() => {
  const raw = props.error.url || route.path || '/'
  try {
    return new URL(raw, 'http://local').pathname
  } catch {
    return raw
  }
})

const kind = computed<Kind>(() => {
  if (props.error.statusCode !== 404) return 'server'
  return path.value.startsWith('/decks/') ? 'deck' : 'page'
})

const copy: Record<Kind, { title: string; body: string }> = {
  deck: {
    title: 'Deck not found',
    body: "We couldn't find that presentation. It may have been moved or the link is incorrect.",
  },
  page: {
    title: 'Page not found',
    body: "That page doesn't exist. Try one of these instead.",
  },
  server: {
    title: 'Something went wrong',
    body: 'An unexpected error occurred on our side. Please try again in a moment.',
  },
}

const text = computed(() => copy[kind.value])

const retry = () => clearError({ redirect: '/' })

useHead({ title: () => `${text.value.title} — Slide Warehouse` })
</script>

<template>
  <NuxtLayout>
    <section
      class="flex flex-col items-center justify-center gap-5 px-page-x py-24 font-sans text-center"
      aria-labelledby="error-title"
    >
      <span
        aria-hidden="true"
        data-testid="error-code"
        class="font-display text-7xl font-semibold text-[var(--sw-text-3)] leading-none tabular-nums"
      >{{ error.statusCode }}</span>
      <h1 id="error-title" class="font-display text-3xl font-semibold text-[var(--sw-text-1)] leading-tight">
        {{ text.title }}
      </h1>
      <p class="font-sans text-[var(--sw-text-2)] max-w-sm leading-relaxed">
        {{ text.body }}
      </p>

      <div class="mt-2 flex flex-wrap items-center justify-center gap-3">
        <NuxtLink v-if="kind === 'deck'" to="/#decks" class="sw-btn-primary">Browse all decks</NuxtLink>

        <template v-else-if="kind === 'page'">
          <NuxtLink to="/" class="sw-btn-primary">Home</NuxtLink>
          <NuxtLink to="/topics" class="sw-btn-secondary">Topics</NuxtLink>
          <NuxtLink to="/legacy" class="sw-btn-secondary">Legacy</NuxtLink>
        </template>

        <template v-else>
          <button type="button" class="sw-btn-primary" @click="retry">Try again</button>
        </template>
      </div>
    </section>
  </NuxtLayout>
</template>
