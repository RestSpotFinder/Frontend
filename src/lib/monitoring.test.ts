import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import {
  scrubBreadcrumb,
  scrubEvent,
  scrubUrl,
  shouldReport,
} from './monitoring'
import { NoRouteError } from './routeView'

const axiosError = (status?: number, code?: string) => {
  const error = new AxiosError('Request failed', code)
  if (status != null) {
    error.response = { status } as AxiosError['response']
  }

  return error
}

describe('shouldReport', () => {
  it('경로 없음·연결 끊김·취소·잘못된 입력은 보내지 않는다', () => {
    expect(shouldReport(new NoRouteError())).toBe(false)
    expect(shouldReport(axiosError(undefined, 'ERR_NETWORK'))).toBe(false)
    expect(shouldReport(axiosError(undefined, 'ERR_CANCELED'))).toBe(false)
    expect(shouldReport(axiosError(404))).toBe(false)
    expect(shouldReport(axiosError(422))).toBe(false)
  })

  it('5xx·시간 초과·코드 버그는 보낸다', () => {
    expect(shouldReport(axiosError(502))).toBe(true)
    expect(shouldReport(axiosError(undefined, 'ECONNABORTED'))).toBe(true)
    expect(
      shouldReport(new TypeError('cannot read properties of undefined')),
    ).toBe(true)
  })
})

describe('scrubUrl', () => {
  it('좌표·장소명 쿼리를 지운다', () => {
    expect(
      scrubUrl(
        'https://www.restspotfinder.kr/api/route?start=127.1,37.5&startName=%EC%A7%91',
      ),
    ).toBe('https://www.restspotfinder.kr/api/route')
  })

  it('글 속 여러 URL 도 지운다', () => {
    expect(
      scrubUrl('GET /x failed: https://a.kr/r?x=1 and https://b.kr/s?y=2'),
    ).toBe('GET /x failed: https://a.kr/r and https://b.kr/s')
  })
})

describe('scrubBreadcrumb', () => {
  it('xhr·fetch breadcrumb 의 url 쿼리를 지운다', () => {
    const crumb = scrubBreadcrumb({
      category: 'xhr',
      data: {
        url: 'https://www.restspotfinder.kr/api/route?start=1,2',
        method: 'GET',
      },
    })
    expect(crumb.data).toEqual({
      url: 'https://www.restspotfinder.kr/api/route',
      method: 'GET',
    })
  })

  it('navigation breadcrumb 의 from·to 쿼리도 지운다', () => {
    const crumb = scrubBreadcrumb({
      category: 'navigation',
      data: { from: '/?a=1', to: '/?b=2' },
    })
    expect(crumb.data).toEqual({ from: '/', to: '/' })
  })
})

describe('scrubBreadcrumb ui.click', () => {
  it('클릭한 요소의 aria-label 등 속성 값(장소명)을 지운다', () => {
    const crumb = scrubBreadcrumb({
      category: 'ui.click',
      message:
        'div.list > button[aria-label="우리집 → 회사 지우기"][title="회사"]',
    })
    expect(crumb.message).toBe('div.list > button[aria-label][title]')
  })
})

describe('scrubEvent', () => {
  it('요청 URL·쿼리와 예외 메시지 속 URL 쿼리를 지운다', () => {
    const event = scrubEvent({
      request: {
        url: 'https://www.restspotfinder.kr/?searchId=3',
        query_string: 'searchId=3',
      },
      exception: {
        values: [
          {
            type: 'AxiosError',
            value: 'failed https://x.kr/api/route?start=1,2',
          },
        ],
      },
    })
    expect(event.request).toEqual({ url: 'https://www.restspotfinder.kr/' })
    expect(event.exception?.values?.[0].value).toBe(
      'failed https://x.kr/api/route',
    )
  })
})
