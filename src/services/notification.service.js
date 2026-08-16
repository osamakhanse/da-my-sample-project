import api from './request-interceptor';
import websocketService from './websocket.service';

const NOTIFICATION_BASE_URL = '/api/v1/notifications';

const isPublicRoute = () => {
  return window.location.pathname.match(/^\/client-response\/\d+$|^\/client\/procurement\/[^/]+(?:\/.*)?$/);
};

const hasValidToken = () => {
  return !!localStorage.getItem('accessToken');
};

const shouldSkipAuth = () => {
  return isPublicRoute() || !hasValidToken();
};

const handleApiError = (error) => {
  console.error('API Error:', error);
  return null;
};

export default {
  async getNotifications(isRead, pageNumber = 0, pageSize = 10) {
    if (shouldSkipAuth()) return [];
    try {
      const params = { pageNumber, pageSize };
      if (typeof isRead === 'boolean') {
        params.isRead = isRead;
      }
      const response = await api.get(NOTIFICATION_BASE_URL, {
        params
      });
      return response.data || [];
    } catch (error) {
      return handleApiError(error) || [];
    }
  },

  async markAsRead(notificationId) {
    if (shouldSkipAuth()) return null;
    try {
      const response = await api.put(NOTIFICATION_BASE_URL, null, {
        params: { notificationId }
      });
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  async markAllAsRead() {
    if (shouldSkipAuth()) return null;
    try {
      const response = await api.put(NOTIFICATION_BASE_URL);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  async getUnreadCount() {
    if (shouldSkipAuth()) return 0;
    try {
      const response = await api.get(`${NOTIFICATION_BASE_URL}/count`);
      return response.data?.count || 0;
    } catch (error) {
      return handleApiError(error) || 0;
    }
  },

  async listenForNewNotifications(callback) {
  if (shouldSkipAuth()) {
    console.log('Skipping WebSocket - public route or no token');
    return { unsubscribe: () => {} };
  }

  try {
    // Get the token from localStorage
    const token = localStorage.getItem('accessToken');
    if (!token) {
      console.error('No access token found');
      return { unsubscribe: () => {} };
    }

    // Decode the token to get the jti (user ID)
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
      console.error('Invalid token format');
      return { unsubscribe: () => {} };
    }

    const payload = JSON.parse(atob(tokenParts[1]));
    const userId = payload.jti;
    
    if (!userId) {
      console.error('No user ID found in token');
      return { unsubscribe: () => {} };
    }

    if (!websocketService.isConnected()) {
      await websocketService.connect();
    }
    
    const subscription = await websocketService.subscribe(
      `/topic/notifications/${userId}`, 
      (message) => {
        try {
          console.log("notification", message);
          callback(message);
        } catch (e) {
          console.error('Notification parse error:', e);
        }
      }
    );

    return subscription || { unsubscribe: () => {} };
  } catch (error) {
    console.error('WebSocket setup error:', error);
    return { unsubscribe: () => {} };
  }
},

  isWebSocketConnected() {
    return websocketService.isConnected();
  },

  disconnectWebSocket() {
    if (!isPublicRoute()) {
      websocketService.disconnect();
    }
  }
};