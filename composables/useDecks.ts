import type { DeckFrontmatter, SearchParams, Tag } from '~/types'

export const VALID_SORTS = ['newest', 'oldest', 'az', 'za', 'recently-updated', 'slides'] as const

export function normalizeSort(value: unknown): NonNullable<SearchParams['sort']> {
  return typeof value === 'string' && (VALID_SORTS as readonly string[]).includes(value)
    ? value as NonNullable<SearchParams['sort']>
    : 'newest'
}

export const newestFirst = (a: DeckFrontmatter, b: DeckFrontmatter) =>
  (b.createdAt ?? '').localeCompare(a.createdAt ?? '')

export function filterDecks(
  decks: DeckFrontmatter[],
  { q, tags }: { q?: string; tags?: readonly string[] } = {},
): DeckFrontmatter[] {
  let result = [...decks]

  if (tags?.length) {
    result = result.filter(d => d.tags?.some(t => tags.includes(t)))
  }

  const query = q?.trim().toLowerCase()
  if (query) {
    result = result.filter(d =>
      d.title?.toLowerCase().includes(query)
      || d.description?.toLowerCase().includes(query)
      || d.tags?.some(t => t.toLowerCase().includes(query))
      || d.events?.some(e => e.toLowerCase().includes(query))
      || d.conference?.toLowerCase().includes(query),
    )
  }

  return result
}

export function sortDecks(
  decks: DeckFrontmatter[],
  sort?: SearchParams['sort'],
): DeckFrontmatter[] {
  const mode = normalizeSort(sort)
  const result = [...decks]

  if (mode === 'oldest') {
    result.sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))
  }
  else if (mode === 'az') {
    result.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
  }
  else if (mode === 'za') {
    result.sort((a, b) => (b.title ?? '').localeCompare(a.title ?? ''))
  }
  else if (mode === 'recently-updated') {
    result.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
  }
  else if (mode === 'slides') {
    result.sort((a, b) => (b.slideCount ?? 0) - (a.slideCount ?? 0) || newestFirst(a, b))
  }
  else {
    result.sort(newestFirst)
  }

  return result
}

export function useDecks() {
  const store = useDeckStore()
  const route = useRoute()

  // Sync URL query params to store
  onMounted(() => {
    if (route.query.q) store.setSearch(String(route.query.q))
    if (route.query.tags) {
      store.activeTags = String(route.query.tags).split(',').filter(Boolean) as Tag[]
    }
    if (route.query.sort !== undefined) store.setSort(normalizeSort(route.query.sort))
  })

  // Sync store changes to URL query params
  watch(
    [() => store.searchQuery, () => store.activeTags, () => store.sort],
    ([searchQuery, activeTags, sort]) => {
      const query: Record<string, string> = {}
      const normalizedSort = normalizeSort(sort)

      if (searchQuery) query.q = String(searchQuery)
      if (activeTags.length) query.tags = activeTags.join(',')
      if (normalizedSort !== 'newest') query.sort = normalizedSort

      // Update URL without full page reload
      const newQuery = new URLSearchParams(query).toString()
      if (newQuery !== new URLSearchParams(route.query as Record<string, string>).toString()) {
        navigateTo({ query, replace: true })
      }
    },
    { deep: true },
  )

  const decks = computed(() =>
    sortDecks(
      filterDecks(store.allDecks ?? [], { q: store.searchQuery, tags: store.activeTags }),
      store.sort,
    ),
  )

  return { decks, pending: computed(() => store.pending) }
}
