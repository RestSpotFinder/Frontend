import { createBrowserRouter, RouteObject } from 'react-router-dom'
import ErrorFallback from '@/components/ErrorFallback'
import { NaverPage } from '../pages'
import { PATH } from './constants'
import Layout from './Layout'

/** 화면을 그리다 난 오류는 React Router 가 먼저 잡는다. errorElement 가 안내 화면을 보여 준다 */
export const routes: RouteObject[] = [
  {
    path: PATH.MAIN,
    element: <Layout />,
    errorElement: <ErrorFallback />,
    children: [
      {
        path: PATH.MAIN,
        element: <NaverPage />,
      },
    ],
  },
]

const router = createBrowserRouter(routes)

export default router
