<template>
  <div class="project-timeline-container">
    <!-- Controls Section -->
    <div class="controls mb-5 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center space-x-4">
          <!-- Date Range Picker -->
          <div class="filter-group">
            <label class="filter-label">Date Range:</label>
            <div class="flex space-x-2">
              <input type="date" v-model="startDateLocal" class="filter-select" @change="handleDateChange">
              <span class="self-center">to</span>
              <input type="date" v-model="endDateLocal" class="filter-select" @change="handleDateChange">
              
              <!-- Project Filter -->
              <div class="filter-group relative">
                <label class="filter-label">Filter by Project:</label>
                <div class="relative">
                  <input type="text" v-model="projectSearch" @focus="showProjectDropdown = true"
                    @blur="handleProjectBlur" placeholder="Search projects..."
                    class="filter-select w-full pr-8">
                  <span class="absolute right-3 top-3">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400"
                      fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                  <div v-if="showProjectDropdown"
                    class="absolute z-50 mt-1 w-full bg-white dark:bg-gray-700 shadow-lg rounded-md max-h-60 overflow-auto">
                    <button @click="selectProject(null)"
                      class="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600 font-medium">
                      All Projects
                    </button>
                    <div v-if="filteredProjectsDropdown.length == 0"
                      class="px-4 py-2 text-sm text-gray-500">
                      No projects found
                    </div>
                    <template v-else>
                      <div
                        class="px-4 py-2 text-sm text-gray-500 border-t border-b border-gray-200 dark:border-gray-600">
                        {{ filteredProjectsDropdown.length }} projects
                      </div>
                      <button v-for="project in filteredProjectsDropdown" :key="project.id"
                        @click="selectProject(project)"
                        class="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600">
                        {{ project.projectName }}
                      </button>
                    </template>
                  </div>
                </div>
              </div>

              <!-- Member Filter -->
              <div class="filter-group relative">
                <label class="filter-label">Filter by Team Member:</label>
                <div class="relative">
                  <div class="flex items-center flex-wrap gap-1 min-h-[42px] p-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700">
                    <!-- Selected members chips -->
                    <div v-for="member in selectedMembers" :key="member.id" 
                      class="flex items-center bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded-full text-xs">
                      {{ member.name }}
                      <button @click="removeMember(member.id)" class="ml-1 text-blue-500 dark:text-blue-300 hover:text-blue-700 dark:hover:text-blue-100">
                        &times;
                      </button>
                    </div>
                    <input type="text" v-model="memberSearch" @focus="showMemberDropdown = true"
                      @blur="handleMemberBlur" placeholder="Search members..."
                      class="flex-grow min-w-[100px] p-1 bg-transparent outline-none">
                  </div>
                  <span class="absolute right-3 top-3">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400"
                      fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                  <div v-if="showMemberDropdown"
                    class="absolute z-50 mt-1 w-full bg-white dark:bg-gray-700 shadow-lg rounded-md max-h-60 overflow-auto">
                    <button @click="clearMembers"
                      class="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600 font-medium">
                      Clear All
                    </button>
                    <div v-if="filteredMembersDropdown.length == 0"
                      class="px-4 py-2 text-sm text-gray-500">
                      No members found
                    </div>
                    <template v-else>
                      <div
                        class="px-4 py-2 text-sm text-gray-500 border-t border-b border-gray-200 dark:border-gray-600">
                        {{ filteredMembersDropdown.length }} members
                      </div>
                      <button v-for="member in filteredMembersDropdown" :key="member.id"
                        @mousedown.prevent="toggleMember(member)"
                        class="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600 flex items-center">
                        <input type="checkbox" 
                          :checked="isMemberSelected(member.id)"
                          class="mr-2 rounded text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-600">
                        {{ member.name }}
                      </button>
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center space-x-2">
          <button v-if="canCreateTask" class="btn btn-primary" @click="openCreateTaskModal">
            Create Task
          </button>
        </div>
      </div>
    </div>

    <!-- Debug Info -->
    <div class="debug-info text-xs text-gray-500 p-2 mb-2 bg-gray-100 dark:bg-gray-800 rounded">
      <div>Client Timezone: {{ clientTimezone }}</div>
      <div>UTC Dates: {{ startDateUTC }} to {{ endDateUTC }}</div>
      <div>Local Dates: {{ startDateLocal }} to {{ endDateLocal }}</div>
      <div>Selected Members: {{ selectedMembers.map(m => m.name).join(', ') }}</div>
      <div>Current Week: {{ currentWeekId }}</div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-10">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 inline-block"></div>
      <p class="mt-2">Loading timeline data...</p>
    </div>

    <!-- Timeline View -->
    <div v-else class="timeline-wrapper" ref="timelineWrapper">
      <div class="timeline-grid"
        :style="`grid-template-columns: 200px repeat(${weeks.length}, minmax(${cellWidth}px, 1fr))`">

        <!-- Capacity Section -->
        <div class="capacity-col-header sticky left-0 z-10 bg-gray-50 dark:bg-gray-800/50"></div>
        <template v-for="week in weeks" :key="`header-${week.id}`">
          <div class="capacity-col-header-cell">
            <div class="capacity-col-labels">
              <span class="capacity-col-label">P</span>
              <span class="capacity-col-label">L</span>
            </div>
          </div>
        </template>

        <!-- Capacity Data Rows -->
        <template v-for="member in filteredTeamMembers" :key="member.userId">
          <div class="member-header sticky left-0 z-10"
            :style="{ 'background-color': memberColors[member.userId] || '#E3F2FD' }">
            {{ member.name }}
          </div>

          <div v-for="week in weeks" :key="`${member.userId}-${week.id}`" class="capacity-cell" :class="{
            'weekend': isWeekend(week.date),
            'over-capacity': getPlannedHours(member.userId, week.id) > (40 - getLeaveHours(member.userId, week.id))
          }">
            <div class="capacity-grid">
              <div class="capacity-column capacity-planned">
                {{ getPlannedHours(member.userId, week.id) }}
              </div>
              <div class="capacity-column capacity-leave">
                {{ getLeaveHours(member.userId, week.id) }}
              </div>
            </div>
          </div>
        </template>

        <!-- Week Labels Section -->
        <div class="week-label-header sticky left-0 z-10 bg-gray-50 dark:bg-gray-800/50"></div>
        <div v-for="week in weeks" :key="week.id" class="week-label-cell"
          :class="{ 'current-week': week.isCurrent, 'weekend': isWeekend(week.date) }">
          <div class="week-title">{{ formatWeekTitle(week.date) }}</div>
          <div class="week-dates">{{ formatDateRange(week.date) }}</div>
          <div class="time-off" v-if="week.timeOff.length > 0">
            <div v-for="item in week.timeOff" :key="item" class="time-off-item">
              {{ item }}
            </div>
          </div>
        </div>

        <!-- Projects Section -->
        <template v-for="project in filteredProjects" :key="project.projectId">
          <div class="project-header sticky left-0 z-10"
            :style="{ backgroundColor: '#E3F2FD' }">
            {{ project.projectName }}
            <span class="assigned-to">Manager: {{ project.managerName || 'Unassigned' }}</span>
            <div class="assigned-to user-time-row" v-for="user in getProjectUserTotals(project)" :key="user.name">
              <span class="user-name">{{ user.name }}</span>
              <span class="time-tile">Est {{ formatEstimatedHours(user.estimated) }}</span>
              <span class="time-tile">Spent {{ formatTimeSpent(user.spent) }}</span>
            </div>
          </div>

          <div v-for="week in weeks" :key="`${project.projectId}-${week.id}`" class="task-cell" :class="{
            'weekend': isWeekend(week.date),
            'drag-over': dragOverWeek == week.id && dragOverProject == project.projectId
          }" @dragover.prevent="handleDragOver($event, week.id, project.projectId)"
            @dragleave="handleDragLeave($event, week.id, project.projectId)"
            @drop="handleDrop($event, week.id, project.projectId)"
            @click.self="handleEmptyCellClick(project, week)">
            <div v-for="task in getTasksForProjectWeek(project.projectId, week.id)" :key="task.id"
              class="task-item" :style="getTaskStyle(task)" :title="getTaskTooltip(task)" draggable="true"
              @click.stop="openTaskModal(task.id)"
              @dragstart="handleDragStart($event, task, week.id, project.projectId)"
              @dragend="handleDragEnd">
              <div class="task-name">{{ task.title }}</div>
              <div class="task-hours">{{ formatTimeSpent(task.spentTime) || 0 }} / {{ task.estimatedTime }}h</div>
              <div class="task-assignee">{{ task.assignedToName || 'Unassigned' }}</div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- Task Update Modal -->
    <div v-if="showTaskModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div class="w-full max-w-6xl max-h-[90vh] overflow-auto rounded-lg bg-white shadow-lg">
        <TaskDetail
          v-if="showTaskModal"
          :key="taskModalKey"
          :task-id-override="activeTaskId || undefined"
          :initial-project-id="createTaskDefaults?.projectId ?? undefined"
          :initial-start-date="createTaskDefaults?.startDate ?? undefined"
          :initial-due-date="createTaskDefaults?.dueDate ?? undefined"
          :modal-mode="true"
          @close="closeTaskModal"
          @updated="handleTaskUpdated"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';
import IconPlus from '@/components/icon/icon-plus.vue';
import IconMinus from '@/components/icon/icon-minus.vue';
import TaskDetail from './taskdetail.vue';
import { canEditSummaryBoard } from '@/utils/permissions';

useMeta({ title: 'Project Timeline' });

// Types
interface User {
  id: number;
  name: string;
}

interface Project {
  id: number;
  projectName: string;
}

interface Week {
  id: string;
  date: Date;
  isCurrent: boolean;
  timeOff: string[];
}

// Configuration
const cellWidth = ref(120);
const loading = ref(false);

// Timezone handling
const clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const FILTERS_STORAGE_KEY = 'summaryBoardFilters';

// Date handling
const currentDate = new Date();
const startDateLocal = ref(formatDateForInput(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)));
const endDateLocal = ref(formatDateForInput(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)));

// Convert local dates to UTC strings for API
const startDateUTC = computed(() => localDateToUTC(startDateLocal.value));
const endDateUTC = computed(() => localDateToUTC(endDateLocal.value, false));

// Data state
const teamMembers = ref<Array<any>>([]);
const projects = ref<Array<any>>([]);
const timeOffData = ref<Record<string, string[]>>({});
const users = ref<User[]>([]);
const allProjects = ref<Project[]>([]);

// Filter state
const selectedMembers = ref<User[]>([]);
const selectedProject = ref<number | null>(null);
const projectSearch = ref('');
const memberSearch = ref('');
const showProjectDropdown = ref(false);
const showMemberDropdown = ref(false);
const filtersInitialized = ref(false);

// Task modal state
const showTaskModal = ref(false);
const activeTaskId = ref<number | null>(null);
const createTaskDefaults = ref<{ projectId: number; startDate: string; dueDate: string } | null>(null);
const canCreateTask = computed(() => canEditSummaryBoard());

// Drag and drop state
const draggedTask = ref<any>(null);
const sourceWeekId = ref<string>('');
const sourceProjectId = ref<number | null>(null);
const dragOverWeek = ref<string>('');
const dragOverProject = ref<number | null>(null);
const isDragging = ref(false);
const suppressTaskClick = ref(false);

// Colors
const memberColors: Record<number, string> = {};
const projectColors: Record<number, string> = {};
const statusColors: Record<string, string> = {
  'Planning': '#BBDEFB',
  'Design': '#81D4FA',
  'Development': '#80CBC4',
  'Review': '#FFF59D',
  'Testing': '#CE93D8',
  'Completed': '#A5D6A7',
  'Blocked': '#EF9A9A',
  'On Hold': '#B0BEC5',
};

// Date Utilities
function formatDateForInput(date: Date): string {
  return date.toISOString().split('T')[0];
}

function localDateToUTC(dateString: string, startOfDay = true): string {
  const date = new Date(dateString);
  const utcDate = new Date(Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    startOfDay ? 0 : 23,
    startOfDay ? 0 : 59,
    startOfDay ? 0 : 59
  ));
  return utcDate.toISOString().split('T')[0];
}

function normalizeToLocal(dateString: string, startOfDay = true): Date {
  const date = new Date(`${dateString}T00:00:00`);
  if (startOfDay) {
    date.setHours(0, 0, 0, 0);
  } else {
    date.setHours(23, 59, 59, 999);
  }
  return date;
}

// Week Calculations (Monday to Sunday)
const weeks = computed<Week[]>(() => {
  const start = normalizeToLocal(startDateLocal.value);
  const end = normalizeToLocal(endDateLocal.value, false);
  const weeksArray: Week[] = [];

  // Adjust to start of week (Monday) in local time
  const startLocal = new Date(start);
  const day = startLocal.getDay();
  const diff = day == 0 ? 6 : day - 1; // Adjust Sunday (0) to previous Monday
  startLocal.setDate(startLocal.getDate() - diff);

  let currentWeek = new Date(startLocal);

  while (currentWeek <= end) {
    const weekEnd = new Date(currentWeek);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const weekKey = formatWeekId(currentWeek);
    const now = new Date();
    const isCurrent = currentWeek <= now && weekEnd >= now;

    weeksArray.push({
      id: weekKey,
      date: new Date(currentWeek),
      isCurrent,
      timeOff: timeOffData.value[weekKey] || []
    });

    currentWeek.setDate(currentWeek.getDate() + 7);
  }

  return weeksArray;
});

// Consistent week ID format (YYYY-MM-DD of Monday) in local time
function formatWeekId(date: Date): string {
  return formatDateForInput(date);
}

const currentWeekId = computed(() => {
  const now = new Date();
  const day = now.getDay();
  const diff = day == 0 ? 6 : day - 1; // Days to subtract to get to Monday
  const monday = new Date(now);
  monday.setDate(monday.getDate() - diff);
  return formatWeekId(monday);
});

const persistFilters = () => {
  if (!filtersInitialized.value) return;
  const payload = {
    startDateLocal: startDateLocal.value,
    endDateLocal: endDateLocal.value,
    selectedMemberIds: selectedMembers.value.map(m => m.id),
    selectedProjectId: selectedProject.value
  };
  localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(payload));
};

const applySavedFilters = () => {
  const savedRaw = localStorage.getItem(FILTERS_STORAGE_KEY);
  if (!savedRaw) return;
  try {
    const saved = JSON.parse(savedRaw);
    if (saved?.startDateLocal) startDateLocal.value = saved.startDateLocal;
    if (saved?.endDateLocal) endDateLocal.value = saved.endDateLocal;
    if (Array.isArray(saved?.selectedMemberIds) && saved.selectedMemberIds.length > 0) {
      selectedMembers.value = users.value.filter(u => saved.selectedMemberIds.includes(u.id));
    }
    if (typeof saved?.selectedProjectId === 'number') {
      selectedProject.value = saved.selectedProjectId;
      const project = allProjects.value.find(p => p.id == selectedProject.value);
      projectSearch.value = project?.projectName || '';
    }
  } catch (error) {
    console.error('Error parsing summary board filters:', error);
  }
};

const taskModalKey = computed(() => {
  if (activeTaskId.value) return `task-${activeTaskId.value}`;
  if (!createTaskDefaults.value) return 'task-create';
  return `task-create-${createTaskDefaults.value.projectId}-${createTaskDefaults.value.startDate}-${createTaskDefaults.value.dueDate}`;
});

// Data Fetching
const fetchUsers = async () => {
  try {
    const response = await api.get('/api/v1/users/all');
    users.value = response.data;
  } catch (error) {
    console.error('Error fetching users:', error);
  }
};

const fetchProjects = async () => {
  try {
    const response = await api.get('/api/v1/projects/with-tasks/all');
    allProjects.value = response.data;
  } catch (error) {
    console.error('Error fetching projects:', error);
  }
};

const fetchData = async () => {
  try {
    loading.value = true;

    const params = {
      startDate: startDateUTC.value,
      endDate: endDateUTC.value,
      ...(selectedMembers.value.length > 0 && { userIds: selectedMembers.value.map(m => m.id).join(',') }),
      ...(selectedProject.value && { projectId: selectedProject.value })
    };

    const [capacityResponse, projectsResponse] = await Promise.all([
      api.get('/api/v1/users/weekly-hours-summary', { params }),
      api.get('/api/v1/projects/weekly-tasks', { params })
    ]);

    teamMembers.value = capacityResponse.data;
    projects.value = projectsResponse.data;
    
    generateColors(teamMembers.value.map(m => m.userId));
    generateColors(projects.value.map(p => p.projectId), false);

  } catch (error) {
    console.error('Error fetching timeline data:', error);
  } finally {
    loading.value = false;
  }
};

// Generate colors for members and projects
const generateColors = (ids: number[], isMember = true) => {
  const colors = [
    '#E3F2FD', '#E8F5E9', '#FFF8E1', '#F3E5F5',
    '#FFEBEE', '#E0F7FA', '#F1F8E9', '#FFFDE7',
    '#EDE7F6', '#E0F2F1', '#FFE0B2', '#D7CCC8'
  ];

  ids.forEach((id, index) => {
    if (isMember) {
      memberColors[id] = colors[index % colors.length];
    } else {
      projectColors[id] = colors[index % colors.length];
    }
  });
};

// Filtered Data
const filteredTeamMembers = computed(() => {
  if (selectedMembers.value.length == 0) return teamMembers.value;
  return teamMembers.value.filter(member => 
    selectedMembers.value.some(m => m.id == member.userId)
  );
});

const filteredProjects = computed(() => {
  let filtered = [...projects.value];
  
  if (selectedMembers.value.length > 0) {
    filtered = filtered.filter(project =>
      project.tasksByWeek.some(week =>
        week.tasks.some(task => 
          selectedMembers.value.some(m => m.id == task.assignedToId)
      )
    ));
  }

  if (selectedProject.value) {
    filtered = filtered.filter(project => project.projectId == selectedProject.value);
  }

  return filtered.sort((a, b) => {
    const managerA = (a.managerName || '').toString().toLowerCase();
    const managerB = (b.managerName || '').toString().toLowerCase();
    if (managerA && managerB) {
      const managerCompare = managerA.localeCompare(managerB);
      if (managerCompare !== 0) return managerCompare;
    } else if (managerA) {
      return -1;
    } else if (managerB) {
      return 1;
    }

    const projectA = (a.projectName || '').toString().toLowerCase();
    const projectB = (b.projectName || '').toString().toLowerCase();
    return projectA.localeCompare(projectB);
  });
});

// Task Utilities
const getTasksForProjectWeek = (projectId: number, weekId: string) => {
  const project = projects.value.find(p => p.projectId == projectId);
  if (!project) return [];

  const weekStart = normalizeToLocal(weekId);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);

  const taskMap = new Map<number, any>();

  project.tasksByWeek.forEach(weekGroup => {
    weekGroup.tasks.forEach(task => {
      const anchorDate = task.startDate || task.dueDate;
      if (!anchorDate) return;
      const taskAnchor = normalizeToLocal(anchorDate);

      if (taskAnchor >= weekStart && taskAnchor <= weekEnd) {
        taskMap.set(task.id, {
          ...task,
          weekId,
          projectId
        });
      }
    });
  });

  let tasks = Array.from(taskMap.values());

  if (selectedMembers.value.length > 0) {
    tasks = tasks.filter(task =>
      selectedMembers.value.some(m => m.id == task.assignedToId)
    );
  }

  return tasks;
};

// Capacity Calculations
const getPlannedHours = (memberId: number, weekId: string) => {
  const member = teamMembers.value.find(m => m.userId == memberId);
  if (!member?.weeks) return 0;
  
  const weekData = member.weeks.find(w => w.weekStart == weekId);
  return weekData?.plannedHours || 0;
};

const getLeaveHours = (memberId: number, weekId: string) => {
  const member = teamMembers.value.find(m => m.userId == memberId);
  if (!member?.weeks) return 0;
  
  const weekData = member.weeks.find(w => w.weekStart == weekId);
  return weekData?.leaveHours || 0;
};

// Date Formatting
const formatWeekTitle = (date: Date) => {
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric'
  });
};

const formatDateRange = (date: Date) => {
  const endDate = new Date(date);
  endDate.setDate(endDate.getDate() + 6);
  
  const options: Intl.DateTimeFormatOptions = { 
    month: 'short', 
    day: 'numeric'
  };
  
  return `${date.toLocaleDateString('en-US', options)} - ${endDate.toLocaleDateString('en-US', options)}`;
};

const formatTimeSpent = (minutes: number = 0) => {
  if (!minutes) return '0h';
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (hours > 0 && remainingMinutes > 0) return `${hours}h ${remainingMinutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${remainingMinutes}m`;
};

// UI Helpers
const isWeekend = (date: Date) => {
  const day = date.getDay();
  return day == 0 || day == 6;
};

const getAssignedMembers = (project: any) => {
  const memberIds = new Set<number>();
  project.tasksByWeek.forEach((week: any) => {
    week.tasks.forEach((task: any) => {
      if (task.assignedToId) memberIds.add(task.assignedToId);
    });
  });
  
  return Array.from(memberIds)
    .map(id => teamMembers.value.find(m => m.userId == id)?.name || 'Unknown')
    .filter(name => name)
    .join(', ');
};

const getProjectUserTotals = (project: any) => {
  const totals = new Map<string, { name: string; estimated: number; spent: number }>();
  project.tasksByWeek.forEach((week: any) => {
    week.tasks.forEach((task: any) => {
      const name = task.assignedToName || 'Unassigned';
      const current = totals.get(name) || { name, estimated: 0, spent: 0 };
      current.estimated += Number(task.estimatedTime || 0);
      current.spent += Number(task.spentTime || 0);
      totals.set(name, current);
    });
  });
  return Array.from(totals.values()).sort((a, b) => a.name.localeCompare(b.name));
};

const formatEstimatedHours = (hours: number) => {
  if (!hours) return '0h';
  const rounded = Math.round(hours * 100) / 100;
  return `${rounded}h`;
};

// Task Styling
const getTaskStyle = (task: any) => {
  const assignedColor = getAssignedToColor(task.assignedToColor);
  return {
    backgroundColor: assignedColor,
    borderLeft: `3px solid ${darkenColor(assignedColor, 20)}`,
    color: getReadableTextColor(assignedColor),
    opacity: isDragging.value && draggedTask.value?.id == task.id ? 0.5 : 1,
    cursor: 'grab'
  };
};

const getReadableTextColor = (color: string) => {
  if (!color || color.toLowerCase() == '#ffffff' || color.toLowerCase() == 'white') return '#111827';
  if (!color.startsWith('#') || color.length !== 7) return '#111827';
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#111827' : '#FFFFFF';
};

const getAssignedToColor = (color: string | null | undefined) => {
  if (!color) return '#FFFFFF';
  const normalized = color.trim().toLowerCase();
  const colorMap: Record<string, string> = {
    'pink': '#EC4899',
    'brown': '#92400E',
    'green': '#22C55E',
    'yellow': '#EAB308',
    'orange': '#F97316',
    'light-blue': '#93C5FD',
    'sand': '#E4D7C5',
    'lime': '#84CC16',
    'teal': '#14B8A6',
    'dark-gray': '#6B7280',
    'khaki': '#F0E68C',
    'lightblue': '#93C5FD',
    'darkgray': '#6B7280'
  };

  if (colorMap[normalized]) return colorMap[normalized];
  if (normalized.startsWith('#') || normalized.startsWith('rgb') || normalized.startsWith('hsl')) return normalized;
  return normalized || '#FFFFFF';
};

const getTaskTooltip = (task: any) => {
  return `${task.title}\nAssignee: ${task.assignedToName || 'Unassigned'}\nHours: ${task.spentTime || 0}h\nStatus: ${task.status}\n${new Date(task.startDate).toUTCString()} - ${new Date(task.dueDate).toUTCString()}`;
};

const darkenColor = (color: string, percent: number) => {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) - amt;
  const G = (num >> 8 & 0x00FF) - amt;
  const B = (num & 0x0000FF) - amt;
  
  return `#${(
    0x1000000 +
    (R < 0 ? 0 : R) * 0x10000 +
    (G < 0 ? 0 : G) * 0x100 +
    (B < 0 ? 0 : B)
  ).toString(16).slice(1)}`;
};

// Drag and Drop
const handleDragStart = (event: DragEvent, task: any, weekId: string, projectId: number) => {
  draggedTask.value = task;
  sourceWeekId.value = weekId;
  sourceProjectId.value = projectId;
  isDragging.value = true;
  suppressTaskClick.value = true;

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', task.id.toString());
  }

  (event.target as HTMLElement).style.opacity = '0.5';
};

const openTaskModal = (taskId: number) => {
  if (isDragging.value || suppressTaskClick.value) return;
  createTaskDefaults.value = null;
  activeTaskId.value = taskId;
  showTaskModal.value = true;
};

const closeTaskModal = () => {
  showTaskModal.value = false;
  activeTaskId.value = null;
  createTaskDefaults.value = null;
};

const handleTaskUpdated = () => {
  fetchData();
  closeTaskModal();
};

const openCreateTaskModal = () => {
  if (isDragging.value) return;
  if (!canCreateTask.value) return;
  activeTaskId.value = null;
  createTaskDefaults.value = null;
  showTaskModal.value = true;
};

const handleEmptyCellClick = (project: any, week: Week) => {
  if (isDragging.value) return;
  if (!canCreateTask.value) return;
  const tasks = getTasksForProjectWeek(project.projectId, week.id);
  if (tasks.length > 0) return;

  const monthStart = new Date(week.date.getFullYear(), week.date.getMonth(), 1);
  const monthEnd = new Date(week.date.getFullYear(), week.date.getMonth() + 1, 0);

  createTaskDefaults.value = {
    projectId: project.projectId,
    startDate: formatDateForInput(monthStart),
    dueDate: formatDateForInput(monthEnd)
  };
  activeTaskId.value = null;
  showTaskModal.value = true;
};

const handleDragOver = (event: DragEvent, weekId: string, projectId: number) => {
  event.preventDefault();

  if (!draggedTask.value || projectId !== sourceProjectId.value) return;

  dragOverWeek.value = weekId;
  dragOverProject.value = projectId;

  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }

  (event.currentTarget as HTMLElement).classList.add('drag-over');
};

const handleDragLeave = (event: DragEvent, weekId: string, projectId: number) => {
  if (dragOverWeek.value == weekId && dragOverProject.value == projectId) {
    dragOverWeek.value = '';
    (event.currentTarget as HTMLElement).classList.remove('drag-over');
  }
};

const handleDrop = async (event: DragEvent, targetWeekId: string, projectId: number) => {
  event.preventDefault();

  if (!draggedTask.value || projectId !== sourceProjectId.value || targetWeekId == sourceWeekId.value) {
    resetDragState();
    return;
  }

  // Calculate week difference in UTC
  const sourceWeekDate = normalizeToLocal(sourceWeekId.value);
  const targetWeekDate = normalizeToLocal(targetWeekId);
  const diffInWeeks = Math.round(
    (targetWeekDate.getTime() - sourceWeekDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );

  // Update task dates
  const originalStartDate = normalizeToLocal(draggedTask.value.startDate);
  const originalDueDate = normalizeToLocal(draggedTask.value.dueDate, false);

  const newStartDate = new Date(originalStartDate);
  newStartDate.setDate(newStartDate.getDate() + (diffInWeeks * 7));

  const newDueDate = new Date(originalDueDate);
  newDueDate.setDate(newDueDate.getDate() + (diffInWeeks * 7));

  // Sync with server
  try {
    await api.put(`/api/v1/tasks/${draggedTask.value.id}`, {
      startDate: newStartDate.toISOString().split('T')[0],
      dueDate: newDueDate.toISOString().split('T')[0]
    });
    
    // Refresh all data after successful update
    await fetchData();
  } catch (error) {
    console.error('Error updating task:', error);
  }

  resetDragState();
};

const handleDragEnd = () => {
  resetDragState();
};

const resetDragState = () => {
  isDragging.value = false;
  dragOverWeek.value = '';
  dragOverProject.value = null;
  draggedTask.value = null;
  sourceWeekId.value = '';
  sourceProjectId.value = null;
  setTimeout(() => {
    suppressTaskClick.value = false;
  }, 150);

  document.querySelectorAll('.drag-over').forEach(el => {
    if (el instanceof HTMLElement) el.classList.remove('drag-over');
  });
  document.querySelectorAll('.task-item').forEach(el => {
    if (el instanceof HTMLElement) el.style.opacity = '1';
  });
};

// Zoom Controls
const zoomIn = () => {
  cellWidth.value = Math.min(cellWidth.value + 20, 200);
};

const zoomOut = () => {
  cellWidth.value = Math.max(cellWidth.value - 20, 80);
};

// Filter Dropdowns
const filteredProjectsDropdown = computed(() => {
  if (!projectSearch.value) return allProjects.value;
  const searchTerm = projectSearch.value.toLowerCase();
  return allProjects.value.filter(project => 
    project?.projectName?.toLowerCase()?.includes(searchTerm)
  );
});

const filteredMembersDropdown = computed(() => {
  if (!memberSearch.value) return users.value;
  const searchTerm = memberSearch.value.toLowerCase();
  return users.value.filter(user => 
    user?.name?.toLowerCase()?.includes(searchTerm)
  );
});

// Member selection functions
const isMemberSelected = (memberId: number) => {
  return selectedMembers.value.some(m => m.id == memberId);
};

const toggleMember = (member: User) => {
  const index = selectedMembers.value.findIndex(m => m.id == member.id);
  if (index >= 0) {
    selectedMembers.value.splice(index, 1);
  } else {
    selectedMembers.value.push(member);
  }
  fetchData();
};

const removeMember = (memberId: number) => {
  selectedMembers.value = selectedMembers.value.filter(m => m.id !== memberId);
  fetchData();
};

const clearMembers = () => {
  selectedMembers.value = [];
  fetchData();
};

const selectProject = (project: Project | null) => {
  selectedProject.value = project?.id || null;
  projectSearch.value = project?.projectName || '';
  showProjectDropdown.value = false;
  fetchData();
};

const handleProjectBlur = () => {
  setTimeout(() => {
    showProjectDropdown.value = false;
    if (selectedProject.value) {
      const project = allProjects.value.find(p => p.id == selectedProject.value);
      projectSearch.value = project?.projectName || '';
    } else {
      projectSearch.value = '';
    }
  }, 200);
};

const handleMemberBlur = () => {
  setTimeout(() => {
    showMemberDropdown.value = false;
    memberSearch.value = '';
  }, 200);
};

const handleDateChange = () => {
  fetchData();
};

watch(
  [
    startDateLocal,
    endDateLocal,
    () => selectedProject.value,
    () => selectedMembers.value.map(m => m.id).join(',')
  ],
  () => {
    persistFilters();
  }
);

// Initialize
onMounted(async () => {
  await fetchUsers();
  await fetchProjects();
  applySavedFilters();
  filtersInitialized.value = true;
  persistFilters();
  fetchData();
});
</script>

<style scoped>
.debug-info {
  @apply text-xs text-gray-500 p-2 mb-2 bg-gray-100 dark:bg-gray-800 rounded;
}

.project-timeline-container {
    @apply p-4;
}

.controls {
    @apply shadow-sm;
}

.timeline-wrapper {
    @apply overflow-auto border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm;
    max-height: calc(100vh - 200px);
}

.timeline-grid {
    @apply grid;
    min-width: max-content;
}

/* Section headers */
.section-header {
    @apply p-2 text-sm font-semibold text-center border-b border-r border-gray-200 dark:border-gray-700 sticky top-0;
    grid-column: 1 / -1;
    border-top: none !important;
}

/* Capacity section styles */
.member-header {
    @apply p-2 border-b border-r border-gray-200 dark:border-gray-700 font-medium;
    color: rgba(0, 0, 0, 0.8);
}

.capacity-col-header {
    @apply p-2 border-b border-r border-gray-200 dark:border-gray-700 font-medium;
    grid-column: 1;
}

.capacity-col-header-cell {
    @apply p-1 border-b border-r-2 border-gray-300 dark:border-gray-600 text-xs flex items-center justify-center;
    min-height: 40px;
}

.capacity-col-labels {
    @apply grid grid-cols-2 w-full text-center;
}

.capacity-col-label {
    @apply text-xs font-bold text-gray-600 dark:text-gray-300;
}

/* Capacity cell styles */
.capacity-cell {
    @apply p-1 border-b border-r-2 border-gray-300 dark:border-gray-600 text-xs;
    min-height: 40px;
}

.capacity-cell.over-capacity {
    @apply bg-red-50 dark:bg-red-900/20;
}

.capacity-grid {
    @apply grid grid-cols-2 h-full divide-x divide-gray-200 dark:divide-gray-700;
}

.capacity-column {
    @apply flex items-center justify-center;
}

.capacity-planned {
    @apply font-medium text-blue-600 dark:text-blue-300;
}

.capacity-leave {
    @apply font-medium text-purple-600 dark:text-purple-300;
}

.week-label-cell {
    @apply flex flex-col items-center justify-center p-2 border-b border-r border-gray-200 dark:border-gray-700 min-h-16;
}

.week-title {
    @apply font-bold text-gray-800 dark:text-gray-200;
}

.week-dates {
    @apply text-xs text-gray-600 dark:text-gray-400;
}

.time-off {
    @apply mt-1 w-full;
}

.time-off-item {
    @apply text-xs bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 px-1 py-0.5 rounded mb-1;
}

/* Projects section */
.project-header {
    @apply p-2 border-b border-r border-gray-200 dark:border-gray-700 font-medium flex flex-col justify-center;
}

.assigned-to {
    @apply text-xs text-gray-500 dark:text-gray-400 mt-1;
}

.user-time-row {
    @apply flex flex-wrap items-center gap-1;
}

.user-name {
    @apply font-medium text-gray-600 dark:text-gray-300;
}

.time-tile {
    @apply text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/80 text-gray-700 border border-gray-200;
}

.task-cell {
    @apply p-1 border-b border-r border-gray-200 dark:border-gray-700 min-h-16;
}

.task-item {
    @apply rounded p-1 mb-1 shadow-sm text-xs;
    min-height: 40px;
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    transition: transform 0.2s ease, opacity 0.2s ease;
}

.task-name {
    @apply font-medium truncate;
}

.task-hours {
    @apply text-xs;
    color: inherit;
}

.task-assignee {
    @apply text-xs truncate;
    color: inherit;
}

/* Common styles */
.weekend {
    @apply bg-gray-50 dark:bg-gray-800/50;
}

.current-week {
    @apply bg-blue-50 dark:bg-blue-900/30;
}

/* Drag and drop visual feedback */
.task-cell.drag-over {
    @apply bg-blue-50 dark:bg-blue-900/20;
    transition: background-color 0.2s ease;
}

.task-cell.drag-over .task-item {
    transform: scale(1.02);
}

/* Filter styles */
.filter-group {
    @apply flex flex-col;
}

.filter-label {
    @apply text-sm font-medium text-gray-700 dark:text-gray-300 mb-1;
}

.filter-select {
    @apply border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300;
}

input[type="date"].filter-select {
    @apply pr-2;
}

/* Multiselect styles */
.multiselect-input {
    @apply flex items-center flex-wrap gap-1 min-h-[42px] p-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700;
}

.multiselect-chip {
    @apply flex items-center bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded-full text-xs;
}

.multiselect-clear {
    @apply ml-1 text-blue-500 dark:text-blue-300 hover:text-blue-700 dark:hover:text-blue-100;
}

/* Scrollbar styling */
.timeline-wrapper::-webkit-scrollbar {
    height: 8px;
    width: 8px;
}

.timeline-wrapper::-webkit-scrollbar-track {
    @apply bg-gray-100 dark:bg-gray-800;
}

.timeline-wrapper::-webkit-scrollbar-thumb {
    @apply bg-gray-300 dark:bg-gray-600 rounded-full;
}

.timeline-wrapper::-webkit-scrollbar-thumb:hover {
    @apply bg-gray-400 dark:bg-gray-500;
}
.filter-group {
    position: relative;
    min-width: 200px;
}

.filter-select {
    @apply w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300;
}

.dropdown-options {
    @apply absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 shadow-lg rounded-md max-h-60 overflow-auto;
}

.dropdown-option {
    @apply px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer;
}

.dropdown-header {
    @apply px-4 py-2 text-sm text-gray-500 border-b border-gray-200 dark:border-gray-600;
}

/* Checkbox styling for member selection */
input[type="checkbox"] {
    @apply rounded text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-600;
}
</style>