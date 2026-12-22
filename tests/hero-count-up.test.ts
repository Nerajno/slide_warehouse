import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import HeroSection from '../components/HeroSection.vue'

mockNuxtImport('queryCollection', () => (name: string) => {
  const q = {
    select: () => q,
    all: async () => (name === 'history'
      ? [{ year: 2026 }]
      : [
          { id: 'a', slideCount: 40, displayedStatus: true },
          { id: 'b', slideCount: 25, displayedStatus: true },
        ]),
    first: async () => ({
      name: 'Nerando Johnson',
      stats: { totalTalks: 12, conferencesCount: 9, since: 2019 },
    }),
  }
  return q
})

function stubMatchMedia(reduced: boolean) {
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches: reduced,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
  })))
}

function stubObserver() {
  let callback: IntersectionObserverCallback | null = null
  const observe = vi.fn()
  const disconnect = vi.fn()
  class MockObserver {
    constructor(cb: IntersectionObserverCallback) { callback = cb }
    observe = observe
    disconnect = disconnect
    unobserve = vi.fn()
    takeRecords = () => []
    root = null
    rootMargin = ''
    thresholds = [0.2]
  }
  vi.stubGlobal('IntersectionObserver', MockObserver)
  return {
    observe,
    disconnect,
    trigger: (isIntersecting: boolean) => {
      callback?.([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver)
    },
  }
}

describe('#29 HeroSection stat counter behavior', () => {
  let rafCallbacks: Array<{ id: number; cb: FrameRequestCallback }> = []
  let nextRafId = 1
  let cancelAnimationFrameSpy: ReturnType<typeof vi.fn>
  let now = 0

  beforeEach(() => {
    rafCallbacks = []
    nextRafId = 1
    now = 0
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    vi.stubGlobal('requestAnimationFrame', vi.fn((cb: FrameRequestCallback) => {
      const id = nextRafId++
      rafCallbacks.push({ id, cb })
      return id
    }))
    cancelAnimationFrameSpy = vi.fn((id: number) => {
      rafCallbacks = rafCallbacks.filter(entry => entry.id !== id)
    })
    vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrameSpy)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  function flushFrame(time: number) {
    now = time
    const pending = [...rafCallbacks]
    rafCallbacks = []
    for (const { cb } of pending) cb(time)
  }

  it('shows exact final values immediately with no observer or rAF calls when reduced motion is enabled', async () => {
    stubMatchMedia(true)
    const io = stubObserver()
    const wrapper = await mountSuspended(HeroSection)

    expect(wrapper.findAll('.sw-stat-block__number').map(n => n.text())).toEqual(['2', '65', '12', '9'])
    expect(io.observe).not.toHaveBeenCalled()
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('counts from 0 to exact final integers once when entering viewport below the fold', async () => {
    stubMatchMedia(false)
    const io = stubObserver()
    const wrapper = await mountSuspended(HeroSection)

    // First callback below the fold zeros visual values while aria-labels keep final values.
    io.trigger(false)
    await nextTick()
    expect(wrapper.findAll('.sw-stat-block__number').map(n => n.text())).toEqual(['0', '0', '0', '0'])
    expect(wrapper.findAll('a.sw-stat-block').map(a => a.attributes('aria-label'))).toEqual([
      '2 Decks',
      '65 Slides',
      '12 Deliveries',
      '9 Conferences',
    ])

    // Entering viewport fires once and disconnects observer.
    io.trigger(true)
    expect(io.disconnect).toHaveBeenCalledTimes(1)

    // Halfway through 1200ms duration: strictly between 0 and target.
    flushFrame(600)
    await nextTick()
    const mid = wrapper.findAll('.sw-stat-block__number').map(n => Number(n.text()))
    expect(mid[1]).toBeGreaterThan(0)
    expect(mid[1]).toBeLessThan(65)

    // End of duration: exact final integers, no more rAF scheduled.
    flushFrame(1200)
    await nextTick()
    expect(wrapper.findAll('.sw-stat-block__number').map(n => n.text())).toEqual(['2', '65', '12', '9'])
    expect(rafCallbacks).toHaveLength(0)
  })

  it('counts from 60% when already visible on load and ends on exact integers', async () => {
    stubMatchMedia(false)
    const io = stubObserver()
    const wrapper = await mountSuspended(HeroSection)

    io.trigger(true)
    expect(io.disconnect).toHaveBeenCalledTimes(1)

    flushFrame(0)
    await nextTick()
    expect(wrapper.findAll('.sw-stat-block__number').map(n => Number(n.text()))[1]).toBe(39)

    flushFrame(800)
    await nextTick()
    expect(wrapper.findAll('.sw-stat-block__number').map(n => n.text())).toEqual(['2', '65', '12', '9'])
  })

  it('disconnects observer and cancels pending rAF on unmount', async () => {
    stubMatchMedia(false)
    const io = stubObserver()
    const wrapper = await mountSuspended(HeroSection)

    io.trigger(true)
    expect(rafCallbacks).toHaveLength(1)
    const pendingId = rafCallbacks[0]!.id

    wrapper.unmount()
    expect(io.disconnect).toHaveBeenCalled()
    expect(cancelAnimationFrameSpy).toHaveBeenCalledWith(pendingId)
  })
})
