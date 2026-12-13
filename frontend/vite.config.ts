import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // 로컬에서는 /api 요청을 Spring Boot로 넘긴다. 8080이 쓰이고 있으면
    // 백엔드는 SERVER_PORT, 여기는 API_PORT로 같은 포트를 준다.
    proxy: {
      '/api': `http://localhost:${process.env.API_PORT ?? 8080}`,
    },
  },
})
