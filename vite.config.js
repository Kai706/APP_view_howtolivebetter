import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// base 用相对路径：同一份构建既能放在 GitHub Pages 的子路径下，也能被 Capacitor 打进安卓 App
export default defineConfig({
  base: './',
  plugins: [preact()],
  // 打包时间：App 用它判断 GitHub 上有没有比自己新的版本
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
  build: {
    outDir: 'dist',
    target: 'es2020',
    sourcemap: false,
  },
  server: { host: true },
});
