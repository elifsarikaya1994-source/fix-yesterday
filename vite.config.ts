import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/fix-yesterday/',
  plugins: [react()],
})
