<script setup lang="ts">
const { data: decksData } = await useAsyncData('hero-decks',
  async () => (await queryCollection('decks').select('id', 'slideCount', 'displayedStatus', 'versions').all()).filter(isDisplayed)
)
const { data: speakerData } = await useAsyncData('hero-speaker',
  () => queryCollection('speaker').first()
)
const { data: historyData } = await useAsyncData('hero-history-years',
  () => queryCollection('history').select('year').all()
)

const deckCount = computed(() => decksData.value?.length ?? 0)
const slideCount = computed(() => decksData.value?.reduce((s, d) => s + (d.slideCount ?? 0), 0) ?? 0)
const talkCount = computed(() => speakerData.value?.stats?.totalTalks ?? 0)
const confCount = computed(() => speakerData.value?.stats?.conferencesCount ?? 0)

const speakerName = computed(() => speakerData.value?.name ?? 'Nerando Johnson')
const stagePhotoSrc = '/hero-stage-placeholder.svg'
const stageYears = computed(() => {
  const since = speakerData.value?.stats?.since
  const years = (historyData.value ?? [])
    .map(e => Number(e.year))
    .filter(y => Number.isFinite(y) && y > 0)
  const latest = years.length ? Math.max(...years) : undefined
  if (since && latest && latest >= since) return `${since}–${latest}`
  if (since) return `${since}–present`
  return latest ? String(latest) : ''
})

const stats = computed(() => [
  { value: deckCount.value,  label: 'Decks',       href: '#decks'   },
  { value: slideCount.value, label: 'Slides',      href: '#decks'   },
  { value: talkCount.value,  label: 'Deliveries',  href: '#history' },
  { value: confCount.value,  label: 'Conferences', href: '#history' },
])

// Animated counters. The server renders the real numbers so crawlers, link
// previews and no-JS visitors see them; the count-up only enhances that.
const statsRef = ref<HTMLElement | null>(null)
const displayValues = ref(stats.value.map(s => s.value))
const prefersReducedMotion = ref(false)
let observer: IntersectionObserver | null = null
let rafId: number | null = null

onMounted(() => {
  prefersReducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReducedMotion.value) return

  // Already on screen at load: the visitor is reading the real numbers, so
  // count up from 60% of them rather than dropping to 0. Below the fold:
  // zero them while nobody can see it and count up from 0 on entry.
  const ON_SCREEN_FROM = 0.6
  let first = true
  let from = 0
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries[0].isIntersecting
      if (first) {
        from = visible ? ON_SCREEN_FROM : 0
        if (!visible) displayValues.value = stats.value.map(() => 0)
        first = false
      }
      if (!visible) return
      observer?.disconnect()
      observer = null

      const duration = from ? 800 : 1200
      const start = performance.now()
      const targets = stats.value.map(s => s.value)

      function tick(now: number) {
        const elapsed = now - start
        const progress = Math.min(elapsed / duration, 1)
        const ease = 1 - Math.pow(1 - progress, 3)
        displayValues.value = targets.map(t => Math.round(t * (from + (1 - from) * ease)))
        if (progress < 1) {
          rafId = requestAnimationFrame(tick)
        } else {
          rafId = null
        }
      }

      rafId = requestAnimationFrame(tick)
    },
    { threshold: 0.2 }
  )

  if (statsRef.value) observer.observe(statsRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
})

watch(stats, (val) => {
  displayValues.value = val.map(s => s.value)
})
</script>

<template>
  <section aria-labelledby="hero-heading" class="pt-28 pb-section-xl sm:pt-36 px-page-x lg:px-page-x-lg">
    <div class="max-w-page mx-auto">
      <!-- Copy (7 cols) + stage photo (5 cols) from lg; stacked below. -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-y-10 lg:gap-x-12 items-center">
        <div class="lg:col-span-7">
          <h1
            id="hero-heading"
            class="font-display text-6xl sm:text-7xl lg:text-8xl font-semibold text-[var(--sw-text-1)] text-balance max-w-[14ch]"
          >
            Talks that<br><em class="text-[var(--sw-primary)] not-italic">connect.</em>
          </h1>

          <p class="sw-section-lede mt-8 max-w-xl">
            Browse, search, and share Reveal.js presentation decks — from meetups and conference stages to your screen.
          </p>

          <div class="flex flex-wrap gap-3 mt-10">
            <a href="#decks" class="sw-btn-primary">Browse Decks</a>
            <a href="#history" class="sw-btn-secondary">Speaker History</a>
          </div>
        </div>

        <figure class="lg:col-span-5 rounded-card border border-[var(--sw-border)] bg-[var(--sw-surface)] overflow-hidden">
          <div class="aspect-[4/3] w-full bg-[var(--sw-surface-2)]">
            <img
              :src="stagePhotoSrc"
              :alt="`Placeholder stage visual for ${speakerName} — replace with a real stage photo`"
              width="800"
              height="600"
              loading="eager"
              fetchpriority="high"
              class="w-full h-full object-cover"
            >
          </div>
          <figcaption class="flex items-center justify-between gap-4 px-4 py-3 border-t border-[var(--sw-border)] text-xs">
            <span class="font-sans font-medium text-[var(--sw-text-1)] truncate">{{ speakerName }} · On Stage</span>
            <span v-if="stageYears" class="font-mono text-[var(--sw-text-3)] tabular-nums shrink-0">{{ stageYears }}</span>
          </figcaption>
        </figure>
      </div>

      <!-- Linked stats sit below copy and photo at every breakpoint. -->
      <div ref="statsRef" class="mt-section-lg grid grid-cols-2 sm:grid-cols-4 gap-3">
        <a
          v-for="(stat, i) in stats"
          :key="stat.label"
          :href="stat.href"
          :aria-label="`${stat.value} ${stat.label}`"
          class="sw-stat-block block no-underline"
        >
          <p class="sw-stat-block__number" aria-hidden="true">{{ displayValues[i] }}</p>
          <p class="sw-stat-block__label" aria-hidden="true">{{ stat.label }}</p>
        </a>
      </div>
    </div>
  </section>
</template>
