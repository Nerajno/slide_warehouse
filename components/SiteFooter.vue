<script setup lang="ts">
const YEAR = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-[var(--sw-border)] py-6 px-page-x lg:px-page-x-lg">
    <div class="max-w-page mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <p class="text-xs text-[var(--sw-text-3)]">© {{ YEAR }} Nerando Johnson. All rights reserved.</p>

      <nav aria-label="Footer navigation">
        <ul class="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
          <li>
            <NuxtLink
              to="/topics"
              class="sw-touch inline-flex items-center text-[var(--sw-primary)] underline underline-offset-2 hover:text-[var(--sw-primary-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--sw-focus-ring)] rounded"
            >Topics</NuxtLink>
          </li>
          <li>
            <NuxtLink
              to="/legacy"
              class="sw-touch inline-flex items-center text-[var(--sw-primary)] underline underline-offset-2 hover:text-[var(--sw-primary-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--sw-focus-ring)] rounded"
            >Legacy decks</NuxtLink>
          </li>
        </ul>
      </nav>

      <p class="font-mono text-xs text-[var(--sw-text-3)]">
        Made with <a href="https://revealjs.com" target="_blank" rel="noopener noreferrer" class="sw-touch inline-flex items-center text-[var(--sw-primary)] underline underline-offset-2 hover:text-[var(--sw-primary-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--sw-focus-ring)] rounded">Reveal.js<span class="sr-only"> (opens in new tab)</span></a>
      </p>
    </div>
  </footer>
</template>
