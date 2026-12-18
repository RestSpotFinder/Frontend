import * as Sentry from '@sentry/react'
import type { Breadcrumb, Event } from '@sentry/react'
import { isAxiosError } from 'axios'
import { errorKindOf, NoRouteError } from './routeView'

let enabled = false

/**
 * 오류 수집으로 보낼 만한 오류인지. 경로 없음·연결 끊김·사용자가 취소한 요청은 버그가 아니라서 보내지 않는다.
 * 시간 초과는 서버가 늦은 것으로 보고 보낸다. axios 오류가 아닌 것(TypeError 포함)은 코드 버그로 본다.
 */
export const shouldReport = (error: unknown): boolean => {
  if (error instanceof NoRouteError) return false
  if (!isAxiosError(error)) return true
  if (error.code === 'ERR_CANCELED') return false
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return true

  return errorKindOf(error) === 'server'
}

/** 글 속 URL 의 쿼리스트링(좌표·장소명이 들어 있다)을 지운다 */
export const scrubUrl = (text: string) =>
  text.replace(/(https?:\/\/[^\s?#]+)[?#]\S*/g, '$1')

/** 주소 하나(절대·상대)에서 ? 와 # 뒤를 지운다 */
const stripQuery = (value: unknown) =>
  typeof value === 'string' ? value.split(/[?#]/)[0] : value

/** 요청·화면 이동 기록(breadcrumb)의 주소에서 쿼리를 지운다 */
export const scrubBreadcrumb = (breadcrumb: Breadcrumb): Breadcrumb => {
  // 클릭 기록(ui.click 등)에는 요소의 aria-label·title 이 그대로 들어간다. 최근 경로 버튼에는 장소명이 있다
  if (breadcrumb.category?.startsWith('ui.') && breadcrumb.message) {
    breadcrumb = {
      ...breadcrumb,
      message: breadcrumb.message.replace(
        /\[(aria-label|title|alt|name)="[^"]*"\]/g,
        '[$1]',
      ),
    }
  }
  if (!breadcrumb.data) return breadcrumb
  const data = { ...breadcrumb.data }
  for (const key of ['url', 'from', 'to']) {
    if (key in data) data[key] = stripQuery(data[key])
  }

  return { ...breadcrumb, data }
}

/** 보낼 오류의 요청 주소·리퍼러·예외 메시지에서 쿼리를 지운다 */
export const scrubEvent = <T extends Event>(event: T): T => {
  if (event.request) {
    const request = { ...event.request }
    delete request.query_string
    if (request.url) request.url = stripQuery(request.url) as string
    if (request.headers?.Referer) {
      request.headers = {
        ...request.headers,
        Referer: stripQuery(request.headers.Referer) as string,
      }
    }
    event.request = request
  }
  for (const value of event.exception?.values ?? []) {
    if (value.value) value.value = scrubUrl(value.value)
  }
  if (event.message) event.message = scrubUrl(event.message)

  return event
}

/**
 * 앱 시작 때 한 번 부른다. 켜져 있고 DSN 이 있을 때만 Sentry 를 켜고 true 를 준다.
 * 개발 중(import.meta.env.DEV)에는 enabled=false 로 불러 운영 대시보드에 섞이지 않게 한다.
 */
export const initMonitoring = ({
  dsn,
  enabled: on,
  release,
}: {
  dsn?: string
  enabled: boolean
  release?: string
}): boolean => {
  enabled = on && !!dsn
  if (!enabled) return false

  Sentry.init({
    dsn,
    release,
    environment: import.meta.env.MODE,
    // 사용자 정보·쿠키·헤더·본문·URL 쿼리(좌표·장소명)는 모으지 않는다. 남는 것은 아래 scrub 이 한 번 더 지운다
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
  })

  return true
}

/** 화면에 오류로 보여 준 요청 중 서버 쪽 문제만 Sentry 에 남긴다 */
export const reportError = (error: unknown, where: string) => {
  if (!enabled || !shouldReport(error)) return
  Sentry.captureException(error, { tags: { where } })
}
