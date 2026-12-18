import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import * as Sentry from '@sentry/react'
import { NavermapsProvider } from 'react-naver-maps'
import { RouterProvider } from 'react-router-dom'
import { NAVER_MAP_KEY_ID } from './lib/naverMap'
import ErrorFallback from './components/ErrorFallback'
import { reportError } from './lib/monitoring'
import { router } from './routes'

const queryClient = new QueryClient({
  // 쿼리 키 첫 칸만 남긴다(나머지에 검색어·ID 가 들어 있다)
  queryCache: new QueryCache({
    onError: (error, query) => reportError(error, String(query.queryKey[0])),
  }),
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <NavermapsProvider ncpKeyId={NAVER_MAP_KEY_ID}>
        <div className="h-dvh">
          <Sentry.ErrorBoundary fallback={<ErrorFallback />}>
            <RouterProvider router={router} />
          </Sentry.ErrorBoundary>
        </div>
      </NavermapsProvider>
    </QueryClientProvider>
  )
}

export default App
