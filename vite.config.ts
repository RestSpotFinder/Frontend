import { sentryVitePlugin } from '@sentry/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vite'
import svgr from 'vite-plugin-svgr'

// 배포(CI)에서 SENTRY_AUTH_TOKEN 이 있을 때만 소스맵을 만들어 Sentry 에 올린다.
// 올린 뒤 dist 에서는 지워서, EC2 로 복사되는 파일에 원본 코드가 남지 않게 한다
const uploadSourcemaps = Boolean(process.env.SENTRY_AUTH_TOKEN)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    svgr(),
    tailwindcss(),
    sentryVitePlugin({
      disable: !uploadSourcemaps,
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      release: { name: process.env.VITE_RELEASE },
      sourcemaps: { delete: true },
      telemetry: false,
    }),
  ],
  resolve: {
    alias: [{ find: '@', replacement: '/src' }],
  },
  server: {
    watch: {
      usePolling: true,
    },
  },
})
