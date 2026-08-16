<template>
  <div class="panel px-0 flex-1 py-4 bg-gray-50">
    <!-- Form Header -->
    <div class="flex items-center justify-between mb-6 bg-white p-4 rounded-lg shadow-sm">
      <div>
        <h1 class="text-2xl font-semibold text-gray-800">
          Non-Billable Task Details
        </h1>
        <div class="text-sm text-gray-500 mt-1">
          {{ taskData.taskNumber }}
        </div>
      </div>
      <div class="flex items-center space-x-2">
        <button
          type="button"
          class="btn btn-outline-secondary"
          @click="$router.go(-1)"
        >
          Back
        </button>
      </div>
    </div>

    <!-- Main Content -->
    <div class="grid grid-cols-1 gap-6">
      <!-- Task Header -->
      <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
          <input
            v-model="taskData.title"
            type="text"
            class="w-full text-xl font-semibold border border-gray-300 rounded-md px-3 py-2 bg-gray-100"
            readonly
          />
        </div>
        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-1">Project</label>
          <input
            v-model="taskData.projectName"
            type="text"
            class="w-full border border-gray-300 rounded-md px-3 py-2 bg-gray-100"
            readonly
          />
        </div>
      </div>

      <!-- Time Logs Section -->
      <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold text-gray-700">Time Logs</h2>
          <div class="flex items-center space-x-4">
            <div class="text-lg font-medium text-gray-800">
              Total: {{ formatSpentTime(totalLoggedTime) }}
            </div>
            <button
              type="button"
              class="btn btn-primary"
              @click="showAddTimeLogModal"
            >
              <span class="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                Add Time Log
              </span>
            </button>
          </div>
        </div>
        
        <div v-if="timeLogs.length" class="space-y-3">
          <div
            v-for="log in timeLogs"
            :key="log.id"
            class="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition-colors"
          >
            <div class="flex items-start justify-between">
              <div>
                <div class="flex items-center">
                  <div class="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-2">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <div class="font-medium">{{ log.createdByName }}</div>
                    <div class="text-sm text-gray-500">{{ formatDate(log.createdAt) }}</div>
                  </div>
                </div>
                <div class="mt-2 text-gray-700 pl-10">{{ log.description }}</div>
              </div>
              <div class="text-right">
                <div class="font-medium text-lg text-gray-800">{{ formatSpentTime(log.loggedTime) }}</div>
                <div class="flex space-x-2 mt-2 justify-end">
                  <button
                    type="button"
                    class="text-gray-400 hover:text-primary transition-colors"
                    @click="editTimeLog(log)"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    class="text-gray-400 hover:text-danger transition-colors"
                    @click="deleteTimeLog(log.id)"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="text-center text-gray-500 py-8 bg-gray-50 rounded-lg">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p class="mt-2">No time logs recorded yet</p>
          <button
            type="button"
            class="btn btn-outline-primary mt-3"
            @click="showAddTimeLogModal"
          >
            Add Your First Time Log
          </button>
        </div>
      </div>
    </div>

    <!-- Time Log Modal -->
    <div v-if="showTimeLogModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-lg shadow-lg w-full max-w-md">
        <div class="p-5">
          <h3 class="text-lg font-semibold mb-4">
            {{ editingTimeLog ? 'Edit Time Log' : 'Add Time Log' }}
          </h3>
          
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Hours</label>
                <input
                  v-model="timeLogForm.hours"
                  type="number"
                  class="form-input w-full"
                  min="0"
                  placeholder="0"
                  @change="updateTotalMinutes"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Minutes</label>
                <input
                  v-model="timeLogForm.minutes"
                  type="number"
                  class="form-input w-full"
                  min="0"
                  max="59"
                  placeholder="0"
                  @change="updateTotalMinutes"
                />
              </div>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Total Time</label>
              <input
                :value="formatSpentTime(timeLogForm.totalMinutes)"
                type="text"
                class="form-input w-full bg-gray-100"
                readonly
              />
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                v-model="timeLogForm.description"
                class="form-textarea w-full"
                rows="3"
                placeholder="What did you work on?"
              ></textarea>
            </div>
          </div>
          
          <div class="flex justify-end space-x-2 mt-6">
            <button
              type="button"
              class="btn btn-outline-secondary"
              @click="closeTimeLogModal"
            >
              Cancel
            </button>
            <button
              type="button"
              class="btn btn-primary"
              @click="saveTimeLog"
              :disabled="!timeLogForm.totalMinutes || !timeLogForm.description"
            >
              {{ editingTimeLog ? 'Update' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import moment from 'moment-timezone';

interface User {
  id: number;
  name: string;
  email: string;
}

interface Project {
  id: number;
  projectName: string;
}

interface Task {
  id: number;
  taskNumber: string;
  title: string;
}

interface TimeLog {
  id?: number;
  loggedTime: number; // in minutes
  description: string;
  createdAt?: string;
  createdById?: number;
  createdByEmail?: string;
  createdByName?: string;
}

interface TimeLogsResponse {
  totalItems: number;
  timeLogs: TimeLog[];
}

interface TaskData {
  id?: number;
  taskNumber?: string;
  title: string;
  description: string;
  projectId: number;
  projectName?: string;
}

const route = useRoute();
const router = useRouter();
const taskId = ref<number | null>(null);
const timeLogs = ref<TimeLog[]>([]);
const totalTimeLogItems = ref(0);
const currentPage = ref(0);
const pageSize = ref(10);
const isLoading = ref(false);

const currentUser = ref<User>({
  id: 1,
  name: 'Current User',
  email: 'user@example.com'
});

// Time Log Modal
const showTimeLogModal = ref(false);
const editingTimeLog = ref<TimeLog | null>(null);
const timeLogForm = ref({
  hours: 0,
  minutes: 0,
  totalMinutes: 0, // will be sent to API
  description: ''
});

const taskData = ref<TaskData>({
  title: '',
  description: '',
  projectId: 0,
});

const formatDate = (dateString: string | undefined) => {
  if (!dateString) return '';
  return moment.utc(dateString)
    .local()
    .format('D MMM YYYY, h:mm A');
};

const formatSpentTime = (minutes?: number) => {
  if (!minutes) return '0h 0m';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
};

const totalLoggedTime = computed(() => {
  return timeLogs.value.reduce((total, log) => total + log.loggedTime, 0);
});

const fetchTimeLogs = async (page: number = 0) => {
  if (!taskId.value) return;
  
  isLoading.value = true;
  try {
    const response = await api.get<TimeLogsResponse>(`/api/v1/tasks/${taskId.value}/time-logs`, {
      params: {
        pageNumber: page,
        pageSize: pageSize.value
      }
    });
    timeLogs.value = response.data.timeLogs || [];
    totalTimeLogItems.value = response.data.totalItems;
    currentPage.value = page;
  } catch (error) {
    showMessage('Failed to fetch time logs', 'error');
    console.error('Error fetching time logs:', error);
  } finally {
    isLoading.value = false;
  }
};

const refreshTaskDetails = async () => {
  if (taskId.value) {
    await fetchTaskDetails(taskId.value);
    await fetchTimeLogs();
  }
};

const totalPages = computed(() => {
  return Math.ceil(totalTimeLogItems.value / pageSize.value);
});

const changePage = (page: number) => {
  if (page >= 0 && page < totalPages.value) {
    fetchTimeLogs(page);
  }
};

const updateTotalMinutes = () => {
  // Ensure hours and minutes are numbers and within valid ranges
  const hours = Math.max(0, parseInt(timeLogForm.value.hours.toString()) || 0);
  const minutes = Math.max(0, Math.min(59, parseInt(timeLogForm.value.minutes.toString()) || 0));
  
  timeLogForm.value.hours = hours;
  timeLogForm.value.minutes = minutes;
  timeLogForm.value.totalMinutes = (hours * 60) + minutes;
};

const showAddTimeLogModal = () => {
  timeLogForm.value = {
    hours: 0,
    minutes: 0,
    totalMinutes: 0,
    description: ''
  };
  editingTimeLog.value = null;
  showTimeLogModal.value = true;
};

const editTimeLog = (log: TimeLog) => {
  const hours = Math.floor(log.loggedTime / 60);
  const minutes = log.loggedTime % 60;
  
  timeLogForm.value = {
    hours: hours,
    minutes: minutes,
    totalMinutes: log.loggedTime,
    description: log.description
  };
  editingTimeLog.value = log;
  showTimeLogModal.value = true;
};

const closeTimeLogModal = () => {
  showTimeLogModal.value = false;
  editingTimeLog.value = null;
};

const saveTimeLog = async () => {
  if (!taskId.value) {
    showMessage('Task not loaded', 'error');
    return;
  }

  try {
    const timeLogData = {
      loggedTime: timeLogForm.value.totalMinutes,
      description: timeLogForm.value.description
    };

    if (editingTimeLog.value && editingTimeLog.value.id) {
      await api.put(`/api/v1/tasks/${taskId.value}/time-logs/${editingTimeLog.value.id}`, timeLogData);
      showMessage('Time log updated successfully');
    } else {
      await api.post(`/api/v1/tasks/${taskId.value}/time-logs`, timeLogData);
      showMessage('Time log added successfully');
    }
    
    await fetchTimeLogs(currentPage.value);
    closeTimeLogModal();
  } catch (error) {
    showMessage('Failed to save time log', 'error');
    console.error('Error saving time log:', error);
  }
};

const deleteTimeLog = async (logId: number | undefined) => {
  if (!logId || !taskId.value) return;
  
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: "You won't be able to revert this!",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#3085d6',
    cancelButtonColor: '#d33',
    confirmButtonText: 'Yes, delete it!'
  });
  
  if (result.isConfirmed) {
    try {
      await api.delete(`/api/v1/tasks/${taskId.value}/time-logs/${logId}`);
      await fetchTimeLogs(currentPage.value);
      showMessage('Time log deleted successfully');
    } catch (error) {
      showMessage('Failed to delete time log', 'error');
      console.error('Error deleting time log:', error);
    }
  }
};

const fetchTaskDetails = async (id: number) => {
  try {
    const response = await api.get(`/api/v1/tasks/${id}`);
    const data = response.data;
    
    taskData.value = {
      id: data.id,
      taskNumber: data.taskNumber,
      title: data.title,
      description: data.description,
      projectId: data.projectId,
      projectName: data.projectName
    };
    
  } catch (error) {
    showMessage('Failed to fetch task details', 'error');
    console.error('Error fetching task details:', error);
  }
};

const showMessage = (msg = '', type: 'success' | 'error' = 'success') => {
  const toast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer: 3000,
    customClass: { container: 'toast' },
  });
  toast.fire({
    icon: type,
    title: msg,
    padding: '10px 20px',
  });
};

onMounted(async () => {
  if (route.params.taskId) {
    taskId.value = parseInt(route.params.taskId as string);
    await fetchTaskDetails(taskId.value);
    await fetchTimeLogs();
  } else {
    router.push('/apps/task-management');
  }
});
</script>

<style scoped>
.form-input, .form-select, .form-textarea {
  @apply border-gray-300 rounded-md shadow-sm focus:border-primary focus:ring-primary transition-colors;
}

.btn {
  @apply px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-center;
}

.btn-primary {
  @apply bg-primary text-white hover:bg-primary/90 shadow-sm;
}

.btn-outline-primary {
  @apply border border-primary text-primary hover:bg-primary hover:text-white shadow-sm;
}

.btn-outline-secondary {
  @apply border border-gray-300 text-gray-700 hover:bg-gray-50 shadow-sm;
}

.btn-danger {
  @apply bg-red-600 text-white hover:bg-red-700 shadow-sm;
}

.panel {
  background-color: #f9fafb;
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>