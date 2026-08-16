<template>
  <div class="panel p-6">
    <!-- Loading overlay -->
    <div v-if="isLoading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <span
        class="animate-[spin_3s_linear_infinite] border-8 border-r-warning border-l-primary border-t-danger border-b-success rounded-full w-14 h-14 inline-block align-middle m-auto"></span>
    </div>

    <!-- User Header -->
    <div class="mb-8 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="flex justify-between items-start">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">My Time Log History</h1>
        </div>
        <div class="flex gap-2">
          <button @click="exportTimeLogs" class="btn btn-primary px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            :disabled="isExporting">
            {{ isExporting ? 'Exporting...' : 'Export Report' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Week Selection Controls -->
    <div class="mb-6 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-bold text-gray-800">Time Tracking</h2>
        <div class="flex gap-4 items-center">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-gray-600">Year:</label>
            <select v-model="selectedYear" @change="loadTimeLogs" 
              class="form-select text-sm border border-gray-300 rounded px-3 py-1">
              <option v-for="year in availableYears" :key="year" :value="year">{{ year }}</option>
            </select>
          </div>
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-gray-600">Week:</label>
            <select v-model="selectedWeek" @change="loadTimeLogs" 
              class="form-select text-sm border border-gray-300 rounded px-3 py-1">
              <option v-for="week in availableWeeks" :key="week" :value="week">Week {{ week }}</option>
            </select>
          </div>
          <div class="flex items-center gap-2">
            <button @click="previousWeek" class="btn btn-outline px-3 py-1 text-sm">
              ← Previous
            </button>
            <button @click="nextWeek" class="btn btn-outline px-3 py-1 text-sm">
              Next →
            </button>
          </div>
        </div>
      </div>

      <!-- Week Period Display -->
      <div class="text-center mb-4">
        <h3 class="text-lg font-semibold text-gray-800">{{ formatWeekPeriod() }}</h3>
      </div>

      <!-- Summary Cards -->
      <div class="grid grid-cols-4 gap-4">
        <div class="p-4 bg-blue-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Logged Time</h3>
          <p class="text-2xl font-bold text-blue-600">{{ formatHours(timeLogData.totalLogMinutes) }}</p>
        </div>
        <div class="p-4 bg-green-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Timer Time</h3>
          <p class="text-2xl font-bold text-green-600">{{ formatHours(timeLogData.totalTimerMinutes) }}</p>
        </div>
        <div class="p-4 bg-purple-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Grand Total</h3>
          <p class="text-2xl font-bold text-purple-600">{{ formatHours(timeLogData.grandTotalMinutes) }}</p>
        </div>
        <div class="p-4 bg-orange-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Daily Average</h3>
          <p class="text-2xl font-bold text-orange-600">{{ formatHours(dailyAverage) }}</p>
        </div>
      </div>
    </div>

    <!-- Harvest-like Time Tracking Grid -->
    <div class="mb-6 bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-full table-fixed">
          <!-- Header Row with Days -->
          <thead class="bg-gray-50">
            <tr>
              <th class="w-80 px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200">
                Task / Project
              </th>
              <th v-for="day in weekDays" :key="day.date" 
                class="w-32 px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200">
                <div class="text-sm font-semibold text-gray-800">{{ day.name }}</div>
                <div class="text-xs text-gray-500">{{ day.date }}</div>
                <div class="text-xs text-gray-400 mt-1">{{ formatHours(getDayTotal(day.date)) }}</div>
              </th>
              <th class="w-24 px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-100">
                <div class="text-sm font-semibold text-gray-800">Total</div>
                <div class="text-xs text-gray-500">{{ formatHours(timeLogData.grandTotalMinutes) }}</div>
              </th>
            </tr>
          </thead>

          <!-- Task Rows -->
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="task in uniqueTasks" :key="task.taskId" class="hover:bg-gray-50">
              <!-- Task Info Column -->
              <td class="px-4 py-3 border-r border-gray-200 bg-white">
                <div class="flex flex-col">
                  <div class="text-sm font-medium text-gray-900 truncate" :title="task.taskTitle">
                    {{ task.taskTitle }}
                  </div>
                  <div class="text-xs text-gray-500 truncate" :title="task.projectName">
                    {{ task.projectName }}
                  </div>
                </div>
              </td>

              <!-- Day Columns -->
              <td v-for="day in weekDays" :key="`${task.taskId}-${day.date}`" 
                class="px-2 py-3 border-r border-gray-200 bg-white text-center">
                <div class="space-y-1">
                  <!-- Cell Total (always show at top) -->
                  <div class="text-sm font-bold text-gray-800 mb-2 pb-1 border-b border-gray-200 bg-gray-50 px-2 py-1 rounded">
                    {{ formatHours(getTaskDayTotal(task.taskId, day.date)) }}
                  </div>

                  <!-- Time Logs for this day -->
                  <div v-for="log in getTimeLogsForTaskAndDay(task.taskId, day.date)" 
                    :key="`log-${log.timeLogId}`" 
                    class="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded mb-1">
                    <div class="font-medium">{{ formatHours(log.minutes) }}</div>
                    <div class="text-xs opacity-75">{{ formatTime(log.createdAt) }}</div>
                    <div v-if="log.description" class="text-xs opacity-75 truncate" :title="log.description">
                      {{ log.description }}
                    </div>
                  </div>

                  <!-- Timers for this day -->
                  <div v-for="timer in getTimersForTaskAndDay(task.taskId, day.date)" 
                    :key="`timer-${timer.timerId}`" 
                    class="text-xs bg-green-100 text-green-800 px-2 py-1 rounded mb-1">
                    <div class="font-medium">{{ formatHours(timer.minutes) }}</div>
                    <div class="text-xs opacity-75">{{ formatTime(timer.startTime) }} - {{ formatTime(timer.endTime) }}</div>
                  </div>

                  <!-- Empty state -->
                  <div v-if="getTimeLogsForTaskAndDay(task.taskId, day.date).length === 0 && getTimersForTaskAndDay(task.taskId, day.date).length === 0" 
                    class="text-xs text-gray-400 py-2">
                    No entries
                  </div>
                </div>
              </td>

              <!-- Task Total Column -->
              <td class="px-2 py-3 text-center bg-gray-50 font-medium text-sm text-gray-900">
                {{ formatHours(getTaskTotal(task.taskId)) }}
              </td>
            </tr>

            <!-- Empty state row -->
            <tr v-if="uniqueTasks.length === 0">
              <td :colspan="weekDays.length + 2" class="px-6 py-12 text-center text-gray-500">
                <div class="text-lg">No time entries found for this week</div>
                <div class="text-sm mt-2">Select a different week or year to view time logs</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Detailed Time Logs Section (Collapsible) -->
    <div class="mb-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="px-6 py-4 border-b border-gray-200">
        <button @click="showDetailedLogs = !showDetailedLogs" 
          class="flex items-center justify-between w-full text-left">
          <h3 class="text-lg font-semibold text-gray-800">Detailed Time Logs</h3>
          <svg class="w-5 h-5 transform transition-transform" :class="{ 'rotate-180': showDetailedLogs }" 
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
          </svg>
        </button>
      </div>

      <div v-if="showDetailedLogs" class="p-6">
        <!-- Time Logs Table -->
        <div class="mb-6">
          <h4 class="text-md font-semibold text-gray-700 mb-3">Manual Time Logs</h4>
          <div class="overflow-x-auto">
            <table class="min-w-full table-fixed divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/3">Description</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date & Time</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-200">
                <tr v-for="log in timeLogData.timeLogs" :key="log.timeLogId" class="hover:bg-gray-50">
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <div class="flex flex-col">
                      <div class="font-medium">{{ log.taskTitle }}</div>
                      <div class="text-xs text-gray-500">{{ log.projectName || 'Unknown Project' }}</div>
                    </div>
                  </td>
                  <td class="px-6 py-4 text-sm text-gray-500">
                    <span class="block whitespace-pre-wrap break-words" :title="log.description || 'No description'">{{ log.description || 'No description' }}</span>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ formatDateTime(log.createdAt) }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {{ formatHours(log.minutes) }}
                  </td>
                </tr>
                <tr v-if="timeLogData.timeLogs.length === 0">
                  <td colspan="4" class="px-6 py-4 text-center text-sm text-gray-500">
                    No manual time logs found for this week
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Timers Table -->
        <div>
          <h4 class="text-md font-semibold text-gray-700 mb-3">Timer Sessions</h4>
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Time</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">End Time</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                  <th class="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-200">
                <tr v-for="timer in timeLogData.timers" :key="timer.timerId" class="hover:bg-gray-50">
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <div class="flex flex-col">
                      <div class="font-medium">{{ timer.taskTitle }}</div>
                      <div class="text-xs text-gray-500">{{ timer.projectName || 'Unknown Project' }}</div>
                    </div>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ formatDateTime(timer.startTime) }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ formatDateTime(timer.endTime) }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {{ formatHours(timer.minutes) }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-center">
                    <button
                      type="button"
                      class="inline-flex items-center justify-center p-2 rounded-md text-gray-500 hover:text-green-600 hover:bg-green-50 transition-colors"
                      :title="timer.notes && timer.notes.trim() ? 'View/Edit Notes' : 'Add Notes'"
                      @click="openTimerNotesModal(timer)"
                    >
                      <icon-notes class="w-5 h-5" :class="{ 'text-green-600': timer.notes && timer.notes.trim() }" />
                    </button>
                  </td>
                </tr>
                <tr v-if="timeLogData.timers.length === 0">
                  <td colspan="5" class="px-6 py-4 text-center text-sm text-gray-500">
                    No timer sessions found for this week
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Timer Notes Modal -->
    <div v-if="showTimerNotesModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" @click.self="closeTimerNotesModal">
      <div class="bg-white dark:bg-[#0e1726] rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <!-- Modal Header -->
        <div class="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 class="text-xl font-semibold text-gray-800 dark:text-white-light">
            Timer Notes - {{ selectedTimerForNotes?.taskTitle }}
          </h3>
          <button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" @click="closeTimerNotesModal">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Modal Body -->
        <div class="flex-1 overflow-y-auto p-6">
          <!-- Timer Info -->
          <div class="mb-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div class="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span class="text-gray-500 dark:text-gray-400">Project:</span>
                <span class="ml-2 font-medium text-gray-900 dark:text-white">{{ selectedTimerForNotes?.projectName || 'Unknown Project' }}</span>
              </div>
              <div>
                <span class="text-gray-500 dark:text-gray-400">Duration:</span>
                <span class="ml-2 font-medium text-gray-900 dark:text-white">{{ selectedTimerForNotes ? formatHours(selectedTimerForNotes.minutes) : '' }}</span>
              </div>
              <div>
                <span class="text-gray-500 dark:text-gray-400">Start Time:</span>
                <span class="ml-2 font-medium text-gray-900 dark:text-white">{{ selectedTimerForNotes ? formatDateTime(selectedTimerForNotes.startTime) : '' }}</span>
              </div>
              <div>
                <span class="text-gray-500 dark:text-gray-400">End Time:</span>
                <span class="ml-2 font-medium text-gray-900 dark:text-white">{{ selectedTimerForNotes ? formatDateTime(selectedTimerForNotes.endTime) : '' }}</span>
              </div>
            </div>
          </div>

          <!-- Notes Section with Inline Editing -->
          <div class="mt-4">
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes:
            </label>
            <div v-if="selectedTimerForNotes && editingTimerNotes[selectedTimerForNotes.timerId] !== undefined" class="space-y-2">
              <textarea
                v-model="editingTimerNotes[selectedTimerForNotes.timerId]"
                class="form-textarea w-full"
                rows="6"
                placeholder="Write your notes here..."
              ></textarea>
              <div class="flex justify-end gap-2">
                <button
                  type="button"
                  class="btn btn-outline-secondary btn-sm"
                  @click="cancelEditTimerNotes(selectedTimerForNotes.timerId)"
                  :disabled="savingTimerNotes[selectedTimerForNotes.timerId]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  @click="saveTimerNotes(selectedTimerForNotes.timerId)"
                  :disabled="savingTimerNotes[selectedTimerForNotes.timerId]"
                >
                  <span v-if="savingTimerNotes[selectedTimerForNotes.timerId]" class="animate-spin mr-2">⏳</span>
                  <span>Save</span>
                </button>
              </div>
            </div>
            <div v-else>
              <p v-if="selectedTimerForNotes && selectedTimerForNotes.notes && selectedTimerForNotes.notes.trim()" class="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">{{ selectedTimerForNotes.notes }}</p>
              <p v-else class="text-sm text-gray-400 dark:text-gray-500 italic p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">No notes</p>
              <div class="flex gap-2 mt-4">
                <button
                  type="button"
                  class="btn btn-outline-primary btn-sm"
                  @click="selectedTimerForNotes && startEditTimerNotes(selectedTimerForNotes.timerId, selectedTimerForNotes.notes || '')"
                  :title="selectedTimerForNotes && selectedTimerForNotes.notes && selectedTimerForNotes.notes.trim() ? 'Edit Note' : 'Add Note'"
                >
                  <svg v-if="selectedTimerForNotes && selectedTimerForNotes.notes && selectedTimerForNotes.notes.trim()" class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <svg v-else class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                  {{ selectedTimerForNotes && selectedTimerForNotes.notes && selectedTimerForNotes.notes.trim() ? 'Edit Note' : 'Add Note' }}
                </button>
                <button
                  v-if="selectedTimerForNotes && selectedTimerForNotes.notes && selectedTimerForNotes.notes.trim()"
                  type="button"
                  class="btn btn-outline-danger btn-sm"
                  @click="selectedTimerForNotes && confirmDeleteTimerNotes(selectedTimerForNotes.timerId)"
                  title="Delete Note"
                  :disabled="selectedTimerForNotes && savingTimerNotes[selectedTimerForNotes.timerId]"
                >
                  <svg class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Delete Note
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted } from 'vue';
import api from '@/services/request-interceptor';
import Swal from 'sweetalert2';
import IconNotes from '@/components/icon/icon-notes.vue';

interface TimeLog {
  timeLogId: number;
  taskId: number;
  taskTitle: string;
  projectName: string;
  description: string;
  createdAt: string;
  minutes: number;
}

interface Timer {
  timerId: number;
  taskId: number;
  taskTitle: string;
  projectName: string;
  startTime: string;
  endTime: string;
  minutes: number;
  notes: string | null;
}

interface TimeLogData {
  userId: number;
  year: number;
  week: number;
  weekStart: string;
  weekEnd: string;
  timeLogs: TimeLog[];
  timers: Timer[];
  totalLogMinutes: number;
  totalTimerMinutes: number;
  grandTotalMinutes: number;
}

// Removed UserInfo since user details are not displayed

interface WeekDay {
  name: string;
  date: string;
  fullDate: Date;
}

interface Task {
  taskId: number;
  taskTitle: string;
  projectName: string;
}

export default {
  components: {
    IconNotes
  },
  setup() {
    const isLoading = ref(true);
    const isExporting = ref(false);
    const showDetailedLogs = ref(false);
    
    // Timer Notes Modal State
    const showTimerNotesModal = ref(false);
    const selectedTimerForNotes = ref<Timer | null>(null);
    const editingTimerNotes = ref<Record<number, string>>({});
    const savingTimerNotes = ref<Record<number, boolean>>({});
    const timeLogData = ref<TimeLogData>({
      userId: 0,
      year: new Date().getFullYear(),
      week: getCurrentWeek(),
      weekStart: '',
      weekEnd: '',
      timeLogs: [],
      timers: [],
      totalLogMinutes: 0,
      totalTimerMinutes: 0,
      grandTotalMinutes: 0
    });

    const selectedYear = ref(new Date().getFullYear());
    const selectedWeek = ref(getCurrentWeek());

    const availableYears = computed(() => {
      const currentYear = new Date().getFullYear();
      const years: number[] = [];
      for (let i = currentYear - 2; i <= currentYear + 1; i++) {
        years.push(i);
      }
      return years;
    });

    const availableWeeks = computed(() => {
      const weeks: number[] = [];
      for (let i = 1; i <= 53; i++) {
        weeks.push(i);
      }
      return weeks;
    });

    // Local date helpers to use user's timezone for proper date grouping
    const toLocalDateYMD = (date: Date): string => {
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const extractLocalDateYMD = (isoString: string): string => {
      if (!isoString) return '';
      const date = new Date(isoString);
      return toLocalDateYMD(date);
    };

    // Generate week days (Monday to Sunday) using local timezone
    const weekDays = computed((): WeekDay[] => {
      if (!timeLogData.value.weekStart) return [];

      // Parse the weekStart as a local date (not UTC)
      const [year, month, day] = timeLogData.value.weekStart.split('-').map(Number);
      const startDateLocal = new Date(year, month - 1, day);
      const days: WeekDay[] = [];

      // Find Monday of the week in local timezone
      const mondayLocal = new Date(startDateLocal);
      const dayOfWeekLocal = startDateLocal.getDay();
      const diffLocal = startDateLocal.getDate() - dayOfWeekLocal + (dayOfWeekLocal === 0 ? -6 : 1);
      mondayLocal.setDate(diffLocal);

      const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

      for (let i = 0; i < 7; i++) {
        const dateLocal = new Date(mondayLocal);
        dateLocal.setDate(mondayLocal.getDate() + i);

        days.push({
          name: dayNames[i],
          date: toLocalDateYMD(dateLocal),
          fullDate: dateLocal
        });
      }

      return days;
    });

    // Get unique tasks from time logs and timers
    const uniqueTasks = computed((): Task[] => {
      const tasks = new Map<number, Task>();
      
      // Add tasks from time logs
      timeLogData.value.timeLogs.forEach(log => {
        if (!tasks.has(log.taskId)) {
          tasks.set(log.taskId, {
            taskId: log.taskId,
            taskTitle: log.taskTitle,
            projectName: log.projectName || 'Unknown Project'
          });
        }
      });
      
      // Add tasks from timers
      timeLogData.value.timers.forEach(timer => {
        if (!tasks.has(timer.taskId)) {
          tasks.set(timer.taskId, {
            taskId: timer.taskId,
            taskTitle: timer.taskTitle,
            projectName: timer.projectName || 'Unknown Project'
          });
        }
      });
      
      return Array.from(tasks.values());
    });

    // Calculate daily average
    const dailyAverage = computed(() => {
      if (weekDays.value.length === 0) return 0;
      return timeLogData.value.grandTotalMinutes / 7;
    });

    function getCurrentWeek() {
      const now = new Date();
      const start = new Date(now.getFullYear(), 0, 1);
      const days = Math.floor((now.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
      return Math.ceil((days + start.getDay() + 1) / 7);
    }

    // Auth helper - same as taskboard.vue
    const getUserIdFromToken = (): number | null => {
      try {
        const token = localStorage.getItem('accessToken');
        if (!token) return null;

        const payload = token.split('.')[1];
        const decodedPayload = JSON.parse(atob(payload));
        return parseInt(decodedPayload.jti) || null;
      } catch (error) {
        console.error('Error decoding token:', error);
        return null;
      }
    };

    // Removed fetchUserInfo as user API call and details are not needed

    const loadTimeLogs = async () => {
      if (!timeLogData.value.userId) {
        isLoading.value = false;
        return;
      }

      isLoading.value = true;
      try {
        const response = await api.get(`/api/v1/users/${timeLogData.value.userId}/time-entries/weekly`, {
          params: {
            year: selectedYear.value,
            week: selectedWeek.value
          }
        });
        
        timeLogData.value = {
          ...response.data,
          year: selectedYear.value,
          week: selectedWeek.value
        };
      } catch (error) {
        console.error('Error loading time logs:', error);
        // Initialize empty data if no data exists
        timeLogData.value = {
          userId: timeLogData.value.userId,
          year: selectedYear.value,
          week: selectedWeek.value,
          weekStart: '',
          weekEnd: '',
          timeLogs: [],
          timers: [],
          totalLogMinutes: 0,
          totalTimerMinutes: 0,
          grandTotalMinutes: 0
        };
      } finally {
        isLoading.value = false;
      }
    };

    // Navigation functions
    const previousWeek = () => {
      if (selectedWeek.value > 1) {
        selectedWeek.value--;
      } else {
        selectedWeek.value = 53;
        selectedYear.value--;
      }
      loadTimeLogs();
    };

    const nextWeek = () => {
      if (selectedWeek.value < 53) {
        selectedWeek.value++;
      } else {
        selectedWeek.value = 1;
        selectedYear.value++;
      }
      loadTimeLogs();
    };

    // Helper functions for the grid
    const getTimeLogsForTaskAndDay = (taskId: number, date: string): TimeLog[] => {
      return timeLogData.value.timeLogs.filter(log =>
        log.taskId === taskId && extractLocalDateYMD(log.createdAt) === date
      );
    };

    const getTimersForTaskAndDay = (taskId: number, date: string): Timer[] => {
      return timeLogData.value.timers.filter(timer =>
        timer.taskId === taskId &&
        (extractLocalDateYMD(timer.startTime) === date || extractLocalDateYMD(timer.endTime) === date)
      );
    };

    const getDayTotal = (date: string): number => {
      const logsForDay = timeLogData.value.timeLogs.filter(log => extractLocalDateYMD(log.createdAt) === date);
      const timersForDay = timeLogData.value.timers.filter(timer =>
        extractLocalDateYMD(timer.startTime) === date || extractLocalDateYMD(timer.endTime) === date
      );

      const logMinutes = logsForDay.reduce((total, log) => total + log.minutes, 0);
      const timerMinutes = timersForDay.reduce((total, timer) => total + timer.minutes, 0);

      return logMinutes + timerMinutes;
    };

    const getTaskTotal = (taskId: number): number => {
      const logsForTask = timeLogData.value.timeLogs.filter(log => log.taskId === taskId);
      const timersForTask = timeLogData.value.timers.filter(timer => timer.taskId === taskId);
      
      const logMinutes = logsForTask.reduce((total, log) => total + log.minutes, 0);
      const timerMinutes = timersForTask.reduce((total, timer) => total + timer.minutes, 0);
      
      return logMinutes + timerMinutes;
    };

    const getTaskDayTotal = (taskId: number, date: string): number => {
      const logsForTaskAndDay = timeLogData.value.timeLogs.filter(log =>
        log.taskId === taskId && extractLocalDateYMD(log.createdAt) === date
      );
      const timersForTaskAndDay = timeLogData.value.timers.filter(timer =>
        timer.taskId === taskId &&
        (extractLocalDateYMD(timer.startTime) === date || extractLocalDateYMD(timer.endTime) === date)
      );

      const logMinutes = logsForTaskAndDay.reduce((total, log) => total + log.minutes, 0);
      const timerMinutes = timersForTaskAndDay.reduce((total, timer) => total + timer.minutes, 0);

      return logMinutes + timerMinutes;
    };

    const exportTimeLogs = async () => {
      isExporting.value = true;
      try {
        // Create CSV content
        let csvContent = 'Time Log Report\n';
        csvContent += `Week ${selectedWeek.value}, ${selectedYear.value}\n`;
        csvContent += `Period: ${formatWeekPeriod()}\n\n`;
        
        csvContent += 'Time Logs\n';
        csvContent += 'Task,Description,Created At,Duration (Hours)\n';
        timeLogData.value.timeLogs.forEach(log => {
          csvContent += `"${log.taskTitle}","${log.description || ''}","${formatDateTime(log.createdAt)}","${formatHours(log.minutes)}"\n`;
        });
        
        csvContent += '\nTimers\n';
        csvContent += 'Task,Start Time,End Time,Duration (Hours)\n';
        timeLogData.value.timers.forEach(timer => {
          csvContent += `"${timer.taskTitle}","${formatDateTime(timer.startTime)}","${formatDateTime(timer.endTime)}","${formatHours(timer.minutes)}"\n`;
        });
        
        csvContent += `\nSummary\n`;
        csvContent += `Total Logged Time,${formatHours(timeLogData.value.totalLogMinutes)}\n`;
        csvContent += `Total Timer Time,${formatHours(timeLogData.value.totalTimerMinutes)}\n`;
        csvContent += `Grand Total,${formatHours(timeLogData.value.grandTotalMinutes)}\n`;

        // Download CSV
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `time-log-week-${selectedWeek.value}-${selectedYear.value}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } catch (error) {
        console.error('Error exporting time logs:', error);
        alert('Failed to export time logs. Please try again.');
      } finally {
        isExporting.value = false;
      }
    };

    const formatDate = (dateString: string): string => {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    };

    const formatDateTime = (dateString: string): string => {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    const formatTime = (dateString: string): string => {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    const formatHours = (minutes: number): string => {
      if (!minutes) return '0h 0m';
      
      const roundedMinutes = Math.round(minutes);
      let hours = Math.floor(roundedMinutes / 60);
      let mins = roundedMinutes % 60;
      
      if (mins === 60) {
        hours += 1;
        mins = 0;
      }
      
      return `${hours}h ${mins.toString().padStart(2, '0')}m`;
    };

    const formatDateUTC = (dateString: string): string => {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    };

    const formatWeekPeriod = (): string => {
      if (timeLogData.value.weekStart && timeLogData.value.weekEnd) {
        return `${formatDate(timeLogData.value.weekStart)} - ${formatDate(timeLogData.value.weekEnd)}`;
      }
      return `Week ${selectedWeek.value}, ${selectedYear.value}`;
    };

    // Timer Notes Functions
    // Open Timer Notes Modal
    const openTimerNotesModal = (timer: Timer) => {
      selectedTimerForNotes.value = timer;
      showTimerNotesModal.value = true;
      editingTimerNotes.value = {};
      savingTimerNotes.value = {};
    };

    // Close Timer Notes Modal
    const closeTimerNotesModal = () => {
      showTimerNotesModal.value = false;
      selectedTimerForNotes.value = null;
      editingTimerNotes.value = {};
      savingTimerNotes.value = {};
    };

    // Start editing timer notes (inline)
    const startEditTimerNotes = (timerId: number, currentNotes: string) => {
      editingTimerNotes.value[timerId] = currentNotes;
    };

    // Cancel editing timer notes
    const cancelEditTimerNotes = (timerId: number) => {
      delete editingTimerNotes.value[timerId];
    };

    // Save Timer Notes (PUT /api/v1/tasks-timer/{timerId}/notes)
    const saveTimerNotes = async (timerId: number) => {
      if (editingTimerNotes.value[timerId] === undefined) return;

      savingTimerNotes.value[timerId] = true;

      try {
        await api.put(`/api/v1/tasks-timer/${timerId}/notes`, {
          notes: editingTimerNotes.value[timerId],
        });

        // Show success message
        const toast = Swal.mixin({
          toast: true,
          position: 'top',
          showConfirmButton: false,
          timer: 3000,
          customClass: { container: 'toast' },
        });
        toast.fire({
          icon: 'success',
          title: 'Notes saved successfully',
          padding: '10px 20px',
        });

        // Update the timer in the local state
        const timerIndex = timeLogData.value.timers.findIndex(t => t.timerId === timerId);
        if (timerIndex !== -1) {
          timeLogData.value.timers[timerIndex].notes = editingTimerNotes.value[timerId];
        }

        // Update selected timer if it's the same one
        if (selectedTimerForNotes.value && selectedTimerForNotes.value.timerId === timerId) {
          selectedTimerForNotes.value.notes = editingTimerNotes.value[timerId];
        }

        // Exit edit mode
        delete editingTimerNotes.value[timerId];
      } catch (error) {
        console.error('Error saving timer notes:', error);
        const toast = Swal.mixin({
          toast: true,
          position: 'top',
          showConfirmButton: false,
          timer: 3000,
          customClass: { container: 'toast' },
        });
        toast.fire({
          icon: 'error',
          title: 'Failed to save notes',
          padding: '10px 20px',
        });
      } finally {
        savingTimerNotes.value[timerId] = false;
      }
    };

    // Confirm delete timer notes
    const confirmDeleteTimerNotes = async (timerId: number) => {
      const result = await Swal.fire({
        title: 'Are you sure?',
        text: 'This note will be permanently deleted.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!',
      });

      if (result.isConfirmed) {
        await deleteTimerNotes(timerId);
      }
    };

    // Delete Timer Notes (PUT /api/v1/tasks-timer/{timerId}/notes with empty notes)
    const deleteTimerNotes = async (timerId: number) => {
      savingTimerNotes.value[timerId] = true;

      try {
        await api.put(`/api/v1/tasks-timer/${timerId}/notes`, {
          notes: '',
        });

        // Show success message
        const toast = Swal.mixin({
          toast: true,
          position: 'top',
          showConfirmButton: false,
          timer: 3000,
          customClass: { container: 'toast' },
        });
        toast.fire({
          icon: 'success',
          title: 'Note deleted successfully',
          padding: '10px 20px',
        });

        // Update the timer in the local state - set notes to null
        const timerIndex = timeLogData.value.timers.findIndex(t => t.timerId === timerId);
        if (timerIndex !== -1) {
          timeLogData.value.timers[timerIndex].notes = null;
        }

        // Update selected timer if it's the same one
        if (selectedTimerForNotes.value && selectedTimerForNotes.value.timerId === timerId) {
          selectedTimerForNotes.value.notes = null;
        }
      } catch (error) {
        console.error('Error deleting timer notes:', error);
        const toast = Swal.mixin({
          toast: true,
          position: 'top',
          showConfirmButton: false,
          timer: 3000,
          customClass: { container: 'toast' },
        });
        toast.fire({
          icon: 'error',
          title: 'Failed to delete note',
          padding: '10px 20px',
        });
      } finally {
        savingTimerNotes.value[timerId] = false;
      }
    };

    onMounted(async () => {
      const loggedInUserId = getUserIdFromToken();
      if (loggedInUserId) {
        timeLogData.value.userId = loggedInUserId;
      }
      await loadTimeLogs();
    });

    return {
      isLoading,
      isExporting,
      showDetailedLogs,
      timeLogData,
      selectedYear,
      selectedWeek,
      availableYears,
      availableWeeks,
      weekDays,
      uniqueTasks,
      dailyAverage,
      loadTimeLogs,
      previousWeek,
      nextWeek,
      getTimeLogsForTaskAndDay,
      getTimersForTaskAndDay,
      getDayTotal,
      getTaskTotal,
      getTaskDayTotal,
      exportTimeLogs,
      formatDate,
      formatDateTime,
      formatTime,
      formatHours,
      formatWeekPeriod,
      // Timer Notes
      showTimerNotesModal,
      selectedTimerForNotes,
      editingTimerNotes,
      savingTimerNotes,
      openTimerNotesModal,
      closeTimerNotesModal,
      startEditTimerNotes,
      cancelEditTimerNotes,
      saveTimerNotes,
      confirmDeleteTimerNotes,
      deleteTimerNotes
    };
  }
};
</script>

<style scoped>
.form-input {
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.btn-primary {
  transition: background-color 0.2s ease;
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-outline {
  @apply border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors;
}

tr {
  transition: background-color 0.2s ease;
}

/* Harvest-like styling */
.harvest-grid {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.harvest-cell {
  min-height: 60px;
  border-right: 1px solid #e5e7eb;
  border-bottom: 1px solid #e5e7eb;
}

.harvest-task-column {
  background-color: #f9fafb;
  border-right: 2px solid #d1d5db;
  font-weight: 500;
}

.harvest-day-header {
  background-color: #f3f4f6;
  border-bottom: 2px solid #d1d5db;
}

.harvest-total-column {
  background-color: #f9fafb;
  border-left: 2px solid #d1d5db;
  font-weight: 600;
}

/* Time entry badges */
.time-log-badge {
  @apply inline-block px-2 py-1 text-xs font-medium rounded;
}

.time-log-badge.manual {
  @apply bg-blue-100 text-blue-800;
}

.time-log-badge.timer {
  @apply bg-green-100 text-green-800;
}

/* Responsive design */
@media (max-width: 768px) {
  .overflow-x-auto {
    font-size: 0.875rem;
  }
  
  .px-6 {
    padding-left: 1rem;
    padding-right: 1rem;
  }
  
  .py-4 {
    padding-top: 0.75rem;
    padding-bottom: 0.75rem;
  }
  
  .w-80 {
    width: 16rem;
  }
  
  .w-32 {
    width: 8rem;
  }
  
  .w-24 {
    width: 6rem;
  }
}

/* Animation for collapsible section */
.transform {
  transition: transform 0.2s ease-in-out;
}
</style>