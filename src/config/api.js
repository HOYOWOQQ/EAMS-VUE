// 根據環境自動選擇 API 地址
const isDev = import.meta.env.DEV

export const API_BASE_URL = isDev 
  ? 'http://localhost:8080/EAMS'           // 開發環境
  : 'https://campusplus.xyz/EAMS'         // 生產環境

console.log('當前 API 地址:', API_BASE_URL)