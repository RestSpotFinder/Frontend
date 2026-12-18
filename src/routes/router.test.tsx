// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from './router'

vi.mock('../pages', () => ({
  NaverPage: () => {
    throw new Error('render bug')
  },
}))

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('router', () => {
  it('페이지가 그리다 던지면 안내 화면을 보여 주고 onError 로 넘긴다', async () => {
    const onError = vi.fn()
    const container = document.createElement('div')
    const root = createRoot(container)
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await act(async () => {
      root.render(
        <RouterProvider
          router={createMemoryRouter(routes)}
          onError={onError}
        />,
      )
    })

    expect(container.textContent).toContain('새로고침')
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'render bug' }),
      expect.anything(),
    )
    root.unmount()
  })
})
