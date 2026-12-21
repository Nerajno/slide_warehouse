import { describe, it, expect, beforeEach } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { setActivePinia, createPinia } from 'pinia'
import SearchBar from '../components/SearchBar.vue'
import { MAX_SEARCH_LENGTH, useSearch } from '../composables/useSearch'

describe('search input max length (#118)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('truncates queries longer than MAX_SEARCH_LENGTH', () => {
    const store = useDeckStore()
    const { onInput } = useSearch()
    const longQuery = 'a'.repeat(MAX_SEARCH_LENGTH + 50)

    onInput(longQuery)

    expect(store.searchQuery).toHaveLength(MAX_SEARCH_LENGTH)
    expect(store.searchQuery).toBe('a'.repeat(MAX_SEARCH_LENGTH))
  })

  it('keeps queries at or under MAX_SEARCH_LENGTH unchanged', () => {
    const store = useDeckStore()
    const { onInput } = useSearch()
    const exactQuery = 'b'.repeat(MAX_SEARCH_LENGTH)

    onInput(exactQuery)

    expect(store.searchQuery).toBe(exactQuery)
  })

  it('sets maxlength on the SearchBar input', async () => {
    const wrapper = await mountSuspended(SearchBar)
    expect(wrapper.find('input[type="search"]').attributes('maxlength')).toBe(String(MAX_SEARCH_LENGTH))
  })
})
