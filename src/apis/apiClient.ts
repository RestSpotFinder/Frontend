import axios from 'axios'

// VITE_API_BASE_URL 로 서버 주소를 바꿀 수 있다 (예: 로컬 백엔드 http://localhost:8080/api)
const apiClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ??
    (import.meta.env.DEV
      ? 'http://101.101.208.202:8080/api'
      : 'https://www.restspotfinder.kr/api'),
  timeout: 15000,
})

export default apiClient
