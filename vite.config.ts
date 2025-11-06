import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': '/src'
    }
  },
  // 配置环境变量，允许访问LANGSMITH_开头的变量
  envPrefix: ['VITE_', 'LANGSMITH_']
})
