import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { initAnalytics } from './lib/analytics'
import './index.css'

// GA4 측정 ID 는 공개 값이다. 배포 환경에서 VITE_GA_ID 로 바꿀 수 있다
const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_ID || 'G-PE3DGFT69X'

// 개발 중에는 GA 를 불러오지 않는다(운영 데이터에 섞이지 않게)
initAnalytics({
  measurementId: GA_MEASUREMENT_ID,
  enabled: import.meta.env.PROD,
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
