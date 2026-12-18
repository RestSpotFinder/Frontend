declare global {
  interface Window {
    dataLayer: unknown[]
    gtag: (...args: unknown[]) => void
  }

  function gtag(...args: unknown[]): void
}

export {}
