import { ref, onBeforeUnmount } from 'vue';
import notificationService from '@/services/notification.service';

export default function useNotifications() {
  const notifications = ref([]);
  const unreadCount = ref(0);
  const isLoading = ref(false);
  const isLoadingMore = ref(false);
  const hasMoreNotifications = ref(false);
  const activePopups = ref([]);
  const notificationPageNumber = ref(0);
  const notificationPageSize = 10;
  const notificationTotalItems = ref(0);
  const currentIsReadFilter = ref(undefined);
  let popupCounter = 0;
  let notificationSubscription = null;

  const normalizeNotification = (notification) => {
    if (!notification || typeof notification !== 'object') {
      return {
        id: Date.now(),
        content: 'New notification',
        createdAt: new Date().toISOString(),
        isRead: false,
      };
    }
    return {
      ...notification,
      content: notification.content || notification.message || 'New notification',
      createdAt: notification.createdAt || new Date().toISOString(),
      isRead: typeof notification.isRead === 'boolean' ? notification.isRead : false,
    };
  };

  const isPublicRoute = () => {
    return window.location.pathname.match(/^\/client-response\/\d+$|^\/client\/procurement\/[^/]+(?:\/.*)?$/);
  };

  const shouldSkipAuth = () => {
    return isPublicRoute() || !localStorage.getItem('accessToken');
  };

  const parseNotificationListing = (response) => {
    if (Array.isArray(response)) {
      return { list: response, totalItems: null };
    }
    if (!response || typeof response !== 'object') {
      return { list: [], totalItems: 0 };
    }

    const list =
      (Array.isArray(response.notifications) && response.notifications) ||
      (Array.isArray(response.items) && response.items) ||
      (Array.isArray(response.content) && response.content) ||
      [];

    const totalItems = typeof response.totalItems === 'number'
      ? response.totalItems
      : typeof response.totalElements === 'number'
        ? response.totalElements
        : typeof response.total === 'number'
          ? response.total
          : null;

    return { list, totalItems };
  };

  const mergeById = (existing, incoming) => {
    const seen = new Set(existing.map((item) => item.id));
    const appended = incoming.filter((item) => !seen.has(item.id));
    return [...existing, ...appended];
  };

  const fetchNotifications = async (isRead) => {
    if (shouldSkipAuth()) {
      notifications.value = [];
      hasMoreNotifications.value = false;
      notificationTotalItems.value = 0;
      return;
    }

    try {
      isLoading.value = true;
      currentIsReadFilter.value = isRead;
      notificationPageNumber.value = 0;

      const response = await notificationService.getNotifications(isRead, 0, notificationPageSize);
      const { list, totalItems } = parseNotificationListing(response);

      notifications.value = list;
      notificationTotalItems.value = typeof totalItems === 'number' ? totalItems : list.length;
      hasMoreNotifications.value = typeof totalItems === 'number'
        ? list.length < totalItems
        : list.length === notificationPageSize;
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      notifications.value = [];
      hasMoreNotifications.value = false;
      notificationTotalItems.value = 0;
    } finally {
      isLoading.value = false;
    }
  };

  const loadMoreNotifications = async () => {
    if (shouldSkipAuth() || isLoadingMore.value || !hasMoreNotifications.value) return;

    try {
      isLoadingMore.value = true;
      const nextPage = notificationPageNumber.value + 1;
      const response = await notificationService.getNotifications(currentIsReadFilter.value, nextPage, notificationPageSize);
      const { list, totalItems } = parseNotificationListing(response);

      notifications.value = mergeById(notifications.value, list);
      notificationPageNumber.value = nextPage;

      if (typeof totalItems === 'number') {
        notificationTotalItems.value = totalItems;
        hasMoreNotifications.value = notifications.value.length < totalItems;
      } else {
        hasMoreNotifications.value = list.length === notificationPageSize;
      }
    } catch (error) {
      console.error('Failed to load more notifications:', error);
    } finally {
      isLoadingMore.value = false;
    }
  };

  const fetchUnreadCount = async () => {
    if (shouldSkipAuth()) {
      unreadCount.value = 0;
      return;
    }

    try {
      const count = await notificationService.getUnreadCount();
      unreadCount.value = count || 0;
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
      unreadCount.value = 0;
    }
  };

  const showPopup = (notification) => {
    popupCounter += 1;
    const id = Date.now() * 1000 + popupCounter;
    activePopups.value.push({ id, notification });
    
    setTimeout(() => {
      removePopup(id);
    }, 5000);
  };

  const removePopup = (id) => {
    activePopups.value = activePopups.value.filter(popup => popup.id !== id);
  };

  const markAsRead = async (notificationId) => {
    if (shouldSkipAuth()) return;

    try {
      await notificationService.markAsRead(notificationId);
      notifications.value = notifications.value.map((notification) =>
        notification.id === notificationId ? { ...notification, isRead: true } : notification
      );
      await fetchUnreadCount();
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const setupWebSocket = async () => {
    if (shouldSkipAuth()) return;
    if (notificationSubscription && typeof notificationSubscription.unsubscribe === 'function') {
      if (notificationService.isWebSocketConnected()) return;
      notificationSubscription = null;
    }

    const subscription = await notificationService.listenForNewNotifications((newNotification) => {
      const normalized = normalizeNotification(newNotification);
      showPopup(normalized);

      const current = notifications.value;
      const withoutDuplicate = current.filter((item) => item.id !== normalized.id);
      notifications.value = [normalized, ...withoutDuplicate];
      notificationTotalItems.value = Math.max(notificationTotalItems.value + 1, notifications.value.length);

      fetchUnreadCount();
      
      const audio = new Audio('/notification-sound.mp3');
      audio.play().catch((e) => console.log('Audio play failed:', e));
    });
    notificationSubscription = subscription && typeof subscription.unsubscribe === 'function' ? subscription : null;
  };

  const cleanup = () => {
    if (notificationSubscription && typeof notificationSubscription.unsubscribe === 'function') {
      notificationSubscription.unsubscribe();
      notificationSubscription = null;
    }
    notificationService.disconnectWebSocket();
    activePopups.value = [];
  };

  onBeforeUnmount(cleanup);

  return {
    notifications,
    unreadCount,
    isLoading,
    isLoadingMore,
    hasMoreNotifications,
    activePopups,
    fetchNotifications,
    loadMoreNotifications,
    fetchUnreadCount,
    showPopup,
    removePopup,
    markAsRead,
    setupWebSocket,
    cleanup
  };
}