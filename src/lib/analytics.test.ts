// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { filterToggleOf, initAnalytics, track } from './analytics'

const gtagScript = () =>
  document.querySelector('script[src*="googletagmanager.com/gtag/js"]')

beforeEach(() => {
  document.head.innerHTML = ''
  window.gtag = vi.fn()
})

describe('initAnalytics', () => {
  it('수집을 끄면 gtag 스크립트를 넣지 않고 이벤트도 보내지 않는다', () => {
    initAnalytics({ measurementId: 'G-TEST', enabled: false })
    track({ name: 'places_swapped' })
    expect(gtagScript()).toBeNull()
    expect(window.gtag).not.toHaveBeenCalled()
  })

  it('측정 ID 가 없으면 아무것도 하지 않는다', () => {
    initAnalytics({ measurementId: undefined, enabled: true })
    track({ name: 'places_swapped' })
    expect(gtagScript()).toBeNull()
    expect(window.gtag).not.toHaveBeenCalled()
  })

  it('켜면 gtag 스크립트를 넣고 측정 ID 로 config 한다', () => {
    initAnalytics({ measurementId: 'G-TEST', enabled: true })
    expect(gtagScript()?.getAttribute('src')).toContain('id=G-TEST')
    expect(window.gtag).toHaveBeenCalledWith('config', 'G-TEST')
  })
})

describe('track', () => {
  it('이벤트 이름과 파라미터를 넘기고 boolean 은 문자열로 바꾼다', () => {
    initAnalytics({ measurementId: 'G-TEST', enabled: true })
    track({ name: 'filter_toggled', params: { filter: 'ev', on: true } })
    expect(window.gtag).toHaveBeenCalledWith('event', 'filter_toggled', {
      filter: 'ev',
      on: 'true',
    })
  })

  it('gtag 가 던져도 밖으로 던지지 않는다', () => {
    initAnalytics({ measurementId: 'G-TEST', enabled: true })
    window.gtag = vi.fn(() => {
      throw new Error('blocked')
    })
    expect(() => track({ name: 'places_swapped' })).not.toThrow()
  })
})

describe('filterToggleOf', () => {
  const base = { gas: false, ev: false, pharmacy: false, sleep: true }

  it('바뀐 칩 하나와 새 상태를 알려 준다', () => {
    expect(filterToggleOf(base, { ...base, ev: true })).toEqual({
      filter: 'ev',
      on: true,
    })
    expect(filterToggleOf(base, { ...base, sleep: false })).toEqual({
      filter: 'sleep',
      on: false,
    })
  })

  it('칩 하나가 바뀐 게 아니면 null', () => {
    expect(filterToggleOf(base, base)).toBeNull()
    expect(filterToggleOf(base, { ...base, ev: true, gas: true })).toBeNull()
  })
})
