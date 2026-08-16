<template>
  <div class="py-4 px-4">
    <!-- Loading overlay -->
    <div v-if="isLoading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
      <span class="animate-[spin_3s_linear_infinite] border-8 border-r-warning border-l-primary border-t-danger border-b-success rounded-full w-14 h-14 inline-block align-middle m-auto"></span>
    </div>

    <!-- Header -->
    <div class="flex items-center justify-between mb-6 bg-white p-4 rounded-lg shadow-sm">
      <div>
        <h1 class="text-2xl font-semibold text-gray-800">Add New Timer</h1>
        <div v-if="taskData.taskNumber" class="text-sm text-gray-500 mt-1">{{ taskData.taskNumber }}</div>
      </div>
      <button type="button" class="btn btn-outline-secondary" @click="handleClose">Close</button>
    </div>

    <!-- Main Content -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left Column -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Task Selection -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100 overflow-visible">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Task Selection</h2>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Timer Type</label>
            <div class="timer-type-switch">
              <button
                type="button"
                class="timer-type-button"
                :class="{ 'timer-type-button-active': timerMode === 'billable' }"
                @click="switchTimerMode('billable')"
              >
                <span class="font-semibold">Billable</span>
                <span class="text-xs text-gray-500">Client and project tasks</span>
              </button>
              <button
                type="button"
                class="timer-type-button"
                :class="{ 'timer-type-button-active': timerMode === 'non-billable' }"
                @click="switchTimerMode('non-billable')"
              >
                <span class="font-semibold">Non-Billable</span>
                <span class="text-xs text-gray-500">Lunch, admin, internal work</span>
              </button>
            </div>
          </div>

          <div v-if="timerMode === 'billable'" class="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-visible">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Project*</label>
                <VueMultiselect
                  v-model="selectedProject"
                  :options="projects"
                  :custom-label="projectLabel"
                  placeholder="Select Project"
                  :searchable="true"
                  :internal-search="true"
                  :allow-empty="false"
                  @select="handleProjectChange"
                  :class="{ 'multiselect-invalid': !selectedProject }"
                >
                  <template v-slot:noResult>
                    <div class="text-gray-500 p-2 text-sm">No projects found</div>
                  </template>
                </VueMultiselect>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Select Task*</label>
                <VueMultiselect
                  v-model="selectedTask"
                  :options="projectTasks"
                  :custom-label="taskLabel"
                  placeholder="Select a billable task"
                  :searchable="true"
                  :internal-search="true"
                  :allow-empty="false"
                  @select="handleTaskChange"
                >
                  <template v-slot:noResult>
                    <div class="text-gray-500 p-2 text-sm">No tasks found</div>
                  </template>
                  <template v-slot:option="{ option }">
                    <span
                      class="block whitespace-normal break-words leading-snug"
                      :title="taskLabel(option)"
                    >
                      {{ taskLabel(option) }}
                    </span>
                  </template>
                </VueMultiselect>
              </div>
          </div>

          <div v-else class="space-y-4">
            <div class="non-billable-badge-card">
              <div class="text-sm font-semibold text-primary">Non-Billable Timer</div>
              <div class="text-xs text-gray-600 mt-1">
                {{ nonBillableProject ? `Using ${nonBillableProject.projectName}` : 'Using predefined non-billable project' }}
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Select Non-Billable Task*</label>
              <VueMultiselect
                v-model="selectedTask"
                :options="nonBillableTasks"
                :custom-label="taskLabel"
                placeholder="Select a non-billable task"
                :searchable="true"
                :internal-search="true"
                :allow-empty="false"
                @select="handleTaskChange"
              >
                <template v-slot:noResult>
                  <div class="text-gray-500 p-2 text-sm">No non-billable tasks found</div>
                </template>
                <template v-slot:option="{ option }">
                  <span
                    class="block whitespace-normal break-words leading-snug"
                    :title="taskLabel(option)"
                  >
                    {{ taskLabel(option) }}
                  </span>
                </template>
              </VueMultiselect>
            </div>
          </div>
        </div>

        <!-- Time Tracking -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Time Tracking</h2>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Note (optional) add before starting timer</label>
            <textarea
              v-model="timerNote"
              class="form-textarea w-full bg-gray-50 border border-gray-200 rounded-md px-3 py-2 min-h-[80px]"
              placeholder="Add a note for this timer session..."
              :disabled="!taskId || taskData.isTimerActive"
              rows="3"
            />
            <p v-if="taskData.isTimerActive" class="text-xs text-gray-500 mt-1">Timer is running. Stop to start a new session with a note.</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="bg-gray-50 p-3 rounded-md">
              <label class="block text-sm font-medium text-gray-700 mb-1">Estimate (hours)</label>
              <input :value="taskId ? taskData.estimatedTime : ''" type="text" class="form-input w-full bg-gray-100" readonly placeholder="—" />
            </div>
            <div class="bg-gray-50 p-3 rounded-md">
              <label class="block text-sm font-medium text-gray-700 mb-1">Time Spent</label>
              <input :value="taskId ? formatSpentTime(totalTimeSpent) : '—'" type="text" class="form-input w-full bg-gray-100" readonly />
            </div>
            <div class="p-3 flex items-end">
              <button v-if="taskData.isTimerActive" class="btn btn-danger w-full py-3" :disabled="!taskId" @click="toggleTimer">
                <span class="flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6l4 2" />
                  </svg>
                  Stop Timer
                </span>
              </button>
              <button v-else class="btn btn-outline-primary w-full py-3" :disabled="!taskId" @click="toggleTimer">
                <span class="flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Start Timer
                </span>
              </button>
            </div>
          </div>
        </div>

        <!-- Time Logs -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-semibold text-gray-700">Time Logs</h2>
            <button type="button" class="btn btn-primary" :disabled="!taskId" @click="showAddTimeLogModal">
              <span class="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                Add Time Log
              </span>
            </button>
          </div>
          <div v-if="taskData.timeLogs && taskData.timeLogs.length" class="space-y-3">
            <div v-for="log in taskData.timeLogs" :key="log.id" class="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition-colors">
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
                    <button type="button" class="text-gray-400 hover:text-primary transition-colors" @click="editTimeLog(log)">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button type="button" class="text-gray-400 hover:text-danger transition-colors" @click="deleteTimeLog(log.id)">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center text-gray-500 py-6 bg-gray-50 rounded-lg">
            <p>{{ taskId ? 'No time logs recorded yet' : 'Select a task to view time logs' }}</p>
          </div>
        </div>

        <!-- Task Timers -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Task Timers</h2>
          <div v-if="taskData.taskTimers && taskData.taskTimers.length" class="space-y-3">
            <div v-for="timer in taskData.taskTimers" :key="timer.id" class="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition-colors">
              <div class="flex items-start justify-between">
                <div>
                  <div class="flex items-center">
                    <div class="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center mr-2">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <div class="font-medium">{{ timer.createdByName }}</div>
                      <div class="text-sm text-gray-500">
                        {{ formatDate(timer.startTime) }} -
                        {{ timer.endTime ? formatDate(timer.endTime) : 'Running' }}
                      </div>
                    </div>
                  </div>
                  <div v-if="timer.description" class="mt-2 text-gray-700 pl-10">{{ timer.description }}</div>
                </div>
                <div class="text-right">
                  <div class="font-medium text-lg text-gray-800">
                    {{ timer.spentTime ? formatSpentTime(timer.spentTime) : 'Active' }}
                  </div>
                  <div class="flex space-x-2 mt-2 justify-end">
                    <button type="button" class="text-gray-400 hover:text-danger transition-colors" @click="deleteTaskTimer(timer.id)">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center text-gray-500 py-6 bg-gray-50 rounded-lg">
            <p>{{ taskId ? 'No timer sessions recorded yet' : 'Select a task to view timers' }}</p>
          </div>
        </div>
      </div>

      <!-- Right Column: Task Details (always visible, read-only) -->
      <div class="space-y-6">
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Task Details</h2>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              v-model="taskData.status"
              class="form-select w-full bg-gray-100"
              :disabled="!taskId"
              @change="onStatusChange"
            >
              <option value="" disabled>Select Status</option>
              <option value="To do">To do</option>
              <option value="In Progress">In Progress</option>
              <option value="Review">Review</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
            <input :value="taskData.assignedToUserName || (taskId ? 'Unassigned' : '—')" type="text" class="form-input w-full bg-gray-100" readonly />
          </div>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Reporter</label>
            <input :value="taskData.reportedByUserName || '—'" type="text" class="form-input w-full bg-gray-100" readonly />
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input :value="taskData.startDate || '—'" type="text" class="form-input w-full bg-gray-100" readonly />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
              <input :value="taskData.dueDate || '—'" type="text" class="form-input w-full bg-gray-100" readonly />
            </div>
          </div>
          <div v-if="taskData.assignedManagerName" class="mb-4 p-3 bg-gray-50 rounded-md">
            <label class="block text-sm font-medium text-gray-700 mb-1">Manager</label>
            <div class="text-gray-700">{{ taskData.assignedManagerName }} ({{ taskData.assignedManagerEmail }})</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Time Log Modal -->
    <div v-if="showTimeLogModalFlag" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
      <div class="bg-white rounded-lg shadow-lg w-full max-w-md">
        <div class="p-5">
          <h3 class="text-lg font-semibold mb-4">
            {{ editingTimeLog ? 'Edit Time Log' : 'Add Time Log' }}
          </h3>
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Hours</label>
                <input v-model="timeLogForm.hours" type="number" class="form-input w-full" min="0" placeholder="0" @change="updateTotalMinutes" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Minutes</label>
                <input v-model="timeLogForm.minutes" type="number" class="form-input w-full" min="0" max="59" placeholder="0" @change="updateTotalMinutes" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Total Time</label>
              <input :value="formatSpentTime(timeLogForm.totalMinutes)" type="text" class="form-input w-full bg-gray-100" readonly />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea v-model="timeLogForm.description" class="form-textarea w-full" rows="3" placeholder="What did you work on?"></textarea>
            </div>
          </div>
          <div class="flex justify-end space-x-2 mt-6">
            <button type="button" class="btn btn-outline-secondary" @click="closeTimeLogModal">Cancel</button>
            <button type="button" class="btn btn-primary" @click="saveTimeLog" :disabled="!timeLogForm.totalMinutes || !timeLogForm.description">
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
import Swal from 'sweetalert2';
import VueMultiselect from 'vue-multiselect';
import api from '@/services/request-interceptor';
import moment from 'moment-timezone';

interface Project {
  id: number;
  projectName: string;
}

interface TaskOption {
  id: number;
  taskNumber?: string;
  title: string;
}

interface TimeLog {
  id?: number;
  loggedTime: number;
  description: string;
  createdAt?: string;
  createdById?: number;
  createdByEmail?: string;
  createdByName?: string;
}

interface TaskTimer {
  id: number;
  taskId: number;
  startTime: string;
  endTime: string | null;
  createdById: number;
  createdByEmail: string;
  createdByName: string;
  updatedById: number;
  updatedByEmail: string;
  updatedByName: string;
  spentTime: number;
  description?: string;
}

interface TaskData {
  id?: number;
  taskNumber?: string;
  title: string;
  status: string;
  priority: string;
  startDate: string;
  dueDate: string;
  projectId: number;
  projectName?: string;
  assignedToUserId: number;
  assignedToUserName?: string;
  reportedByUserId: number;
  reportedByUserName?: string;
  estimatedTime: number;
  spentTime?: number;
  isTimerActive?: boolean;
  assignedManagerName?: string;
  assignedManagerEmail?: string;
  timeLogs?: TimeLog[];
  taskTimers?: TaskTimer[];
}

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'updated'): void;
}>();

type TimerMode = 'billable' | 'non-billable';
const NON_BILLABLE_PROJECT_ID = 243;

const timerMode = ref<TimerMode>('billable');
const selectedProject = ref<Project | null>(null);
const selectedTask = ref<TaskOption | null>(null);
const projects = ref<Project[]>([]);
const projectTasks = ref<TaskOption[]>([]);
const nonBillableProject = ref<Project | null>(null);
const nonBillableTasks = ref<TaskOption[]>([]);
const taskId = ref<number | null>(null);
const loadingCount = ref(0);
const isLoading = computed(() => loadingCount.value > 0);

const currentUser = ref<{ id: number; name: string; email: string }>({
  id: 1,
  name: 'User',
  email: ''
});

const taskData = ref<TaskData>({
  title: '',
  status: '',
  priority: '',
  startDate: '',
  dueDate: '',
  projectId: 0,
  assignedToUserId: 0,
  reportedByUserId: 0,
  estimatedTime: 0,
  timeLogs: [],
  taskTimers: []
});

const previousStatus = ref<string>('');

const showTimeLogModalFlag = ref(false);
const editingTimeLog = ref<TimeLog | null>(null);
const timeLogForm = ref({ hours: 0, minutes: 0, totalMinutes: 0, description: '' });
const timerNote = ref('');

const totalTimeSpent = computed(() => {
  const fromLogs = taskData.value.timeLogs?.reduce((t, l) => t + l.loggedTime, 0) || 0;
  const fromTimers = taskData.value.taskTimers?.reduce((t, timer) => t + (timer.spentTime || 0), 0) || 0;
  return fromLogs + fromTimers;
});

const startLoading = () => { loadingCount.value += 1; };
const endLoading = () => { loadingCount.value = Math.max(0, loadingCount.value - 1); };

const projectLabel = (p: Project) => p ? p.projectName : '';
const taskLabel = (t: TaskOption) => {
  if (!t) return '';
  return t.taskNumber ? `${t.taskNumber} - ${t.title}` : t.title;
};

const formatDate = (dateString: string | undefined) => {
  if (!dateString) return '';
  return moment.utc(dateString).local().format('D MMM YYYY, h:mm A');
};

const formatSpentTime = (minutes?: number) => {
  if (!minutes) return '0h 0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
};

const handleClose = () => { emit('close'); };

const fetchProjects = async () => {
  startLoading();
  try {
    const response = await api.get('/api/v1/projects/with-tasks/all');
    projects.value = (response.data || []).filter((project: Project) => project.id !== NON_BILLABLE_PROJECT_ID);
  } catch (error) {
    console.error('Error fetching projects:', error);
  } finally {
    endLoading();
  }
};

const fetchNonBillableData = async () => {
  startLoading();
  try {
    const [projectResponse, tasksResponse] = await Promise.all([
      api.get(`/api/v1/projects/${NON_BILLABLE_PROJECT_ID}`),
      api.get(`/api/v1/projects/${NON_BILLABLE_PROJECT_ID}/tasks`)
    ]);

    nonBillableProject.value = projectResponse.data;
    nonBillableTasks.value = (tasksResponse.data || []).map((task: Record<string, unknown>) => ({
      id: Number(task.id),
      taskNumber: typeof task.taskNumber === 'string' ? task.taskNumber : undefined,
      title: String(task.title || task.name || 'Untitled Task')
    }));
  } catch (error) {
    console.error('Error fetching non-billable tasks:', error);
    showMessage('Failed to load non-billable tasks', 'error');
  } finally {
    endLoading();
  }
};

const fetchProjectTasks = async () => {
  if (!selectedProject.value) {
    projectTasks.value = [];
    selectedTask.value = null;
    return;
  }
  startLoading();
  try {
    const response = await api.get('/api/v1/tasks', {
      params: { projectId: selectedProject.value.id }
    });
    projectTasks.value = response.data;
  } catch (error) {
    showMessage('Failed to fetch project tasks', 'error');
  } finally {
    endLoading();
  }
};

const handleProjectChange = async () => {
  if (!selectedProject.value) return;
  selectedTask.value = null;
  taskId.value = null;
  resetTaskData();
  await fetchProjectTasks();
};

const switchTimerMode = async (mode: TimerMode) => {
  if (timerMode.value === mode) return;

  timerMode.value = mode;
  selectedProject.value = null;
  selectedTask.value = null;
  taskId.value = null;
  projectTasks.value = [];
  resetTaskData();

  if (mode === 'non-billable' && nonBillableTasks.value.length === 0) {
    await fetchNonBillableData();
  }
};

const handleTaskChange = async () => {
  if (!selectedTask.value || !selectedTask.value.id) {
    taskId.value = null;
    resetTaskData();
    return;
  }
  await loadTaskDetails(selectedTask.value.id);
};

const loadTaskDetails = async (id: number) => {
  startLoading();
  try {
    const response = await api.get(`/api/v1/tasks/${id}`);
    const data = response.data;
    taskData.value = {
      id: data.id,
      taskNumber: data.taskNumber,
      title: data.title,
      status: data.status,
      priority: data.priority,
      startDate: data.startDate,
      dueDate: data.dueDate,
      projectId: data.projectId,
      projectName: data.projectName,
      assignedToUserId: data.assignedToUserId,
      assignedToUserName: data.assignedToUserName,
      reportedByUserId: data.reportedByUserId,
      reportedByUserName: data.reportedByUserName,
      estimatedTime: data.estimatedTime,
      spentTime: data.spentTime,
      isTimerActive: data.isTimerActive,
      assignedManagerName: data.assignedManagerName,
      assignedManagerEmail: data.assignedManagerEmail,
      timeLogs: data.timeLogs || [],
      taskTimers: data.taskTimers || []
    };
    taskId.value = data.id;
    previousStatus.value = taskData.value.status;
  } catch (error) {
    showMessage('Failed to fetch task details', 'error');
  } finally {
    endLoading();
  }
};

const resetTaskData = () => {
  taskData.value = {
    title: '',
    status: '',
    priority: '',
    startDate: '',
    dueDate: '',
    projectId: selectedProject.value?.id || 0,
    assignedToUserId: 0,
    reportedByUserId: 0,
    estimatedTime: 0,
    timeLogs: [],
    taskTimers: []
  };
  previousStatus.value = '';
  timerNote.value = '';
};

const onStatusChange = async () => {
  if (!taskId.value) {
    return;
  }

  const newStatus = taskData.value.status;
  if (!newStatus || newStatus === previousStatus.value) {
    return;
  }

  const current = previousStatus.value;
  previousStatus.value = newStatus;

  startLoading();
  try {
    await api.put(`/api/v1/tasks/${taskId.value}/status`, {
      status: newStatus,
    });
    showMessage('Status updated successfully');
    emit('updated');
  } catch (error) {
    // Revert on failure
    taskData.value.status = current;
    previousStatus.value = current;
    showMessage('Failed to update status', 'error');
    console.error('Error updating task status:', error);
  } finally {
    endLoading();
  }
};

const toggleTimer = async () => {
  if (!taskId.value) {
    showMessage('Please select a task first', 'error');
    return;
  }
  try {
    if (taskData.value.isTimerActive) {
      await api.put(`/api/v1/tasks/${taskId.value}/end-timer`);
      taskData.value.isTimerActive = false;
      timerNote.value = '';
      await loadTaskDetails(taskId.value);
      showMessage('Timer stopped');
    } else {
      const noteToSave = (timerNote.value || '').trim();
      const response = await api.put(`/api/v1/tasks/${taskId.value}/start-timer`);
      const data = response.data;
      let timerIdFromResponse: number | unknown | null = null;
      if (data != null) {
        if (typeof data === 'number') {
          timerIdFromResponse = data;
        } else if (typeof data === 'object') {
          const d = data as Record<string, unknown>;
          const inner = (d.data as Record<string, unknown>) || d;
          timerIdFromResponse =
            d.timerId ?? d.id ?? d.createdId ??
            inner.timerId ?? inner.id ?? inner.createdId ??
            null;
        }
      }
      const timerIdNum = timerIdFromResponse != null ? Number(timerIdFromResponse) : 0;
      const dataObj = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
      const innerObj = (dataObj.data as Record<string, unknown>) || dataObj;
      const startTime = (dataObj.startTime ?? innerObj.startTime ?? new Date().toISOString()) as string;
      taskData.value.isTimerActive = true;
      const newTimer: TaskTimer = {
        id: timerIdNum,
        taskId: taskId.value,
        startTime: String(startTime || new Date().toISOString()),
        endTime: null,
        createdById: currentUser.value.id,
        createdByEmail: currentUser.value.email,
        createdByName: currentUser.value.name,
        updatedById: currentUser.value.id,
        updatedByEmail: currentUser.value.email,
        updatedByName: currentUser.value.name,
        spentTime: 0
      };
      if (!taskData.value.taskTimers) taskData.value.taskTimers = [];
      taskData.value.taskTimers.push(newTimer);
      if (noteToSave && timerIdNum > 0) {
        try {
          await api.put(`/api/v1/tasks-timer/${timerIdNum}/notes`, { notes: noteToSave });
          timerNote.value = '';
        } catch (err) {
          console.error('Failed to save timer note:', err);
          showMessage('Timer started but note could not be saved', 'error');
        }
      } else {
        timerNote.value = '';
        if (noteToSave && timerIdNum <= 0) {
          showMessage('Timer started but could not save note (no timer id from server)', 'error');
        }
      }
      showMessage('Timer started');
    }
    emit('updated');
  } catch (error) {
    showMessage('Failed to toggle timer', 'error');
  }
};

const updateTotalMinutes = () => {
  const hours = Math.max(0, parseInt(timeLogForm.value.hours.toString()) || 0);
  const minutes = Math.max(0, Math.min(59, parseInt(timeLogForm.value.minutes.toString()) || 0));
  timeLogForm.value.hours = hours;
  timeLogForm.value.minutes = minutes;
  timeLogForm.value.totalMinutes = (hours * 60) + minutes;
};

const showAddTimeLogModal = () => {
  timeLogForm.value = { hours: 0, minutes: 0, totalMinutes: 0, description: '' };
  editingTimeLog.value = null;
  showTimeLogModalFlag.value = true;
};

const editTimeLog = (log: TimeLog) => {
  const hours = Math.floor(log.loggedTime / 60);
  const minutes = log.loggedTime % 60;
  timeLogForm.value = { hours, minutes, totalMinutes: log.loggedTime, description: log.description };
  editingTimeLog.value = log;
  showTimeLogModalFlag.value = true;
};

const closeTimeLogModal = () => {
  showTimeLogModalFlag.value = false;
  editingTimeLog.value = null;
};

const saveTimeLog = async () => {
  if (!taskId.value) {
    showMessage('Please select a task first', 'error');
    return;
  }
  startLoading();
  try {
    const payload = { loggedTime: timeLogForm.value.totalMinutes, description: timeLogForm.value.description };
    if (editingTimeLog.value && editingTimeLog.value.id) {
      await api.put(`/api/v1/tasks/${taskId.value}/time-logs/${editingTimeLog.value.id}`, payload);
      showMessage('Time log updated successfully');
    } else {
      await api.post(`/api/v1/tasks/${taskId.value}/time-logs`, payload);
      showMessage('Time log added successfully');
    }
    await loadTaskDetails(taskId.value);
    closeTimeLogModal();
    emit('updated');
  } catch (error) {
    showMessage('Failed to save time log', 'error');
  } finally {
    endLoading();
  }
};

const deleteTimeLog = async (logId: number | undefined) => {
  if (!logId || !taskId.value) return;
  startLoading();
  try {
    await api.delete(`/api/v1/tasks/${taskId.value}/time-logs/${logId}`);
    await loadTaskDetails(taskId.value);
    showMessage('Time log deleted successfully');
    emit('updated');
  } catch (error) {
    showMessage('Failed to delete time log', 'error');
  } finally {
    endLoading();
  }
};

const deleteTaskTimer = async (timerId: number) => {
  if (!taskId.value) return;
  startLoading();
  try {
    await api.delete(`/api/v1/tasks-timer/${timerId}`);
    await loadTaskDetails(taskId.value);
    showMessage('Timer session deleted successfully');
    emit('updated');
  } catch (error) {
    showMessage('Failed to delete timer session', 'error');
  } finally {
    endLoading();
  }
};

const initCurrentUser = async () => {
  let userId: number | null = null;
  let tokenEmail = '';
  try {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    const payload = JSON.parse(atob(token.split('.')[1])) as Record<string, unknown>;
    const jti = payload.jti;
    userId = typeof jti === 'number' ? jti : parseInt(String(jti), 10);
    if (Number.isNaN(userId)) userId = null;
    tokenEmail = typeof payload.email === 'string' ? payload.email : '';
  } catch {
    return;
  }
  if (!userId) return;
  try {
    const response = await api.get<{ id: number; name: string; email: string }>(`/api/v1/users/${userId}`);
    const data = response.data;
    currentUser.value = {
      id: data.id,
      name: data.name?.trim() || 'User',
      email: data.email || tokenEmail
    };
  } catch {
    currentUser.value = {
      id: userId,
      name: 'User',
      email: tokenEmail
    };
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
  toast.fire({ icon: type, title: msg, padding: '10px 20px' });
};

onMounted(async () => {
  await initCurrentUser();
  await Promise.all([fetchProjects(), fetchNonBillableData()]);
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
/* Hide VueMultiselect's inline "Press enter to select" helper so it doesn't overlap option text */
:deep(.multiselect__option--highlight::after) {
  display: none;
}

.timer-type-switch {
  @apply grid grid-cols-1 sm:grid-cols-2 gap-3 p-1 rounded-xl bg-gray-100 border border-gray-200;
}

.timer-type-button {
  @apply flex flex-col items-start gap-1 rounded-lg px-4 py-3 border border-transparent text-left text-gray-700 transition-all;
}

.timer-type-button-active {
  @apply bg-white border-primary/30 text-primary shadow-sm;
}

.non-billable-badge-card {
  @apply rounded-lg border border-primary/20 bg-primary/5 px-4 py-3;
}
</style>
