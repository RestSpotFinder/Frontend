import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import App from './App.tsx'
import { initAnalytics } from './lib/analytics'
import { initMonitoring } from './lib/monitoring'
import './index.css'

// GA4 측정 ID 는 공개 값이다. 배포 환경에서 VITE_GA_ID 로 바꿀 수 있다
const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_ID || 'G-PE3DGFT69X'

// 개발 중에는 GA 를 불러오지 않는다(운영 데이터에 섞이지 않게)
initAnalytics({
  measurementId: GA_MEASUREMENT_ID,
  enabled: import.meta.env.PROD,
})

// 개발 중에는 오류를 보내지 않는다. DSN 은 배포할 때 VITE_SENTRY_DSN 으로 넣는다
const monitoring = initMonitoring({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  enabled: import.meta.env.PROD,
  release: import.meta.env.VITE_RELEASE,
})

createRoot(
  document.getElementById('root')!,
  // 켜져 있을 때만 React 의 잡히지 않은 오류를 Sentry 로 넘긴다(꺼져 있으면 React 기본 콘솔 출력 그대로)
  monitoring
    ? {
        onUncaughtError: Sentry.reactErrorHandler(),
        onRecoverableError: Sentry.reactErrorHandler(),
      }
    : undefined,
).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
