<script setup lang="ts">
// Rendered by Satori, outside the page: no CSS variables, so the brand tokens
// are inlined here. Dark (ink) theme, teach surface, resolved from OKLCH by
// tests/helpers/resolve-tokens.ts — tests/og-image-brand.test.ts keeps them in sync.
const c = {
  bg: '#090f0c', // --sw-bg
  surface: '#121a17', // --sw-surface
  border: '#232b28', // --sw-border
  text1: '#e8f1ed', // --sw-text-1
  text2: '#c7d0cc', // --sw-text-2
  text3: '#98a19d', // --sw-text-3
  primary: '#54bb97', // --sw-primary
}

// Faces registered in nuxt.config.ts `ogImage.fonts`. The body face is the
// first one registered, so it is Satori's default and needs no family here.
const display = 'Fraunces'
const mono = 'JetBrains Mono'

defineProps<{
  title: string
  description?: string
  tags?: string[]
}>()
</script>

<template>
  <!-- Satori layout: nuxt-og-image's flex pass can't see classes (satori-html
       turns them into tw), so it stacks any div holding a block child and gives
       inline rows a 0.2em gap. Layout is inline style; rows hold spans only. -->
  <div :style="{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 64px', background: c.bg, color: c.text1, borderTop: `8px solid ${c.primary}` }">
    <!-- Wordmark, as in SiteNav: mono "slides." + body semibold, no gap -->
    <div :style="{ display: 'flex', alignItems: 'baseline', fontSize: '26px' }">
      <span :style="{ fontFamily: mono, color: c.text3 }">slides.</span>
      <span :style="{ marginLeft: '-0.2em', fontWeight: 600, color: c.text1 }">developingdvlpr</span>
    </div>

    <div :style="{ display: 'flex', flexDirection: 'column', gap: '20px' }">
      <h1 :style="{ display: 'block', lineClamp: 3, fontFamily: display, fontWeight: 600, fontSize: '60px', lineHeight: 1.12, margin: 0, color: c.text1 }">
        {{ title }}
      </h1>
      <p v-if="description" :style="{ display: 'block', lineClamp: 2, fontSize: '26px', lineHeight: 1.45, margin: 0, maxWidth: '960px', color: c.text2 }">
        {{ description }}
      </p>
    </div>

    <div :style="{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }">
      <span :style="{ display: 'flex', flexGrow: 1 }">
        <span
          v-for="tag in tags?.slice(0, 4)"
          :key="tag"
          :style="{ flexShrink: 0, marginRight: '8px', fontFamily: mono, fontSize: '20px', padding: '6px 14px', borderRadius: '6px', border: `1px solid ${c.border}`, background: c.surface, color: c.text2 }"
        >
          {{ tag }}
        </span>
      </span>
      <span :style="{ fontFamily: mono, fontSize: '20px', color: c.primary }">@Nerajno</span>
    </div>
  </div>
</template>
