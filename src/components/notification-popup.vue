<template>
  <transition name="notification">
    <div
      v-if="visible"
      class="relative max-w-xs w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
    >
      <div class="p-4">
        <div class="flex items-start">
          <div class="flex-shrink-0">
            <div class="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <icon-bell-bing class="text-blue-500 dark:text-blue-400 w-5 h-5" />
            </div>
          </div>
          <div class="ml-3 flex-1 pt-1">
            <p class="text-sm font-medium text-gray-900 dark:text-white">
              {{ notification.content }}
            </p>
            <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {{ formatDate(notification.createdAt) }}
            </p>
          </div>
          <button 
            @click="closeNotification" 
            class="ml-4 flex-shrink-0 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            aria-label="Close notification"
          >
            <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path>
            </svg>
          </button>
        </div>
      </div>
      <div 
        class="h-1 bg-blue-500/30" 
        :style="{ width: `${progress}%` }"
      ></div>
    </div>
  </transition>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  notification: {
    type: Object,
    required: true
  },
  duration: {
    type: Number,
    default: 15000 // 15 seconds
  }
});

const emit = defineEmits(['dismiss']);

const visible = ref(true);
const progress = ref(100);
let progressInterval;
let dismissTimeout;

const formatDate = (dateString) => {
  if (!dateString) return 'Invalid date';
  const utcString = dateString.endsWith('Z') ? dateString : dateString + 'Z';
  return new Date(utcString).toLocaleString(undefined, { hour12: true });
};

const closeNotification = () => {
  clearInterval(progressInterval);
  clearTimeout(dismissTimeout);
  visible.value = false;
  emit('dismiss');
};

const startAutoDismiss = () => {
  const startTime = Date.now();
  
  // Update progress bar
  progressInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    progress.value = Math.max(0, 100 - (elapsed / props.duration) * 100);
    
    if (progress.value <= 0) {
      clearInterval(progressInterval);
    }
  }, 50);

  // Auto-dismiss after duration
  dismissTimeout = setTimeout(() => {
    closeNotification();
  }, props.duration);
};

onMounted(() => {
  startAutoDismiss();
});

onBeforeUnmount(() => {
  clearInterval(progressInterval);
  clearTimeout(dismissTimeout);
});
</script>

<style>
.notification-enter-active,
.notification-leave-active {
  transition: all 0.3s ease;
}
.notification-enter-from,
.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
</style>