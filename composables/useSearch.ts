export const MAX_SEARCH_LENGTH = 100

export function useSearch() {
  const store = useDeckStore()
  const router = useRouter()

  function onInput(val: string) {
    store.setSearch(val.slice(0, MAX_SEARCH_LENGTH))
    syncUrl()
  }

  function syncUrl() {
    const query: Record<string, string> = {}
    if (store.searchQuery) query.q = store.searchQuery
    if (store.activeTags.length) query.tags = store.activeTags.join(',')
    if (store.sort && store.sort !== 'newest') query.sort = store.sort
    router.replace({ query })
  }

  return { onInput, syncUrl }
}
