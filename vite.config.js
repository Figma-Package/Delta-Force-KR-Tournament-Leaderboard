import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' 로 두면 user.github.io/<repo>/ 하위 경로에서도,
// 커스텀 도메인 루트에서도 자산 경로가 그대로 맞습니다.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: { input: ['index.html', 'admin/index.html'] },
  },
})
