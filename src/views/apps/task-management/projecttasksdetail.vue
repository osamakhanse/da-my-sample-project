<template>
  <div class="panel p-6">
    <!-- Loading overlay -->
    <div v-if="isLoading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <span
        class="animate-[spin_3s_linear_infinite] border-8 border-r-warning border-l-primary border-t-danger border-b-success rounded-full w-14 h-14 inline-block align-middle m-auto"></span>
    </div>

    <!-- Time Tracking Summary -->
    <div class="mb-6 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <h2 class="text-xl font-bold mb-4 text-gray-800">Time Tracking Summary</h2>
      <div class="grid grid-cols-3 gap-4">
        <div class="p-4 bg-blue-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Estimated Time</h3>
          <p class="text-2xl font-bold text-blue-600">{{ totalEstimatedTime }} h</p>
        </div>
        <div class="p-4 bg-green-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Spent Time</h3>
          <p class="text-2xl font-bold text-green-600">{{ formatHours(totalSpentTime) }}</p>
        </div>
        <div class="p-4 bg-purple-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Remaining Time</h3>
          <p class="text-2xl font-bold text-purple-600">{{ formatHours(totalRemainingTime) }}</p>
        </div>
      </div>
    </div>

    <!-- Project Header -->
    <div class="mb-8 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="flex justify-between items-start">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">{{ project.projectName }}</h1>
          <div class="flex flex-wrap gap-4 mt-2 text-sm text-gray-600">
            <div>
              <span class="font-medium">Created:</span> {{ formatDate(project.createdAt) }}
            </div>
            <div class="flex items-center">
              <span class="font-medium">Manager:</span>
              <VueMultiselect v-model="projectManager" :options="users" :custom-label="userLabel"
                placeholder="Select manager" :searchable="true" :internal-search="true" :allow-empty="false"
                @select="updateAllAssignments" class="ml-2 w-64" label="name" track-by="id">
                <template v-slot:noResult>
                  <div class="text-gray-500 p-2 text-sm">
                    No users found
                  </div>
                </template>
              </VueMultiselect>
            </div>
          </div>
        </div>
        <div class="flex gap-2">
          <button @click="addNewTask"
            class="btn btn-secondary px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700">
            + Add Task
          </button>
          <button @click="sortTasksByDate"
            class="btn btn-tertiary px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">
            Sort Now
          </button>
          <button @click="goToIntelligentAssign"
            class="btn btn-tertiary px-4 py-2 bg-fuchsia-600 text-white rounded hover:bg-fuchsia-700">
            Intelligent Assigning
          </button>
          <button @click="saveTasks" class="btn btn-primary px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            :disabled="isSaving">
            {{ isSaving ? 'Saving...' : 'Save Tasks' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Task Grid -->
    <div class="overflow-x-auto bg-white rounded-lg border border-gray-200 shadow-sm">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-8">
              <input type="checkbox" v-model="selectAll" @change="toggleSelectAll"
                class="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500">
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Date</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estimated Hours
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Available Hours
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Spent Time</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <template v-for="(task, taskIndex) in tasks" :key="task.id || task.tempId">
            <!-- Parent Task Row -->
            <tr :class="{ 'bg-blue-50': task.expanded, 'bg-white': !task.expanded }">
              <td class="px-6 py-4 whitespace-nowrap">
                <input type="checkbox" v-model="task.include"
                  class="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500">
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <input v-model="task.name"
                    class="form-input bg-transparent border-none focus:border focus:bg-white w-full max-w-md" />
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <input type="date" v-model="task.startDate" @change="onTaskStartDateChange(task, taskIndex)"
                  class="form-input text-sm border border-gray-300 rounded px-2 py-1" />
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <input type="date" v-model="task.dueDate" @change="updateTaskDates(task, taskIndex)"
                  class="form-input text-sm border border-gray-300 rounded px-2 py-1" />

              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <input type="number" v-model.number="task.estimatedTime" min="0"
                  class="form-input text-sm border border-gray-300 rounded px-2 py-1 w-20" />
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <VueMultiselect v-model="task.assignedToUser" :options="users" :custom-label="userLabel"
                  placeholder="Select user" :searchable="true" :internal-search="true" :allow-empty="true"
                  @select="(user) => handleUserAssignment(task, user)" class="w-64" label="name" track-by="id">
                  <template v-slot:noResult>
                    <div class="text-gray-500 p-2 text-sm">
                      No users found
                    </div>
                  </template>
                </VueMultiselect>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span v-if="task.assignedToUser && task.startDate" class="text-sm font-medium"
                  :class="{ 'text-green-600': task.availableHours >= task.estimatedTime, 'text-red-600': task.availableHours < task.estimatedTime }">
                  {{ task.availableHours }}h / {{ task.assignedToUser.availability }}h
                </span>
                <span v-else class="text-sm text-gray-400">-</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span class="text-sm text-gray-600">
                  {{ formatMinutes(task.spentTime) }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <select v-model="task.status" class="form-select text-sm border border-gray-300 rounded px-2 py-1">
                  <option value="To do">To do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Review">Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </td>
              <td class="px-6 py-4 whitespace-nowrap flex gap-2">
                <button @click="toggleTaskExpansion(taskIndex)"
                  class="text-blue-600 hover:text-blue-800 text-sm font-medium">
                  {{ task.expanded ? '▲ Collapse' : '▼ Expand' }}
                </button>
                <button @click="editTask(task)" class="text-green-600 hover:text-green-800 text-sm font-medium">
                  Edit
                </button>
                <button @click="duplicateTask(taskIndex)"
                  class="text-indigo-600 hover:text-indigo-800 text-sm font-medium">
                  Duplicate
                </button>
                <button @click="confirmDeleteTask(taskIndex)"
                  class="text-red-600 hover:text-red-800 text-sm font-medium">
                  Delete
                </button>
              </td>
            </tr>

            <!-- Subtask Rows (visible when expanded) -->
            <template v-if="task.expanded && task.subtasks.length > 0">
              <tr v-for="(subtask, subtaskIndex) in task.subtasks" :key="subtask.id || subtask.tempId"
                class="bg-blue-100 hover:bg-blue-50 transition-colors">
                <td class="px-6 py-4 whitespace-nowrap">
                  <input type="checkbox" v-model="subtask.include"
                    class="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500">
                </td>
                <td class="px-6 py-4 whitespace-nowrap pl-12">
                  <div class="flex items-center">
                    <span class="mr-2 text-gray-500">↳</span>
                    <input v-model="subtask.roomName"
                      class="form-input bg-transparent border-none focus:border focus:bg-white w-full max-w-md" />
                  </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <input type="date" v-model="subtask.startDate"
                    @change="onSubtaskStartDateChange(taskIndex, subtaskIndex)"
                    class="form-input text-sm border border-gray-300 rounded px-2 py-1" />
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <input type="date" v-model="subtask.dueDate" @change="updateSubtaskDates(taskIndex, subtaskIndex)"
                    class="form-input text-sm border border-gray-300 rounded px-2 py-1" />
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <input type="number" v-model.number="subtask.hours" min="0"
                    class="form-input text-sm border border-gray-300 rounded px-2 py-1 w-20" />
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="flex items-center">
                    <span v-if="subtask.assignedToUser" class="text-sm text-gray-700">
                      {{ subtask.assignedToUser.name }}
                    </span>
                    <span v-else class="text-sm text-gray-400">Unassigned</span>
                  </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <span v-if="subtask.assignedToUser && subtask.startDate" class="text-sm font-medium"
                    :class="{ 'text-green-600': subtask.availableHours >= subtask.hours, 'text-red-600': subtask.availableHours < subtask.hours }">
                    {{ subtask.availableHours }}h / {{ subtask.assignedToUser.availability }}h
                  </span>
                  <span v-else class="text-sm text-gray-400">-</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <span class="text-sm text-gray-600">
                    {{ formatMinutes(subtask.spentTime) }}
                  </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <select v-model="subtask.status" class="form-select text-sm border border-gray-300 rounded px-2 py-1">
                    <option value="To do">To do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Review">In Review</option>
                    <option value="Completed">Completed</option>
                  </select>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <button @click="deleteSubtask(taskIndex, subtaskIndex)"
                    class="text-red-600 hover:text-red-800 text-sm font-medium">
                    Delete
                  </button>
                </td>
              </tr>
              <!-- Add Subtask Button -->
              <tr>
                <td colspan="10" class="px-6 py-2 text-center">
                  <button @click="addSubtask(taskIndex)" class="text-blue-600 hover:text-blue-800 text-sm font-medium">
                    + Add Subtask
                  </button>
                </td>
              </tr>
            </template>
          </template>
        </tbody>
      </table>
    </div>

    <!-- Timeline Visualization -->
    <div class="mt-12 bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
      <h2 class="text-xl font-bold mb-6 text-gray-800">Project Timeline</h2>
      <div class="overflow-x-auto">
        <div class="min-w-full" style="min-width: 800px;">
          <!-- Timeline Header -->
          <div class="flex mb-2">
            <div class="w-48 flex-shrink-0"></div>
            <div v-for="(week, index) in timelineWeeks" :key="index"
              class="flex-1 text-center border-b-2 border-gray-300 pb-2 min-w-24">
              <div class="text-xs text-gray-500">{{ formatWeekDate(week.startDate) }}</div>
              <div class="text-xs text-gray-500">Week {{ index + 1 }}</div>
            </div>
          </div>

          <!-- Manager Row -->
          <div class="flex items-center mb-1 h-10">
            <div class="w-48 flex-shrink-0 pr-2 font-medium text-sm">Manager</div>
            <div class="flex-1 flex relative h-full">
              <div v-for="(week, index) in timelineWeeks" :key="index"
                class="flex-1 border-r border-gray-200 relative min-w-24">
                <div class="absolute inset-0 flex items-center justify-center">
                  <span class="text-xs text-gray-600 truncate px-1">
                    {{ getManagerName() }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Task Bars -->
          <div v-for="(task, index) in timelineTasks" :key="index" class="flex items-center mb-1 h-10">
            <div class="w-48 flex-shrink-0 pr-2 truncate text-sm">
              <div class="font-medium">{{ task.name }}</div>
              <div class="text-xs text-gray-500">{{ task.assignedToName || 'Unassigned' }}</div>
            </div>
            <div class="flex-1 flex relative h-full">
              <div v-for="(week, weekIndex) in timelineWeeks" :key="weekIndex"
                class="flex-1 border-r border-gray-200 relative min-w-24">
                <template v-if="isTaskInWeek(task, weekIndex)">
                  <div class="absolute top-1 left-1 right-1 bottom-1 rounded" :class="{
                    'bg-blue-400': !isLastWeekForTask(task, weekIndex),
                    'bg-blue-500': isLastWeekForTask(task, weekIndex),
                    'bg-green-500': task.status == 'Completed',
                    'bg-yellow-500': task.status == 'In Progress',
                    'bg-purple-500': task.status == 'Review'
                  }">
                    <div
                      class="absolute inset-0 flex items-center justify-center text-xs text-white font-medium truncate px-1">
                      <span v-if="isLastWeekForTask(task, weekIndex)">
                        {{ task.estimatedTime }}h
                      </span>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div v-if="showDeleteModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white p-6 rounded-lg shadow-lg max-w-md w-full">
        <h3 class="text-lg font-medium text-gray-900 mb-4">Confirm Deletion</h3>
        <p class="text-sm text-gray-600 mb-6">Are you sure you want to delete this task? This action cannot be undone.
        </p>
        <div class="flex justify-end gap-3">
          <button @click="showDeleteModal = false"
            class="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button @click="deleteTaskConfirmed"
            class="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700">
            Delete
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import api from '@/services/request-interceptor';
import { useRouter } from 'vue-router';
import VueMultiselect from 'vue-multiselect';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  availability: number; // hours per week
}

interface Comment {
  id: number;
  content: string;
  createdAt: string;
  createdByEmail: string;
  createdByName: string;
}

interface RoomTask {
  id: number;
  roomId: string;
  roomType: string;
  roomName: string;
  estimatedHours: number;
  startDate?: string;
  dueDate?: string;
  spentTime?: number;
}

interface Task {
  id: number;
  taskNumber: string;
  title: string;
  summary: string;
  description: string;
  taskType: string;
  status: string;
  priority: string;
  label: string;
  startDate: string;
  dueDate: string;
  projectId: number;
  projectName: string;
  assignedToUserId: number;
  assignedToUserName: string;
  reportedByUserId: number;
  reportedByUserName: string;
  parentTaskId: number;
  estimatedTime: number;
  sprint: string;
  storyPoints: number;
  spentTime: number;
  roomTasks: RoomTask[];
  comments: Comment[];
}

interface Project {
  projectName: string;
  createdAt: string;
  managerId?: number;
  rooms: any[];
  client: any;
}

interface UITask {
  id?: number;
  tempId?: string;
  name: string;
  subtasks: UISubtask[];
  assignedToUser: User | null;
  status: string;
  expanded: boolean;
  ruleType: string;
  include: boolean;
  sprint: string;
  startDate: string;
  dueDate: string;
  summary?: string;
  description?: string;
  priority?: string;
  label?: string;
  estimatedTime: number;
  spentTime: number;
  storyPoints?: number;
  availableHours: number;
}

interface UISubtask {
  id?: number;
  tempId?: string;
  name: string;
  hours: number;
  assignedToUser: User | null;
  status: string;
  roomId?: string;
  roomName?: string;
  include: boolean;
  startDate: string;
  dueDate: string;
  roomType?: string;
  spentTime: number;
  availableHours: number;
}

interface TimelineWeek {
  startDate: Date;
  endDate: Date;
}

interface AvailableHoursResponse {
  userId: number;
  userName: string;
  availableHours: number;
  weekStart: string;
  weekEnd: string;
}

export default {
  components: {
    VueMultiselect
  },
  setup() {
    const router = useRouter();
    const route = useRoute();
    const projectId = route.params.projectId as string;

    const isLoading = ref(true);
    const isSaving = ref(false);
    const selectAll = ref(false);
    const showDeleteModal = ref(false);
    const taskToDelete = ref<number | null>(null);
    const project = ref<Project>({ projectName: '', createdAt: '', rooms: [], client: {} });
    const projectManager = ref<User | null>(null);
    const users = ref<User[]>([]);
    const apiTasks = ref<Task[]>([]);
    const tasks = ref<UITask[]>([]);
    const timelineWeeks = ref<TimelineWeek[]>([]);

    // Computed properties for time tracking summary
    const totalEstimatedTime = computed(() => {
      return tasks.value.reduce((total, task) => {
        return total + (task.estimatedTime || 0);
      }, 0);
    });

    const totalSpentTime = computed(() => {
      return tasks.value.reduce((total, task) => {
        return total + (task.spentTime || 0);
      }, 0);
    });

    const totalRemainingTime = computed(() => {
      return Math.max(0, totalEstimatedTime.value * 60 - totalSpentTime.value);
    });

    const timelineTasks = computed(() => {
      return tasks.value
        .filter(task => task.include)
        .map(task => {
          const assignedUser = task.assignedToUser;

          let firstWeekIndex = -1;
          let lastWeekIndex = -1;

          if (task.startDate || task.dueDate) {
            const taskStart = parseDateInput(task.startDate);
            const taskEnd = parseDateInput(task.dueDate);

            timelineWeeks.value.forEach((week, index) => {
              const weekStart = week.startDate;
              const weekEnd = week.endDate;

              if ((taskStart && taskStart <= weekEnd) ||
                (taskEnd && taskEnd >= weekStart) ||
                (!taskStart && !taskEnd && index == 0)) {
                if (firstWeekIndex == -1) firstWeekIndex = index;
                lastWeekIndex = index;
              }
            });
          } else {
            firstWeekIndex = 0;
            lastWeekIndex = 0;
          }

          return {
            ...task,
            firstWeekIndex,
            lastWeekIndex,
            assignedToName: assignedUser?.name
          };
        });
    });

    const fetchUsers = async () => {
      try {
        const response = await api.get('/api/v1/users/all');
        users.value = response.data;
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };

    const fetchProject = async () => {
      try {
        const projectResponse = await api.get(`/api/v1/projects/${projectId}`);
        project.value = projectResponse.data;

        // Find the manager user object
        if (projectResponse.data.assignedManagerId) {
          projectManager.value = users.value.find(u => u.id == projectResponse.data.assignedManagerId) || null;
        }

        await fetchProjectTasks();
      } catch (error) {
        console.error('Error fetching project:', error);
      } finally {
        isLoading.value = false;
      }
    };

    const fetchProjectTasks = async () => {
      try {
        const response = await api.get(`/api/v1/projects/${projectId}/tasks`);
        apiTasks.value = response.data;
        transformTasksForUI();
        // Auto-sort on page load (same behavior as "Sort Now" button)
        tasks.value.sort((a, b) => {
          if (!a.startDate && !b.startDate) return 0;
          if (!a.startDate) return 1;
          if (!b.startDate) return -1;
          const da = parseDateInput(a.startDate)?.getTime() ?? Number.POSITIVE_INFINITY;
          const db = parseDateInput(b.startDate)?.getTime() ?? Number.POSITIVE_INFINITY;
          return da - db;
        });
        generateTimelineWeeks();
      } catch (error) {
        console.error('Error fetching tasks:', error);
      }
    };

    const transformTasksForUI = () => {
      tasks.value = apiTasks.value.map(task => {
        const assignedUser = users.value.find(u => u.id == task.assignedToUserId);
        const assignedUserCopy = assignedUser ? JSON.parse(JSON.stringify(assignedUser)) : null;

        return {
          id: task.id,
          name: task.title,
          subtasks: task.roomTasks.map(roomTask => {
            return {
              id: roomTask.id,
              name: `${task.title} - ${roomTask.roomName}`,
              hours: roomTask.estimatedHours,
              assignedToUser: assignedUser ? JSON.parse(JSON.stringify(assignedUser)) : null,
              status: task.status,
              roomId: roomTask.roomId,
              roomName: roomTask.roomName,
              roomType: roomTask.roomType,
              include: true,
              startDate: roomTask.startDate || task.startDate || '',
              dueDate: roomTask.dueDate || task.dueDate || '',
              spentTime: roomTask.spentTime || 0,
              availableHours: 0
            };
          }),
          assignedToUser: assignedUserCopy,
          status: task.status,
          expanded: false,
          ruleType: task.taskType,
          include: true,
          sprint: task.sprint || '1',
          startDate: task.startDate || '',
          dueDate: task.dueDate || '',
          summary: task.summary,
          description: task.description,
          priority: task.priority,
          label: task.label,
          estimatedTime: task.estimatedTime || 0,
          spentTime: task.spentTime || 0,
          storyPoints: task.storyPoints,
          availableHours: 0
        };
      });

      // Fetch available hours for each task and subtask
      tasks.value.forEach(async (task, taskIndex) => {
        if (task.assignedToUser && task.startDate) {
          await fetchAvailableHours(task, taskIndex);
        }

        task.subtasks.forEach(async (subtask, subtaskIndex) => {
          if (subtask.assignedToUser && subtask.startDate) {
            await fetchSubtaskAvailableHours(taskIndex, subtaskIndex);
          }
        });
      });
    };

    const generateTimelineWeeks = () => {
      const allDates: Date[] = [];

      tasks.value.forEach(task => {
        const taskStart = parseDateInput(task.startDate);
        const taskDue = parseDateInput(task.dueDate);
        if (taskStart) allDates.push(taskStart);
        if (taskDue) allDates.push(taskDue);

        task.subtasks.forEach(subtask => {
          const subStart = parseDateInput(subtask.startDate);
          const subDue = parseDateInput(subtask.dueDate);
          if (subStart) allDates.push(subStart);
          if (subDue) allDates.push(subDue);
        });
      });

      if (allDates.length == 0) {
        const startDate = new Date();
        const day = startDate.getDay();
        const diff = startDate.getDate() - day + (day == 0 ? -6 : 1);
        startDate.setDate(diff);
        startDate.setHours(0, 0, 0, 0);

        timelineWeeks.value = Array.from({ length: 4 }, (_, i) => {
          const weekStart = new Date(startDate);
          weekStart.setDate(weekStart.getDate() + i * 7);
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekEnd.getDate() + 6);
          return { startDate: weekStart, endDate: weekEnd };
        });
        return;
      }

      const minDate = new Date(Math.min(...allDates.map(date => date.getTime())));
      const maxDate = new Date(Math.max(...allDates.map(date => date.getTime())));

      const minDay = minDate.getDay();
      const minDiff = minDate.getDate() - minDay + (minDay == 0 ? -6 : 1);
      minDate.setDate(minDiff);
      minDate.setHours(0, 0, 0, 0);

      const maxDay = maxDate.getDay();
      const maxDiff = maxDate.getDate() + (6 - maxDay);
      maxDate.setDate(maxDiff);
      maxDate.setHours(23, 59, 59, 999);

      const diffTime = Math.abs(maxDate.getTime() - minDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const numWeeks = Math.ceil(diffDays / 7);

      timelineWeeks.value = Array.from({ length: numWeeks }, (_, i) => {
        const weekStart = new Date(minDate);
        weekStart.setDate(weekStart.getDate() + i * 7);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        return { startDate: weekStart, endDate: weekEnd };
      });
    };

    function toISODateOnly(date: Date): string {
      // Ensure date-only string in local timezone without UTC shifting issues
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }

    function parseDateInput(dateString: string): Date | null {
      if (!dateString) return null;
      // If it's a pure date (YYYY-MM-DD), treat it as a local calendar day (no timezone conversion).
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
      if (m) {
        const year = Number(m[1]);
        const monthIndex = Number(m[2]) - 1; // 0-based
        const day = Number(m[3]);
        const d = new Date(year, monthIndex, day);
        d.setHours(0, 0, 0, 0);
        return Number.isNaN(d.getTime()) ? null : d;
      }
      // Fallback for full ISO strings with time/timezone or other parseable formats.
      const d = new Date(dateString);
      return Number.isNaN(d.getTime()) ? null : d;
    }

    const getFridayOfWeek = (startDate: string): string => {
      if (!startDate) return '';
      const d = parseDateInput(startDate);
      if (!d) return '';

      // Week is Monday -> Sunday. Find Monday of this week, then add 4 days to get Friday.
      const day = d.getDay(); // 0 (Sun) ... 6 (Sat) in local time
      const diffToMonday = (day + 6) % 7; // Monday=0, Sunday=6
      const monday = new Date(d);
      monday.setDate(d.getDate() - diffToMonday);
      monday.setHours(0, 0, 0, 0);

      const friday = new Date(monday);
      friday.setDate(monday.getDate() + 4);
      return toISODateOnly(friday);
    };

    const fetchAvailableHours = async (task: UITask, taskIndex: number) => {
      console.log(taskIndex);
      if (!task.assignedToUser || !task.startDate) return;

      try {
        const response = await api.get<AvailableHoursResponse>(`/api/v1/users/${task.assignedToUser.id}/available-hours`, {
          params: {
            startDate: task.startDate,
            endDate: task.dueDate || task.startDate
          }
        });

        tasks.value[taskIndex].availableHours = response.data.availableHours;
      } catch (error) {
        console.error('Error fetching available hours:', error);
        tasks.value[taskIndex].availableHours = 0;
      }
    };

    const fetchSubtaskAvailableHours = async (taskIndex: number, subtaskIndex: number) => {
      const subtask = tasks.value[taskIndex].subtasks[subtaskIndex];
      if (!subtask.assignedToUser || !subtask.startDate) return;

      try {
        const response = await api.get<AvailableHoursResponse>(`/api/v1/users/${subtask.assignedToUser.id}/available-hours`, {
          params: {
            startDate: subtask.startDate
          }
        });

        tasks.value[taskIndex].subtasks[subtaskIndex].availableHours = response.data.availableHours;
      } catch (error) {
        console.error('Error fetching available hours for subtask:', error);
        tasks.value[taskIndex].subtasks[subtaskIndex].availableHours = 0;
      }
    };

    const updateTaskDates = async (task: UITask, taskIndex: number) => {
      generateTimelineWeeks();
      if (taskIndex !== -1 && task.assignedToUser && task.startDate) {
        await fetchAvailableHours(task, taskIndex);

        // Also update available hours for all subtasks
        tasks.value[taskIndex].subtasks.forEach(async (subtask, subtaskIndex) => {
          if (subtask.assignedToUser && subtask.startDate) {
            await fetchSubtaskAvailableHours(taskIndex, subtaskIndex);
          }
        });
      }
    };

    const onTaskStartDateChange = async (task: UITask, taskIndex: number) => {
      if (task.startDate) {
        const friday = getFridayOfWeek(task.startDate);
        if (friday) task.dueDate = friday;
      }
      await updateTaskDates(task, taskIndex);
    };

    const updateSubtaskDates = async (taskIndex: number, subtaskIndex: number) => {
      generateTimelineWeeks();
      const subtask = tasks.value[taskIndex].subtasks[subtaskIndex];
      if (subtask.assignedToUser && subtask.startDate) {
        await fetchSubtaskAvailableHours(taskIndex, subtaskIndex);
      }
    };

    const onSubtaskStartDateChange = async (taskIndex: number, subtaskIndex: number) => {
      const subtask = tasks.value[taskIndex].subtasks[subtaskIndex];
      if (subtask.startDate) {
        const friday = getFridayOfWeek(subtask.startDate);
        if (friday) subtask.dueDate = friday;
      }
      await updateSubtaskDates(taskIndex, subtaskIndex);
    };

    const toggleTaskExpansion = (index: number) => {
      tasks.value[index].expanded = !tasks.value[index].expanded;
    };

    const formatDate = (dateString: string): string => {
      if (!dateString) return 'N/A';
      const date = parseDateInput(dateString);
      if (!date) return 'N/A';
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    };

    const formatWeekDate = (date: Date): string => {
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 6);

      if (date.getMonth() == endDate.getMonth()) {
        return `${date.toLocaleDateString('en-US', { month: 'short' })} ${date.getDate()}-${endDate.getDate()}`;
      }
      return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    };

    const formatMinutes = (minutes: number): string => {
      if (!minutes) return '0m';
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
    };

    const formatHours = (minutes: number): string => {
      if (!minutes) return '0h 0m';
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m`;
    };

    const userLabel = (user: User) => {
      return user ? user.name : '';
    };

    const handleUserAssignment = async (task: UITask, user: User | null) => {
      const taskIndex = tasks.value.findIndex(t =>
        (t.id && task.id && t.id === task.id) ||
        (t.tempId && task.tempId && t.tempId === task.tempId)
      );

      if (taskIndex === -1) return;

      // Create a new user object to ensure reactivity
      const userCopy = user ? JSON.parse(JSON.stringify(user)) : null;

      // Create new subtasks array with updated assignments
      const updatedSubtasks = tasks.value[taskIndex].subtasks.map(subtask => ({
        ...subtask,
        assignedToUser: userCopy ? JSON.parse(JSON.stringify(userCopy)) : null
      }));

      // Create a new task object with updated user and subtasks
      const updatedTask = {
        ...tasks.value[taskIndex],
        assignedToUser: userCopy,
        subtasks: updatedSubtasks
      };

      // Update the tasks array immutably
      tasks.value = [
        ...tasks.value.slice(0, taskIndex),
        updatedTask,
        ...tasks.value.slice(taskIndex + 1)
      ];

      if (userCopy && updatedTask.startDate) {
        await fetchAvailableHours(updatedTask, taskIndex);
      }

      // Update available hours for all subtasks
      updatedTask.subtasks.forEach(async (subtask, subtaskIndex) => {
        if (userCopy && subtask.startDate) {
          await fetchSubtaskAvailableHours(taskIndex, subtaskIndex);
        }
      });
    };

    const updateAllAssignments = async () => {
      tasks.value.forEach(async (task, taskIndex) => {
        if (!task.assignedToUser) {
          task.assignedToUser = projectManager.value;
        }

        task.subtasks.forEach((subtask: UISubtask) => {
          if (!subtask.assignedToUser) {
            subtask.assignedToUser = projectManager.value ? JSON.parse(JSON.stringify(projectManager.value)) : null;
          }
        });

        if (task.assignedToUser && task.startDate) {
          await fetchAvailableHours(task, taskIndex);
        }
      });
    };

    const toggleSelectAll = () => {
      tasks.value.forEach(task => {
        task.include = selectAll.value;
        task.subtasks.forEach((subtask: UISubtask) => {
          subtask.include = selectAll.value;
        });
      });
    };

    const addNewTask = () => {
      const today = new Date().toISOString().split('T')[0];
      const newTask: UITask = {
        tempId: `temp-${Date.now()}`,
        name: 'New Task',
        subtasks: [],
        assignedToUser: null,
        status: 'To do',
        expanded: true,
        ruleType: 'design',
        include: true,
        sprint: '1',
        startDate: today,
        dueDate: today,
        summary: '',
        description: '',
        priority: 'medium',
        label: '',
        estimatedTime: 0,
        spentTime: 0,
        storyPoints: 0,
        availableHours: 0
      };
      tasks.value.unshift(newTask);
      generateTimelineWeeks();
    };

    const duplicateTask = (taskIndex: number) => {
      const taskToDuplicate = tasks.value[taskIndex];

      // Find how many copies already exist
      const copyCount = tasks.value.filter(t =>
        t.name.startsWith(taskToDuplicate.name + ' (Copy')
      ).length;

      const newTaskName = `${taskToDuplicate.name} (Copy ${copyCount + 1})`;

      // Calculate new dates (shift by 1 week)
      const shiftDate = (dateString: string) => {
        if (!dateString) return '';
        const date = parseDateInput(dateString);
        if (!date) return '';
        date.setDate(date.getDate() + 7);
        return toISODateOnly(date);
      };

      const newStartDate = shiftDate(taskToDuplicate.startDate);
      const newDueDate = shiftDate(taskToDuplicate.dueDate);

      // Deep clone the task
      const newTask: UITask = {
        ...JSON.parse(JSON.stringify(taskToDuplicate)),
        id: null,
        tempId: `temp-${Date.now()}`,
        name: newTaskName,
        startDate: newStartDate,
        dueDate: newDueDate,
        expanded: true,
        availableHours: 0
      };

      // Update subtask dates as well
      newTask.subtasks = newTask.subtasks.map(subtask => ({
        ...subtask,
        id: undefined,
        tempId: `temp-sub-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        startDate: shiftDate(subtask.startDate),
        dueDate: shiftDate(subtask.dueDate),
        availableHours: 0
      }));

      // Insert the new task right after the original
      tasks.value.splice(taskIndex + 1, 0, newTask);
      generateTimelineWeeks();
    };

    const addSubtask = (taskIndex: number) => {
      const task = tasks.value[taskIndex];
      const newSubtask: UISubtask = {
        tempId: `temp-sub-${Date.now()}`,
        name: `Subtask ${task.subtasks.length + 1}`,
        hours: 0,
        assignedToUser: task.assignedToUser ? JSON.parse(JSON.stringify(task.assignedToUser)) : null,
        status: 'To do',
        include: true,
        startDate: task.startDate || '',
        dueDate: task.dueDate || '',
        roomId: '',
        roomName: `Room ${task.subtasks.length + 1}`, // Add default roomName
        roomType: '',
        spentTime: 0,
        availableHours: 0
      };

      // Create a new task object with the updated subtasks array
      const updatedTask = {
        ...task,
        subtasks: [...task.subtasks, newSubtask]
      };

      // Update the tasks array
      tasks.value.splice(taskIndex, 1, updatedTask);
      generateTimelineWeeks();
    };

    const sortTasksByDate = () => {
      tasks.value.sort((a, b) => {
        if (!a.startDate && !b.startDate) return 0;
        if (!a.startDate) return 1;
        if (!b.startDate) return -1;
        const da = parseDateInput(a.startDate)?.getTime() ?? Number.POSITIVE_INFINITY;
        const db = parseDateInput(b.startDate)?.getTime() ?? Number.POSITIVE_INFINITY;
        return da - db;
      });
      generateTimelineWeeks();
    };

    const goToIntelligentAssign = () => {
      router.push({
        name: 'task-management-intelligent-assign',
        params: { projectId }
      });
    };

    const editTask = (task: UITask) => {
      if (task.id) {
        router.push({
          name: 'task-management-add',
          params: {
            taskId: task.id.toString()
          }
        });
      } else if (task.tempId) {
        console.warn("Cannot edit unsaved task");
      }
    };

    const confirmDeleteTask = (taskIndex: number) => {
      taskToDelete.value = taskIndex;
      showDeleteModal.value = true;
    };

    const deleteTaskConfirmed = () => {
      if (taskToDelete.value !== null) {
        tasks.value.splice(taskToDelete.value, 1);
        taskToDelete.value = null;
        showDeleteModal.value = false;
        generateTimelineWeeks();
      }
    };

    const deleteSubtask = (taskIndex: number, subtaskIndex: number) => {
      tasks.value[taskIndex].subtasks.splice(subtaskIndex, 1);
      generateTimelineWeeks();
    };

    const getManagerName = () => {
      return projectManager.value?.name || 'Unassigned Manager';
    };

    const isTaskInWeek = (task: any, weekIndex: number) => {
      if (weekIndex < 0 || weekIndex >= timelineWeeks.value.length) return false;

      const week = timelineWeeks.value[weekIndex];
      const taskStart = parseDateInput(task.startDate);
      const taskEnd = parseDateInput(task.dueDate);

      if (!taskStart && !taskEnd) return weekIndex == 0;

      const weekStart = week.startDate;
      const weekEnd = week.endDate;

      if (taskStart && taskEnd) {
        return (taskStart <= weekEnd && taskEnd >= weekStart);
      } else if (taskStart) {
        return taskStart <= weekEnd;
      } else if (taskEnd) {
        return taskEnd >= weekStart;
      }

      return false;
    };

    const isLastWeekForTask = (task: any, weekIndex: number) => {
      return weekIndex == task.lastWeekIndex;
    };

    const saveTasks = async () => {
      isSaving.value = true;
      try {
        const payload = {
          projectId: parseInt(projectId),
          managerId: projectManager.value?.id || null,
          tasks: tasks.value.map(task => ({
            id: task.id || null,
            title: task.name,
            summary: task.summary || '',
            description: task.description || '',
            taskType: task.ruleType,
            status: task.status.charAt(0).toUpperCase() + task.status.slice(1).replace('-', ' '),
            priority: task.priority || 'medium',
            label: task.label || '',
            startDate: task.startDate,
            dueDate: task.dueDate,
            projectId: parseInt(projectId),
            assignedToUserId: task.assignedToUser?.id || 0,
            reportedByUserId: 0,
            parentTaskId: 0,
            estimatedTime: task.estimatedTime || 0,
            sprint: task.sprint || '1',
            storyPoints: task.storyPoints || 0,
            spentTime: task.spentTime || 0,
            roomTasks: task.subtasks.map(subtask => ({
              id: subtask.id || null,
              roomId: subtask.roomId || '',
              roomType: subtask.roomType || '',
              roomName: subtask.roomName || '',
              estimatedHours: subtask.hours,
              spentTime: subtask.spentTime || 0,
              startDate: subtask.startDate,
              dueDate: subtask.dueDate
            }))
          }))
        };

        const response = await api.put('/api/v1/tasks/bulk', payload);

        if (response.status == 200) {
          alert('Tasks saved successfully!');
          await fetchProjectTasks();
        } else {
          throw new Error(response.data?.message || 'Failed to save tasks');
        }
      } catch (error) {
        console.error('Error saving tasks:', error);
        let errorMessage = 'Please try again.';
        if (error instanceof Error) {
          errorMessage = error.message || errorMessage;
        }
        alert(`Failed to save tasks: ${errorMessage}`);
      } finally {
        isSaving.value = false;
      }
    };

    onMounted(async () => {
      await fetchUsers();
      await fetchProject();
    });

    return {
      isLoading,
      isSaving,
      selectAll,
      showDeleteModal,
      project,
      projectManager,
      users,
      tasks,
      timelineWeeks,
      timelineTasks,
      totalEstimatedTime,
      totalSpentTime,
      totalRemainingTime,
      fetchProject,
      toggleTaskExpansion,
      formatDate,
      formatWeekDate,
      formatMinutes,
      formatHours,
      userLabel,
      handleUserAssignment,
      updateAllAssignments,
      toggleSelectAll,
      getManagerName,
      isTaskInWeek,
      isLastWeekForTask,
      addNewTask,
      addSubtask,
      duplicateTask,
      sortTasksByDate,
      goToIntelligentAssign,
      editTask,
      confirmDeleteTask,
      deleteTaskConfirmed,
      deleteSubtask,
      saveTasks,
      updateTaskDates,
      onTaskStartDateChange,
      updateSubtaskDates,
      onSubtaskStartDateChange
    };
  }
};
</script>

<style scoped>
.form-input.bg-transparent {
  background-color: transparent;
}

.form-input.bg-transparent:focus {
  background-color: white;
  border: 1px solid #e5e7eb;
}

.btn-primary {
  transition: background-color 0.2s ease;
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-secondary {
  transition: background-color 0.2s ease;
}

.btn-tertiary {
  transition: background-color 0.2s ease;
  background-color: #4f46e5;
}

.btn-tertiary:hover {
  background-color: #4338ca;
}

.table-responsive {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.timeline-task {
  transition: all 0.3s ease;
}

.timeline-task:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

tr {
  transition: background-color 0.2s ease;
}

input[type="date"] {
  max-width: 150px;
}

input[type="number"] {
  max-width: 80px;
}

/* VueMultiselect styles */
:deep(.multiselect) {
  min-width: 200px;
  max-width: 250px;
  @apply text-sm;
}

:deep(.multiselect__tags) {
  @apply border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700;
  min-height: 36px;
  padding: 6px 40px 0 8px;
}

:deep(.multiselect__input),
:deep(.multiselect__single) {
  @apply bg-transparent text-gray-700 dark:text-gray-300 text-sm;
  margin-bottom: 0;
  padding-left: 0;
}

:deep(.multiselect__placeholder) {
  @apply text-gray-400 dark:text-gray-500 mb-0;
  padding-top: 0;
}

:deep(.multiselect__select) {
  height: 34px;
}

:deep(.multiselect__option--highlight) {
  @apply bg-primary text-white;
}

:deep(.multiselect__option--selected) {
  @apply bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300;
}

:deep(.multiselect__option--selected.multiselect__option--highlight) {
  @apply bg-red-500 text-white;
}

:deep(.multiselect__content-wrapper) {
  @apply border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700;
}

:deep(.multiselect__tag) {
  @apply bg-primary text-white;
}

:deep(.multiselect__tag-icon) {
  @apply bg-primary text-white hover:bg-red-600;
}

:deep(.multiselect__tag-icon:after) {
  @apply text-white;
}
</style>