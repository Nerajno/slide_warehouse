/**
 * Shared copy-link behaviour for every share control (#105).
 *
 * Always copies the full absolute URL. On success `copied` flips for a moment
 * so the caller can swap its icon and announce "Link copied" in a polite live
 * region. When the clipboard is unavailable or refuses, `fallback` holds the
 * URL so the caller can show it inline, selected, for manual copying — never a
 * blocking prompt dialog.
 */
export function useCopyLink(ms = 2000) {
  const copied = ref(false)
  const fallback = ref<string | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined

  /** Resolves a path against the current origin; no path means this page. */
  function absolute(path?: string): string {
    if (!path) return window.location.href
    return new URL(path, window.location.origin).href
  }

  async function copy(path?: string): Promise<boolean> {
    const url = absolute(path)
    fallback.value = null
    try {
      // Throws (TypeError) when navigator.clipboard is missing, e.g. over http.
      await navigator.clipboard.writeText(url)
    } catch {
      copied.value = false
      fallback.value = url
      return false
    }
    copied.value = true
    clearTimeout(timer)
    timer = setTimeout(() => (copied.value = false), ms)
    return true
  }

  function dismiss() {
    fallback.value = null
  }

  onScopeDispose(() => clearTimeout(timer))

  return { copied, fallback, copy, dismiss, absolute }
}
