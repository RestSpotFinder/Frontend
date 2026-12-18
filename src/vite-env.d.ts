/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  /** GA4 측정 ID. 없으면 운영 속성(G-PE3DGFT69X)을 쓴다 */
  readonly VITE_GA_ID?: string
  /** Sentry DSN. 없으면 오류를 보내지 않는다 */
  readonly VITE_SENTRY_DSN?: string
  /** 배포 버전(커밋 SHA). Sentry release 와 소스맵을 잇는다 */
  readonly VITE_RELEASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
