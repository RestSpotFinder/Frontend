import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NavermapsProvider } from 'react-naver-maps'
import { RouterProvider } from 'react-router-dom'
import { NAVER_MAP_KEY_ID } from './lib/naverMap'
import { router } from './routes'

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <NavermapsProvider ncpKeyId={NAVER_MAP_KEY_ID}>
        <div className="h-dvh">
          <RouterProvider router={router} />
        </div>
      </NavermapsProvider>
    </QueryClientProvider>
  )
}

export default App
