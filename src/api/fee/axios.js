import axios from 'axios';

// 建立 Axios 實例
const api = axios.create({
baseURL: 'http://localhost:8080/EAMS/', // 換成你的後端 API 基本路徑
  timeout: 5000 
});

// 請求攔截器：每次發送 API 前自動加上 token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jwtToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

// 回應攔截器：統一錯誤處理
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      console.error("未授權，請重新登入");
    }
    return Promise.reject(error);
  }
);

export default api;