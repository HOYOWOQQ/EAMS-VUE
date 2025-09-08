// composables/useWebSocket.js - 完整修復版本，支持文件消息WebSocket
import { ref, onUnmounted, readonly } from 'vue'
import SockJS from 'sockjs-client'
import { Client } from '@stomp/stompjs'

// 正確的協議配置 - SockJS 需要使用 HTTP/HTTPS
const isDev = import.meta.env.DEV

export const WS_BASE_URL = isDev
  ? 'http://localhost:8080/EAMS'          // 開發環境：HTTP
  : 'https://campusplus.xyz/EAMS'         // 生產環境：HTTPS

console.log('🌐 當前 WebSocket 地址:', WS_BASE_URL)

// 正確的配置
export const getWebSocketUrl = () => {
  const protocol = isDev ? 'http' : 'https'  // 跟隨網站協議
  const host = isDev ? 'localhost:8080' : 'campusplus.xyz'
  
  return `${protocol}://${host}/EAMS/ws`
}

export function useWebSocket() {
  // WebSocket 狀態
  const isConnected = ref(false)
  const connectionStatus = ref('disconnected')
  const stompClient = ref(null)
  const currentUserId = ref(null)
  const currentUserRole = ref('')

  // 重連管理
  const reconnectAttempts = ref(0)
  const maxReconnectAttempts = 5
  const reconnectTimeout = ref(null)
  const isReconnecting = ref(false)

  // 事件回調函數存儲
  const messageCallbacks = ref([])
  const statusCallbacks = ref([])
  const typingCallbacks = ref([])
  const errorCallbacks = ref([])
  const connectedCallbacks = ref([])
  const disconnectedCallbacks = ref([])

  // 訂閱管理
  const subscriptions = ref(new Map())
  const roomSubscriptions = ref(new Set())

  // 簡化的JWT工具函數
  const getJwtToken = () => {
    const token = localStorage.getItem('jwtToken')
    if (!token) return null
    
    try {
      // 簡單檢查JWT格式和過期時間
      const parts = token.split('.')
      if (parts.length !== 3) return null
      
      // 處理URL-safe base64
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
      
      // 檢查過期時間
      if (payload.exp && Date.now() >= payload.exp * 1000) {
        console.warn('JWT Token 已過期')
        localStorage.removeItem('jwtToken')
        return null
      }
      
      return token
    } catch (error) {
      console.warn('JWT Token 無效:', error)
      localStorage.removeItem('jwtToken')
      return null
    }
  }

  // 等待連接建立的輔助方法
  const waitForConnection = () => {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (!isConnected.value) {
          console.error('❌ WebSocket 連接超時')
          reject(new Error('WebSocket 連接超時'))
        }
      }, 15000)

      const checkConnection = () => {
        if (isConnected.value) {
          clearTimeout(timeout)
          resolve(true)
        } else if (connectionStatus.value === 'error') {
          clearTimeout(timeout)
          reject(new Error('WebSocket 連接失敗'))
        } else {
          setTimeout(checkConnection, 100)
        }
      }
      
      checkConnection()
    })
  }

  // 重連調度器
  const scheduleReconnect = () => {
    if (isReconnecting.value) {
      console.log('⏰ 重連已在進行中，跳過')
      return
    }

    if (reconnectAttempts.value >= maxReconnectAttempts) {
      console.error('❌ 達到最大重連次數，停止重連')
      connectionStatus.value = 'error'
      isReconnecting.value = false
      return
    }

    if (reconnectTimeout.value) {
      clearTimeout(reconnectTimeout.value)
    }

    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.value), 30000)
    console.log(`⏰ ${delay}ms 後嘗試第 ${reconnectAttempts.value + 1} 次重連`)
    
    isReconnecting.value = true
    connectionStatus.value = 'connecting'
    
    reconnectTimeout.value = setTimeout(async () => {
      reconnectAttempts.value++
      
      if (currentUserId.value) {
        try {
          await connect(currentUserId.value, currentUserRole.value)
        } catch (error) {
          console.error('重連失敗:', error)
          // 繼續嘗試重連
          if (reconnectAttempts.value < maxReconnectAttempts) {
            scheduleReconnect()
          }
        } finally {
          isReconnecting.value = false
        }
      } else {
        isReconnecting.value = false
      }
    }, delay)
  }

  // 建立 WebSocket 連接（修正版本）
  const connect = async (userId, userRole = '') => {
    if (isConnected.value) {
      console.log('WebSocket 已連接')
      return true
    }

    // 清理之前的重連定時器
    if (reconnectTimeout.value) {
      clearTimeout(reconnectTimeout.value)
      reconnectTimeout.value = null
    }

    try {
      connectionStatus.value = 'connecting'
      currentUserId.value = userId
      currentUserRole.value = userRole

      console.log('🔗 開始建立 WebSocket 連接...', { userId, userRole })

      // 獲取JWT Token
      const token = getJwtToken()
      if (!token) {
        throw new Error('缺少有效的認證令牌')
      }

      // SockJS URL 使用 HTTP/HTTPS
      const sockjsUrl = getWebSocketUrl()
      console.log('🚀 SockJS URL:', sockjsUrl)

      // 創建 STOMP 客戶端
      stompClient.value = new Client({
        brokerURL: null,
        // SockJS factory 使用正確的 URL
        webSocketFactory: () => {
          console.log('🔌 創建 SockJS 連接:', sockjsUrl)
          return new SockJS(sockjsUrl)
        },
        connectHeaders: {
          userId: userId.toString(),
          userRole: userRole,
          // 添加 JWT Token到連接頭部
          Authorization: `Bearer ${token}`
        },
        debug: import.meta.env.DEV
          ? (str) => { console.log('🟢 STOMP Debug:', str) }
          : () => {},   
        reconnectDelay: 0, // 禁用自動重連，我們手動處理
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        // 連接成功回調
        onConnect: (frame) => {
          console.log('✅ WebSocket 連接成功:', frame)
          isConnected.value = true
          connectionStatus.value = 'connected'
          reconnectAttempts.value = 0 // 重置重連次數
          isReconnecting.value = false
          
          // 設定基本訂閱
          setupSubscriptions()
          
          // 通知後端用戶已連接
          notifyUserConnected()

          // 觸發連接成功回調
          connectedCallbacks.value.forEach(callback => {
            try {
              callback(frame)
            } catch (e) {
              console.error('連接回調執行失敗:', e)
            }
          })
        },

        // 連接錯誤回調
        onStompError: (frame) => {
          console.error('❌ WebSocket STOMP 錯誤:', frame)
          isConnected.value = false
          connectionStatus.value = 'error'
          
          const error = new Error(`STOMP 錯誤: ${frame.headers?.message || frame.body || '未知錯誤'}`)
          
          // 處理認證錯誤
          if (frame.headers?.message?.includes('401') || 
              frame.headers?.message?.includes('Unauthorized') ||
              frame.headers?.message?.includes('認證')) {
            console.warn('🔒 WebSocket 認證失敗，清除JWT Token')
            localStorage.removeItem('jwtToken')
            localStorage.removeItem('userInfo')
            
            errorCallbacks.value.forEach(callback => {
              try {
                callback(new Error('認證失敗，請重新登入'))
              } catch (e) {
                console.error('錯誤回調執行失敗:', e)
              }
            })
            return
          }
          
          // 其他錯誤，嘗試重連
          errorCallbacks.value.forEach(callback => {
            try {
              callback(error)
            } catch (e) {
              console.error('錯誤回調執行失敗:', e)
            }
          })
          
          scheduleReconnect()
        },

        // WebSocket錯誤
        onWebSocketError: (event) => {
          console.error('❌ WebSocket 底層錯誤:', event)
          connectionStatus.value = 'error'
          
          const error = new Error('WebSocket 底層連接錯誤')
          errorCallbacks.value.forEach(callback => {
            try {
              callback(error)
            } catch (e) {
              console.error('錯誤回調執行失敗:', e)
            }
          })
          
          scheduleReconnect()
        },

        // WebSocket 關閉處理
        onWebSocketClose: (event) => {
          console.log('🔌 WebSocket 連接關閉:', event.code, event.reason)
          isConnected.value = false
          
          // 根據關閉代碼決定是否重連
          if (event.code === 1000) {
            // 正常關閉
            connectionStatus.value = 'disconnected'
          } else {
            // 非正常關閉，嘗試重連
            connectionStatus.value = 'error'
            scheduleReconnect()
          }
        },

        // 連接關閉
        onDisconnect: () => {
          console.log('🔌 WebSocket 連接已關閉')
          isConnected.value = false
          connectionStatus.value = 'disconnected'
          
          // 清理訂閱
          subscriptions.value.clear()
          roomSubscriptions.value.clear()

          // 觸發斷開連接回調
          disconnectedCallbacks.value.forEach(callback => {
            try {
              callback()
            } catch (e) {
              console.error('斷開回調執行失敗:', e)
            }
          })
        }
      })

      // 開始連接
      console.log('🚀 開始激活 STOMP 連接...')
      stompClient.value.activate()
      
      // 等待連接建立
      await waitForConnection()

      return true

    } catch (error) {
      console.error('❌ WebSocket 連接失敗:', error)
      connectionStatus.value = 'error'
      isConnected.value = false
      isReconnecting.value = false
      
      errorCallbacks.value.forEach(callback => {
        try {
          callback(error)
        } catch (e) {
          console.error('錯誤回調執行失敗:', e)
        }
      })
      
      return false
    }
  }

  // 設定基本訂閱頻道
  const setupSubscriptions = () => {
    if (!stompClient.value || !isConnected.value) return

    try {
      console.log('📢 設定 WebSocket 基本訂閱...')

      // 訂閱全局公共頻道
      const publicSub = stompClient.value.subscribe('/topic/public', (message) => {
        const data = JSON.parse(message.body)
        console.log('📢 收到公共消息:', data)
        handleMessage(data)
      })
      subscriptions.value.set('public', publicSub)

      // 訂閱用戶專屬頻道
      if (currentUserId.value) {
        const userSub = stompClient.value.subscribe(`/user/${currentUserId.value}/queue/messages`, (message) => {
          const data = JSON.parse(message.body)
          console.log('📨 收到私人消息:', data)
          handleMessage(data)
        })
        subscriptions.value.set('user', userSub)
      }

      // 訂閱用戶狀態更新
      const statusSub = stompClient.value.subscribe('/topic/user.statusUpdate', (message) => {
        const data = JSON.parse(message.body)
        console.log('👤 用戶狀態更新:', data)
        handleStatusUpdate(data)
      })
      subscriptions.value.set('status', statusSub)

      // 訂閱用戶離線通知
      const offlineSub = stompClient.value.subscribe('/topic/user.disconnected', (message) => {
        const data = JSON.parse(message.body)
        console.log('🚪 用戶離線:', data)
        handleStatusUpdate({ ...data, status: 'offline' })
      })
      subscriptions.value.set('offline', offlineSub)

      console.log('✅ WebSocket 基本訂閱設定完成')
    } catch (error) {
      console.error('❌ 設定 WebSocket 訂閱失敗:', error)
    }
  }

  // 🔥 發送消息（支持文件消息廣播）
  const sendMessage = (roomId, messageData) => {
    if (!isConnected.value || !stompClient.value) {
      console.warn('WebSocket 未連接，無法發送消息')
      return false
    }

    try {
      const token = getJwtToken()
      
      // 🔥 檢查是否為文件廣播消息
      if (messageData.type === 'file-broadcast') {
        console.log('📁 發送文件消息廣播:', messageData)
        
        const destination = `/app/chat.broadcastFileMessage/${roomId}`
        const payload = {
          messageId: messageData.messageId,
          roomId: messageData.roomId
        }
        
        stompClient.value.publish({
          destination: destination,
          headers: {
            ...(token && { Authorization: `Bearer ${token}` })
          },
          body: JSON.stringify(payload)
        })
        
        console.log('📤 文件廣播消息已發送')
        return true
      }
      
      // 普通消息發送
      const destination = `/app/chat.sendMessage/${roomId}`
      const payload = {
        content: messageData.content,
        messageType: messageData.messageType || 'text',
        replyToId: messageData.replyToId || null
      }

      console.log('📤 發送消息到:', destination, payload)
      
      stompClient.value.publish({
        destination: destination,
        headers: {
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify(payload)
      })

      // 自動訂閱該房間的消息（如果還沒訂閱）
      subscribeToRoom(roomId)

      return true
    } catch (error) {
      console.error('❌ 發送消息失敗:', error)
      return false
    }
  }

  // 🔥 新增：專門的文件消息廣播方法
  const broadcastFileMessage = (roomId, messageId) => {
    if (!isConnected.value || !stompClient.value) {
      console.warn('WebSocket 未連接，無法廣播文件消息')
      return false
    }

    try {
      const token = getJwtToken()
      const destination = `/app/chat.broadcastFileMessage/${roomId}`
      const payload = {
        messageId: messageId,
        roomId: parseInt(roomId)
      }

      console.log('📁 廣播文件消息:', destination, payload)
      
      stompClient.value.publish({
        destination: destination,
        headers: {
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify(payload)
      })

      console.log('✅ 文件消息廣播成功')
      return true
    } catch (error) {
      console.error('❌ 廣播文件消息失敗:', error)
      return false
    }
  }

  // 訂閱聊天室頻道
  const subscribeToRoom = (roomId) => {
    if (!stompClient.value || !isConnected.value) {
      console.warn('WebSocket 未連接，無法訂閱房間')
      return false
    }

    const roomKey = `room_${roomId}`
    if (roomSubscriptions.value.has(roomKey)) {
      console.log(`房間 ${roomId} 已訂閱`)
      return true
    }

    try {
      const roomDestination = `/topic/room/${roomId}`
      const typingDestination = `/topic/room/${roomId}/typing`

      console.log(`🏠 訂閱房間 ${roomId} 的 WebSocket 頻道...`)

      // 訂閱房間消息
      const roomSub = stompClient.value.subscribe(roomDestination, (message) => {
        const data = JSON.parse(message.body)
        console.log(`📨 房間 ${roomId} 新消息:`, data)
        handleMessage(data)
      })

      // 訂閱房間打字狀態
      const typingSub = stompClient.value.subscribe(typingDestination, (message) => {
        const data = JSON.parse(message.body)
        console.log(`⌨️ 房間 ${roomId} 打字狀態:`, data)
        handleTypingStatus(data)
      })

      // 存儲訂閱
      subscriptions.value.set(`room_${roomId}`, roomSub)
      subscriptions.value.set(`typing_${roomId}`, typingSub)
      roomSubscriptions.value.add(roomKey)

      console.log(`✅ 成功訂閱房間 ${roomId}`)
      return true
    } catch (error) {
      console.error(`❌ 訂閱房間 ${roomId} 失敗:`, error)
      return false
    }
  }

  // 取消訂閱聊天室
  const unsubscribeFromRoom = (roomId) => {
    const roomKey = `room_${roomId}`
    
    try {
      // 取消房間消息訂閱
      const roomSub = subscriptions.value.get(`room_${roomId}`)
      if (roomSub) {
        roomSub.unsubscribe()
        subscriptions.value.delete(`room_${roomId}`)
      }

      // 取消打字狀態訂閱
      const typingSub = subscriptions.value.get(`typing_${roomId}`)
      if (typingSub) {
        typingSub.unsubscribe()
        subscriptions.value.delete(`typing_${roomId}`)
      }

      roomSubscriptions.value.delete(roomKey)
      console.log(`✅ 已取消訂閱房間 ${roomId}`)
    } catch (error) {
      console.error(`❌ 取消訂閱房間 ${roomId} 失敗:`, error)
    }
  }

  // 發送打字狀態
  const sendTypingStatus = (roomId, isTyping) => {
    if (!isConnected.value || !stompClient.value) {
      return false
    }

    try {
      const token = getJwtToken()
      
      stompClient.value.publish({
        destination: `/app/chat.typing/${roomId}`,
        headers: {
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({ isTyping: isTyping })
      })
      return true
    } catch (error) {
      console.error('❌ 發送打字狀態失敗:', error)
      return false
    }
  }

  // 更新用戶狀態
  const updateUserStatus = (status) => {
    if (!isConnected.value || !stompClient.value) {
      return false
    }

    try {
      const token = getJwtToken()
      
      stompClient.value.publish({
        destination: '/app/user.updateStatus',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({ status: status })
      })
      return true
    } catch (error) {
      console.error('❌ 更新用戶狀態失敗:', error)
      return false
    }
  }

  // 通知後端用戶已連接
  const notifyUserConnected = () => {
    if (!stompClient.value || !currentUserId.value) return

    try {
      const token = getJwtToken()
      
      stompClient.value.publish({
        destination: '/app/chat.addUser',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          senderId: currentUserId.value,
          sender: '用戶',
          type: 'JOIN'
        })
      })
      console.log('✅ 已通知後端用戶連接')
    } catch (error) {
      console.error('❌ 通知用戶連接失敗:', error)
    }
  }

  // 處理接收到的消息
  const handleMessage = (data) => {
    messageCallbacks.value.forEach(callback => {
      try {
        callback(data)
      } catch (e) {
        console.error('消息回調執行失敗:', e)
      }
    })
  }

  // 處理狀態更新
  const handleStatusUpdate = (data) => {
    statusCallbacks.value.forEach(callback => {
      try {
        callback(data)
      } catch (e) {
        console.error('狀態回調執行失敗:', e)
      }
    })
  }

  // 處理打字狀態
  const handleTypingStatus = (data) => {
    typingCallbacks.value.forEach(callback => {
      try {
        callback(data)
      } catch (e) {
        console.error('打字狀態回調執行失敗:', e)
      }
    })
  }

  // 改進的斷開方法
  const disconnect = () => {
    // 清理重連定時器
    if (reconnectTimeout.value) {
      clearTimeout(reconnectTimeout.value)
      reconnectTimeout.value = null
    }

    try {
      if (stompClient.value && isConnected.value) {
        console.log('🔌 正在斷開 WebSocket 連接...')
        
        // 清理所有訂閱
        subscriptions.value.forEach((subscription, key) => {
          try {
            subscription.unsubscribe()
          } catch (e) {
            console.error(`清理訂閱 ${key} 失敗:`, e)
          }
        })
        
        stompClient.value.deactivate()
      }
    } catch (error) {
      console.error('❌ 斷開 WebSocket 連接失敗:', error)
    } finally {
      // 重置所有狀態
      isConnected.value = false
      connectionStatus.value = 'disconnected'
      stompClient.value = null
      currentUserId.value = null
      currentUserRole.value = ''
      reconnectAttempts.value = 0
      isReconnecting.value = false
      subscriptions.value.clear()
      roomSubscriptions.value.clear()
      
      console.log('✅ WebSocket 狀態已重置')
    }
  }

  // 強制重連
  const reconnect = async () => {
    console.log('🔄 強制重新連接 WebSocket...')
    
    if (isReconnecting.value) {
      console.log('重連已在進行中')
      return false
    }
    
    if (isConnected.value) {
      disconnect()
    }
    
    // 等待一點時間再重連
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (currentUserId.value) {
      reconnectAttempts.value = 0 // 手動重連時重置計數
      return await connect(currentUserId.value, currentUserRole.value)
    }
    return false
  }

  // 事件監聽器註冊方法
  const onMessageReceived = (callback) => {
    messageCallbacks.value.push(callback)
    return () => {
      const index = messageCallbacks.value.indexOf(callback)
      if (index > -1) {
        messageCallbacks.value.splice(index, 1)
      }
    }
  }

  const onUserStatusChanged = (callback) => {
    statusCallbacks.value.push(callback)
    return () => {
      const index = statusCallbacks.value.indexOf(callback)
      if (index > -1) {
        statusCallbacks.value.splice(index, 1)
      }
    }
  }

  const onTypingStatusChanged = (callback) => {
    typingCallbacks.value.push(callback)
    return () => {
      const index = typingCallbacks.value.indexOf(callback)
      if (index > -1) {
        typingCallbacks.value.splice(index, 1)
      }
    }
  }

  const onError = (callback) => {
    errorCallbacks.value.push(callback)
    return () => {
      const index = errorCallbacks.value.indexOf(callback)
      if (index > -1) {
        errorCallbacks.value.splice(index, 1)
      }
    }
  }

  const onConnected = (callback) => {
    connectedCallbacks.value.push(callback)
    return () => {
      const index = connectedCallbacks.value.indexOf(callback)
      if (index > -1) {
        connectedCallbacks.value.splice(index, 1)
      }
    }
  }

  const onDisconnected = (callback) => {
    disconnectedCallbacks.value.push(callback)
    return () => {
      const index = disconnectedCallbacks.value.indexOf(callback)
      if (index > -1) {
        disconnectedCallbacks.value.splice(index, 1)
      }
    }
  }

  // 工具方法
  const getConnectionInfo = () => {
    return {
      isConnected: isConnected.value,
      status: connectionStatus.value,
      userId: currentUserId.value,
      userRole: currentUserRole.value,
      hasJwtToken: !!getJwtToken(),
      subscribedRooms: Array.from(roomSubscriptions.value),
      totalSubscriptions: subscriptions.value.size,
      reconnectAttempts: reconnectAttempts.value,
      maxReconnectAttempts,
      isReconnecting: isReconnecting.value
    }
  }

  const isRoomSubscribed = (roomId) => {
    return roomSubscriptions.value.has(`room_${roomId}`)
  }

  // 獲取STOMP客戶端（用於調試）
  const getStompClient = () => stompClient.value

  // 清理所有事件監聽器
  const clearAllCallbacks = () => {
    messageCallbacks.value = []
    statusCallbacks.value = []
    typingCallbacks.value = []
    errorCallbacks.value = []
    connectedCallbacks.value = []
    disconnectedCallbacks.value = []
  }

  // 檢查網絡狀態
  const checkNetworkStatus = () => {
    return navigator.onLine
  }

  // 檢查連接健康度
  const checkConnectionHealth = () => {
    return {
      isConnected: isConnected.value,
      hasValidToken: !!getJwtToken(),
      networkOnline: checkNetworkStatus(),
      reconnectAttempts: reconnectAttempts.value,
      isReconnecting: isReconnecting.value,
      lastError: null // 可以添加最後錯誤追蹤
    }
  }

  // 強制刷新連接
  const forceRefresh = async () => {
    console.log('🔄 強制刷新 WebSocket 連接...')
    
    // 重置所有狀態
    reconnectAttempts.value = 0
    isReconnecting.value = false
    
    if (reconnectTimeout.value) {
      clearTimeout(reconnectTimeout.value)
      reconnectTimeout.value = null
    }
    
    // 斷開並重新連接
    disconnect()
    
    if (currentUserId.value) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return await connect(currentUserId.value, currentUserRole.value)
    }
    
    return false
  }

  // 組件卸載時自動清理
  onUnmounted(() => {
    console.log('🧹 useWebSocket 組件卸載，清理資源...')
    disconnect()
    clearAllCallbacks()
  })

  // 返回 API
  return {
    // 狀態（只讀）
    isConnected: readonly(isConnected),
    connectionStatus: readonly(connectionStatus),
    currentUserId: readonly(currentUserId),
    currentUserRole: readonly(currentUserRole),
    reconnectAttempts: readonly(reconnectAttempts),
    maxReconnectAttempts,
    isReconnecting: readonly(isReconnecting),

    // 連接管理
    connect,
    disconnect,
    reconnect,
    forceRefresh,

    // 消息功能
    sendMessage,
    broadcastFileMessage, // 🔥 新增：文件消息廣播
    subscribeToRoom,
    unsubscribeFromRoom,
    sendTypingStatus,
    updateUserStatus,

    // 事件監聽
    onMessageReceived,
    onUserStatusChanged,
    onTypingStatusChanged,
    onError,
    onConnected,
    onDisconnected,

    // 工具方法
    getConnectionInfo,
    isRoomSubscribed,
    getStompClient,
    clearAllCallbacks,
    checkNetworkStatus,
    checkConnectionHealth
  }
}