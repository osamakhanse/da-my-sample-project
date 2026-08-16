<template>
    <header class="z-[110]" :class="{ dark: store.semidark && store.menu === 'horizontal' }">
        <div class="shadow-sm">
            <div class="relative bg-white flex w-full items-center px-5 py-2.5 dark:bg-[#0e1726]">
                <div class="horizontal-logo flex lg:hidden justify-between items-center ltr:mr-2 rtl:ml-2">
                    <router-link to="/" class="main-logo flex items-center shrink-0">
                        <img class="w-8 ltr:-ml-1 rtl:-mr-1 inline" src="/assets/images/logo.png" alt="" />
                    </router-link>

                    <a href="javascript:;"
                        class="collapse-icon flex-none dark:text-[#d0d2d6] hover:text-primary dark:hover:text-primary flex lg:hidden ltr:ml-2 rtl:mr-2 p-2 rounded-full bg-white-light/40 dark:bg-dark/40 hover:bg-white-light/90 dark:hover:bg-dark/60"
                        @click="store.toggleSidebar()">
                        <icon-menu class="w-5 h-5" />
                    </a>
                </div>
                <div
                    class="sm:flex-1 ltr:sm:ml-0 ltr:ml-auto sm:rtl:mr-0 rtl:mr-auto flex items-center space-x-1.5 lg:space-x-2 rtl:space-x-reverse dark:text-[#d0d2d6]">
                    <div class="sm:ltr:mr-auto sm:rtl:ml-auto">
                        <form
                            class="sm:relative absolute inset-x-0 sm:top-0 top-1/2 sm:translate-y-0 -translate-y-1/2 sm:mx-0 mx-4 z-10 sm:block hidden"
                            :class="{ '!block': search }" @submit.prevent="search = false">
                            <div class="relative">
                                <input type="text"
                                    class="form-input ltr:pl-9 rtl:pr-9 ltr:sm:pr-4 rtl:sm:pl-4 ltr:pr-9 rtl:pl-9 peer sm:bg-transparent bg-gray-100 placeholder:tracking-widest"
                                    placeholder="Search..." />
                                <button type="button"
                                    class="absolute w-9 h-9 inset-0 ltr:right-auto rtl:left-auto appearance-none peer-focus:text-primary">
                                    <icon-search class="mx-auto" />
                                </button>
                                <button type="button"
                                    class="hover:opacity-80 sm:hidden block absolute top-1/2 -translate-y-1/2 ltr:right-2 rtl:left-2"
                                    @click="search = false">
                                    <icon-x-circle />
                                </button>
                            </div>
                        </form>

                        <button type="button"
                            class="search_btn sm:hidden p-2 rounded-full bg-white-light/40 dark:bg-dark/40 hover:bg-white-light/90 dark:hover:bg-dark/60"
                            @click="search = !search">
                            <icon-search class="w-4.5 h-4.5 mx-auto dark:text-[#d0d2d6]" />
                        </button>
                    </div>
                    <button
                        v-if="canViewLeads()"
                        type="button"
                        class="relative block p-2 rounded-full bg-white-light/40 dark:bg-dark/40 hover:text-primary hover:bg-white-light/90 dark:hover:bg-dark/60"
                        :title="unopenedLeadsCount > 0 ? `Unopened leads (${unopenedLeadsCount})` : 'Open leads inbox'"
                        aria-label="Open leads inbox"
                        @click="openLeadsInbox"
                    >
                        <IconMail class="w-5 h-5 shrink-0" />
                        <span
                            v-if="unopenedLeadsCount > 0"
                            class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] leading-[18px] font-semibold text-center"
                        >
                            {{ unopenedLeadsBadgeText }}
                        </span>
                    </button>
                    <div class="flex items-center" role="group" aria-label="Theme">
                        <a href="javascript:;" v-show="store.theme === 'light'"
                            class="flex items-center p-2 rounded-full bg-white-light/40 dark:bg-dark/40 hover:text-primary hover:bg-white-light/90 dark:hover:bg-dark/60"
                            aria-label="Change theme (currently light). Switch to dark."
                            title="Switch to dark theme"
                            @click="store.toggleTheme('dark')">
                            <IconSun class="w-5 h-5 shrink-0" />
                        </a>
                        <a href="javascript:;" v-show="store.theme === 'dark'"
                            class="flex items-center p-2 rounded-full bg-white-light/40 dark:bg-dark/40 hover:text-primary hover:bg-white-light/90 dark:hover:bg-dark/60"
                            aria-label="Change theme (currently dark). Switch to system."
                            title="Switch to system theme"
                            @click="store.toggleTheme('system')">
                            <IconMoon class="w-5 h-5 shrink-0" />
                        </a>
                        <a href="javascript:;" v-show="store.theme === 'system'"
                            class="flex items-center p-2 rounded-full bg-white-light/40 dark:bg-dark/40 hover:text-primary hover:bg-white-light/90 dark:hover:bg-dark/60"
                            aria-label="Change theme (currently system). Switch to light."
                            title="Switch to light theme"
                            @click="store.toggleTheme('light')">
                            <IconLaptop class="w-5 h-5 shrink-0" />
                        </a>
                    </div>
                    <!-- Notification popups -->
                    <teleport to="body">
                        <div class="fixed right-4 top-16 z-[400] space-y-2 pointer-events-auto">
                            <NotificationPopup
                                v-for="popup in activePopups"
                                :key="popup.id"
                                :notification="popup.notification"
                                @dismiss="removePopup(popup.id)"
                                @click="handlePopupClick(popup)"
                            />
                        </div>
                    </teleport>
                    <div ref="notificationBellRef" class="dropdown shrink-0">
                        <button
                            type="button"
                            class="relative block p-2 rounded-full bg-white-light/40 dark:bg-dark/40 hover:text-primary hover:bg-white-light/90 dark:hover:bg-dark/60"
                            aria-label="Open notifications"
                            :title="unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'"
                            @click="toggleNotificationPanel"
                        >
                            <IconBellBing class="w-5 h-5 shrink-0" />

                            <span v-if="unreadCount > 0" class="flex absolute w-3 h-3 ltr:right-0 rtl:left-0 top-0">
                                <span
                                    class="animate-ping absolute ltr:-left-[3px] rtl:-right-[3px] -top-[3px] inline-flex h-full w-full rounded-full bg-success/50 opacity-75"></span>
                                <span class="relative inline-flex rounded-full w-[6px] h-[6px] bg-success"></span>
                            </span>
                        </button>
                    </div>
                    <teleport to="body">
                    <div
                        v-if="notificationPanelOpen"
                        ref="notificationPanelRef"
                        class="notification-panel fixed right-4 top-16 z-[500] w-[300px] sm:w-[350px] max-h-[70vh] overflow-y-auto bg-white dark:bg-[#0e1726] border border-[#e0e6ed] dark:border-[#1b2e4b] rounded-xl shadow-[0_16px_40px_rgba(31,45,61,0.18)] divide-y dark:divide-white/10"
                        @scroll.passive="handleNotificationListScroll"
                    >
                        <div class="flex items-center px-4 py-2 justify-between font-semibold">
                            <h4 class="text-lg">Notification</h4>
                            <template v-if="unreadCount > 0">
                                <span class="badge bg-primary/80">{{ unreadCount }} New</span>
                            </template>
                        </div>

                        <template v-if="isLoading">
                            <div class="dark:text-white-light/90">
                                <div class="group flex items-center justify-center px-4 py-8">
                                    <span class="animate-spin border-2 border-primary border-l-transparent rounded-full w-5 h-5"></span>
                                </div>
                            </div>
                        </template>

                        <template v-else>
                            <template v-for="notification in notifications" :key="notification.id">
                                <div
                                    class="dark:text-white-light/90 hover:bg-gray-100 dark:hover:bg-dark/60 cursor-pointer"
                                    @click="handleNotificationClick(notification.id)"
                                >
                                    <div class="group flex items-center px-4 py-2">
                                        <div class="grid place-content-center rounded">
                                            <div class="w-12 h-12 relative">
                                                <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                                                    <icon-bell-bing class="text-primary w-6 h-6" />
                                                </div>
                                                <span v-if="!notification.isRead" class="bg-success w-2 h-2 rounded-full block absolute right-[6px] bottom-0"></span>
                                            </div>
                                        </div>
                                        <div class="ltr:pl-3 rtl:pr-3 flex flex-auto">
                                            <div class="ltr:pr-3 rtl:pl-3">
                                                <h6 v-html="notification.content"></h6>
                                                <span class="text-xs block font-normal dark:text-gray-500">{{ formatDate(notification.createdAt) }}</span>
                                                <span v-if="notification.projectId" class="text-xs block font-normal text-primary">
                                                    {{ notification.content }}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </template>

                            <template v-if="notifications.length && isLoadingMore">
                                <div class="group flex items-center justify-center px-4 py-4">
                                    <span class="animate-spin border-2 border-primary border-l-transparent rounded-full w-4 h-4"></span>
                                </div>
                            </template>

                            <template v-if="!isLoading && !notifications.length">
                                <div class="!grid place-content-center text-lg min-h-[200px]">
                                    <div class="mx-auto ring-4 ring-primary/30 rounded-full mb-4 text-primary">
                                        <icon-info-circle :fill="true" class="w-10 h-10" />
                                    </div>
                                    No notifications available.
                                </div>
                            </template>
                        </template>
                    </div>
                    </teleport>
                    <div class="dropdown shrink-0">
                        <Popper :placement="store.rtlClass === 'rtl' ? 'bottom-end' : 'bottom-start'" offsetDistance="8"
                            class="!block align-middle">
                            <button type="button" class="relative group block">
                                <img class="w-9 h-9 rounded-full object-cover saturate-50 group-hover:saturate-100"
                                    src="/assets/images/user-profile.jpeg" alt="" />
                            </button>
                            <template #content="{ close }">
                                <ul
                                    class="text-dark dark:text-white-dark !py-0 w-[230px] font-semibold dark:text-white-light/90">
                                    <li>
                                        <div class="flex items-center px-4 py-4">
                                            <div class="flex-none">
                                                <img class="rounded-md w-10 h-10 object-cover"
                                                    src="/assets/images/user-profile.jpeg" alt="" />
                                            </div>
                                            <div class="ltr:pl-4 rtl:pr-4 truncate min-w-0">
                                                <h4 class="text-base truncate">
                                                    {{ currentUser?.name || 'User' }}
                                                </h4>
                                                <p v-if="currentUser?.roleName" class="text-xs font-normal text-gray-500 dark:text-white-dark/70 truncate">
                                                    {{ currentUser.roleName }}
                                                </p>
                                            </div>
                                        </div>
                                    </li>
                                    <li v-if="canEditSmtpSettings()">
                                        <router-link to="/settings/smtp" class="!py-3" @click="close">
                                            <icon-settings class="w-4.5 h-4.5 ltr:mr-2 rtl:ml-2 shrink-0" />
                                            Settings
                                        </router-link>
                                    </li>
                                    <li class="border-t border-white-light dark:border-white-light/10"
                                        @click="logout()">
                                        <a href="javascript:;" class="text-danger !py-3">
                                            <icon-logout class="w-4.5 h-4.5 ltr:mr-2 rtl:ml-2 rotate-90 shrink-0" />
                                            Sign Out
                                        </a>
                                    </li>
                                </ul>
                            </template>
                        </Popper>
                    </div>
                </div>
            </div>
        </div>
    </header>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, Ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAppStore } from '@/stores/index';
import { AuthService } from '../../services/auth-service';
import api, { beginAuthSessionLogout, clearAuthSession } from '@/services/request-interceptor';
import notificationService from '@/services/notification.service';
import useNotifications from '@/composables/useNotifications.js';
import websocketService from '@/services/websocket.service';
import NotificationPopup from '@/components/notification-popup.vue';
import IconMenu from '@/components/icon/icon-menu.vue';
import IconSun from '@/components/icon/icon-sun.vue';
import IconMoon from '@/components/icon/icon-moon.vue';
import IconLaptop from '@/components/icon/icon-laptop.vue';
import IconBellBing from '@/components/icon/icon-bell-bing.vue';
import IconMail from '@/components/icon/icon-mail.vue';
import IconSettings from '@/components/icon/icon-settings.vue';
import { canEditSmtpSettings, canViewLeads } from '@/utils/permissions';

// Define interfaces
interface Notification {
  id: number;
  message: string;
  isRead: boolean;
  createdAt: string;
  projectId?: number;
  content?: string;
}

interface Popup {
  id: number;
  notification: Notification;
}

interface CurrentUser {
  name: string;
  roleName?: string;
}

const store = useAppStore();
const router = useRouter();
const search = ref(false);
const currentUser = ref<CurrentUser | null>(null);
const unopenedLeadsCount = ref(0);
const notificationPanelOpen = ref(false);
const notificationPanelRef = ref<HTMLElement | null>(null);
const notificationBellRef = ref<HTMLElement | null>(null);
const seenNotificationIds = new Set<number | string>();
let leadsCountSubscription: { unsubscribe: () => void } | null = null;

// Get user ID from JWT (same pattern as timesheet/taskboard)
const getUserIdFromToken = (): number | null => {
  try {
    const token = localStorage.getItem('accessToken');
    if (!token) return null;
    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload));
    return parseInt(decoded.jti) || null;
  } catch {
    return null;
  }
};

const fetchCurrentUser = async () => {
  const userId = getUserIdFromToken();
  if (!userId) return;
  try {
    const response = await api.get<{ name: string; roleName?: string }>(`/api/v1/users/${userId}`);
    const data = response.data;
    currentUser.value = { name: data.name || 'User', roleName: data.roleName };
  } catch (err) {
    console.error('Failed to fetch current user:', err);
    currentUser.value = null;
  }
};

const parseUnopenedLeadsCount = (payload: unknown): number => {
  if (typeof payload === 'number') return Math.max(0, payload);
  if (Array.isArray(payload)) return payload.length;
  if (!payload || typeof payload !== 'object') return 0;
  const record = payload as Record<string, unknown>;
  const countRaw = record.count ?? record.unopenedCount ?? record.total ?? record.totalItems;
  const parsed = Number(countRaw);
  if (Number.isFinite(parsed)) return Math.max(0, parsed);
  const leads = record.leads;
  if (Array.isArray(leads)) return leads.length;
  return 0;
};

const fetchUnopenedLeadsCount = async () => {
  try {
    const { data } = await api.get<unknown>('/api/v1/leads/unopened');
    unopenedLeadsCount.value = parseUnopenedLeadsCount(data);
  } catch (error) {
    console.error('Failed to fetch unopened leads count:', error);
    unopenedLeadsCount.value = 0;
  }
};

const subscribeUnopenedLeadsCount = async () => {
  try {
    if (!websocketService.isConnected()) {
      await websocketService.connect();
    }
    leadsCountSubscription?.unsubscribe();
    leadsCountSubscription = websocketService.subscribe('/topic/leads/unopened-count', (message: unknown) => {
      unopenedLeadsCount.value = parseUnopenedLeadsCount(message);
    });
  } catch (error) {
    console.error('Failed to subscribe unopened lead count:', error);
  }
};

const openLeadsInbox = async () => {
  notificationPanelOpen.value = false;
  await router.push({ path: '/apps/crm/leads', query: { unread: '1' } });
};

const unopenedLeadsBadgeText = computed(() => {
  if (unopenedLeadsCount.value > 99) return '99+';
  return String(unopenedLeadsCount.value);
});

// Type the useNotifications composable return values
const {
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
}: {
  notifications: Ref<Notification[]>;
  unreadCount: Ref<number>;
  isLoading: Ref<boolean>;
  isLoadingMore: Ref<boolean>;
  hasMoreNotifications: Ref<boolean>;
  activePopups: Ref<Popup[]>;
  fetchNotifications: (isRead?: boolean) => Promise<void>;
  loadMoreNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  showPopup: (notification: Notification) => void;
  removePopup: (id: number) => void;
  markAsRead: (id: number) => Promise<void>;
  setupWebSocket: () => Promise<void>;
  cleanup: () => void;
} = useNotifications();

// Handle popup click
const handlePopupClick = async (popup: Popup) => {
  await markAsRead(popup.notification.id);
  removePopup(popup.id);
};

const closeNotificationPanel = () => {
  notificationPanelOpen.value = false;
};

const toggleNotificationPanel = async () => {
  notificationPanelOpen.value = !notificationPanelOpen.value;
  if (notificationPanelOpen.value) {
    await fetchNotifications();
  }
};

const handleNotificationClick = async (id: number) => {
  await markAsRead(id);
  closeNotificationPanel();
};

const handleNotificationPanelOutsideClick = (event: MouseEvent) => {
  if (!notificationPanelOpen.value) return;
  const target = event.target as Node | null;
  if (target && notificationPanelRef.value?.contains(target)) return;
  if (target && notificationBellRef.value?.contains(target)) return;
  closeNotificationPanel();
};

const handleNotificationPanelEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    closeNotificationPanel();
  }
};

const handleNotificationListScroll = (event: Event) => {
  if (isLoading.value || isLoadingMore.value || !hasMoreNotifications.value) return;
  const element = event.target as HTMLElement | null;
  if (!element) return;
  const threshold = 28;
  const distanceToBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
  if (distanceToBottom <= threshold) {
    void loadMoreNotifications();
  }
};

// Format date - backend sends UTC without Z; parse as UTC, display in GMT
const formatDate = (dateString: string) => {
  try {
    if (!dateString) return 'Invalid date';
    const utcString = dateString.endsWith('Z') ? dateString : dateString + 'Z';
    const date = new Date(utcString);
    return isNaN(date.getTime()) ? 'Invalid date' : date.toLocaleString(undefined, { hour12: true });
  } catch (e) {
    console.error('Date formatting error:', e);
    return 'Invalid date';
  }
};



const isPublicRoute = () => {
  // Must include nested client portal paths (/rooms, /lines) — not only /client/procurement/:uuid
  return window.location.pathname.match(/^\/client-response\/\d+$|^\/client\/procurement\/[^/]+(?:\/.*)?$/);
};

const initializeWebSocket = async () => {
  if (isPublicRoute()) return;

  try {
    await fetchUnreadCount();
    if (canViewLeads()) {
      await fetchUnopenedLeadsCount();
      await subscribeUnopenedLeadsCount();
    }
    // Always setup notification topic subscription; websocket may already
    // be connected by other realtime features (leads/emails).
    await setupWebSocket();
  } catch (error) {
    console.error('Notification initialization failed:', error);
  }
};

onMounted(async () => {
  document.addEventListener('mousedown', handleNotificationPanelOutsideClick);
  document.addEventListener('keydown', handleNotificationPanelEscape);
  if (!isPublicRoute()) {
    await initializeWebSocket();
    await fetchCurrentUser();
  }
  const firstNotificationId = notifications.value[0]?.id;
  if (firstNotificationId !== undefined && firstNotificationId !== null) {
    seenNotificationIds.add(firstNotificationId);
  }
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleNotificationPanelOutsideClick);
  document.removeEventListener('keydown', handleNotificationPanelEscape);
  leadsCountSubscription?.unsubscribe();
  leadsCountSubscription = null;
  cleanup();
});

watch(
  () => notifications.value[0]?.id,
  (nextId, prevId) => {
    if (nextId === undefined || nextId === null) return;
    if (seenNotificationIds.has(nextId)) return;

    const latest = notifications.value[0];
    if (!latest) return;

    if (prevId !== undefined && prevId !== null) {
      const alreadyActive = activePopups.value.some((popup) => popup.notification?.id === nextId);
      if (!alreadyActive) {
        showPopup(latest);
      }
    }

    seenNotificationIds.add(nextId);
  }
);

// Logout handler
const logout = async () => {
  // Block in-flight refresh from writing tokens back after logout clears them
  beginAuthSessionLogout();
  try {
    await AuthService.logout();
  } catch (error) {
    console.error("Logout failed:", error);
  } finally {
    currentUser.value = null;
    clearAuthSession();
    try { cleanup(); } catch (e) { /* ignore cleanup errors */ }
    // Full reload matches post-refresh behavior: auth layout without sidebar
    window.location.assign(router.resolve({ path: '/auth/boxed-signin' }).href);
  }
};
</script>
