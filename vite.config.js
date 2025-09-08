import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import history from 'connect-history-api-fallback'

// https://vite.dev/config/
export default defineConfig({
  appType: 'spa',
  plugins: [vue()],
  
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  
  // 修復 sockjs-client 的 global 問題
  define: {
    global: 'globalThis',
  },
  
  // 開發服務器配置
  server: {
    port: 5173,
    // host:true, // ✅ 允許 ngrok domain
    // hmr: false,
    // allowedHosts: [
    //   '893aa3b1ffc9.ngrok-free.app',
    //   '.ngrok-free.app', // 允許所有 ngrok-free.app 子域名
    //   '.ngrok.io',       // 如果使用其他 ngrok 域名
    //   'localhost'
    // ],
    proxy: {
      // HTTP API 代理
      '/EAMS/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('API 代理錯誤:', err);
          });
        }
      },
      // WebSocket 代理
      '/EAMS/ws': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        ws: true,  // 啟用 WebSocket 代理
        secure: false,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('WebSocket 代理錯誤:', err);
          });
          proxy.on('proxyReqWs', (proxyReq, req, socket) => {
            console.log('WebSocket 代理請求:', req.url);
          });
        }
      }
    } 
  },
  
  // 優化依賴處理
  optimizeDeps: {
    include: ['sockjs-client', '@stomp/stompjs'],
    exclude: []
  },
  
  // 構建配置
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // 將 WebSocket 相關庫打包到單獨的 chunk
          'websocket-libs': ['sockjs-client', '@stomp/stompjs']
        }
      }
    }
  }
})

// API 基礎 URL 配置
export const API_BASE_URL = 'http://localhost:8080/EAMS'