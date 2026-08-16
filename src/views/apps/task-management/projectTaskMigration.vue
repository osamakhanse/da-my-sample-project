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
              <VueMultiselect
                v-model="projectManager"
                :options="users"
                :custom-label="userLabel"
                placeholder="Select manager"
                :searchable="true"
                :internal-search="true"
                :allow-empty="false"
                @select="updateAllAssignments"
                class="ml-2 w-64"
                label="name"
                track-by="id"
              >
                <template #noResult>
                  <div class="text-gray-500 p-2 text-sm">No users found</div>
                </template>
              </VueMultiselect>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Visual Task Mapper (tasks-only mapping) -->
    <div class="mb-8 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-xl font-bold text-gray-800">Visual Task Mapper</h2>
        <div class="flex gap-2">
          <button @click="autoMapDeliverables" class="px-3 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700 text-sm">Auto-map</button>
          <button @click="resetMappings" class="px-3 py-2 rounded bg-gray-200 hover:bg-gray-300 text-sm">Reset</button>
          <button @click="saveMappings" class="px-3 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 text-sm">Save Mapping → Backend</button>
        </div>
      </div>

      <!-- Legend / Hints -->
      <div class="mb-4 text-sm text-gray-600">
        Map each <span class="font-medium">Deliverable</span> to an <span class="font-medium">existing Project Task</span>.
        The right panel shows, for each task, <span class="font-medium">which deliverables map to it</span> with the
        <span class="font-medium">assigned user</span>. Lines show the current mapping.
      </div>

      <div ref="mapperWrap" class="relative grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Left: Deliverables -->
        <div class="border rounded-lg p-4 bg-gray-50">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-semibold text-gray-800">Deliverables (from mapper JSON)</h3>
            <div class="text-xs text-gray-500">Project: {{ mapperConfig.project }} • Manager: {{ mapperConfig.manager }}</div>
          </div>

          <div class="space-y-2 max-h-[520px] overflow-auto pr-1" id="deliverables-list">
            <div
              v-for="(m, idx) in mappingItems"
              :key="m.id"
              :id="`deliverable-${idx}`"
              class="bg-white rounded-md border border-gray-200 p-3 shadow-sm"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span
                      class="text-xs px-2 py-0.5 rounded-full"
                      :class="m.category ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'"
                    >
                      {{ m.category || 'Uncategorized' }}
                    </span>
                    <span
                      v-if="m.autoMatched"
                      class="text-[10px] uppercase tracking-wide text-green-700 bg-green-100 px-1.5 py-0.5 rounded"
                      >Auto</span
                    >
                  </div>
                  <div class="font-medium text-gray-900 truncate mt-1">{{ m.deliverable.deliverable }}</div>
                  <div class="text-xs text-gray-500">{{ m.deliverable.week }}</div>
                </div>
                <div class="text-right">
                  <div class="text-sm font-semibold text-gray-800">{{ m.hours ?? 0 }}h</div>
                  <div class="text-xs text-gray-500">{{ m.assignedUser?.name || (m.deliverable.user || '—') }}</div>
                </div>
              </div>

              <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label class="text-xs text-gray-500">Map to Task</label>
                  <VueMultiselect
                    v-model="m._targetOption"
                    :options="taskOptions"
                    :allow-empty="true"
                    placeholder="Select task or None"
                    :searchable="true"
                    class="text-sm"
                    label="label"
                    track-by="value"
                    @input="(opt:any)=>onTargetPick(m,opt)"
                  />
                </div>
                <div>
                  <label class="text-xs text-gray-500">Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    v-model.number="m.hours"
                    class="form-input text-sm border border-gray-300 rounded px-2 py-1 w-full"
                  />
                </div>
                <div>
                  <label class="text-xs text-gray-500">Assignee</label>
                  <VueMultiselect
                    v-model="m.assignedUser"
                    :options="users"
                    :custom-label="userLabel"
                    placeholder="Select"
                    :searchable="true"
                    :internal-search="true"
                    :allow-empty="true"
                    label="name"
                    track-by="id"
                  />
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="text-xs text-gray-500">Start</label>
                    <input type="date" v-model="m.startDate" class="form-input text-sm border border-gray-300 rounded px-2 py-1 w-full" />
                  </div>
                  <div>
                    <label class="text-xs text-gray-500">Due</label>
                    <input type="date" v-model="m.dueDate" class="form-input text-sm border border-gray-300 rounded px-2 py-1 w-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right: Original tasks + connector overlay -->
        <div class="relative">
          <div class="border rounded-lg p-4 bg-gray-50">
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-semibold text-gray-800">Original Project Tasks</h3>
              <div class="text-xs text-gray-500">{{ tasks.length }} tasks</div>
            </div>

            <div class="space-y-2 max-h-[520px] overflow-auto pr-1" id="tasks-list">
              <div
                v-for="t in tasks"
                :key="t.id || t.tempId"
                :id="`task-${t.id || t.tempId}`"
                class="bg-white rounded-md border border-gray-200 p-3 shadow-sm"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-medium text-gray-900 truncate">{{ t.name }}</div>
                    <div class="text-xs text-gray-500">{{ t.startDate || '—' }} → {{ t.dueDate || '—' }}</div>
                    <div class="mt-1 flex flex-wrap gap-1">
                      <span
                        v-for="chip in mappingChipsByTask(t)"
                        :key="chip.id"
                        class="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700"
                        >{{ chip.label }} — {{ chip.user || 'Unassigned' }} ({{ chip.hours }}h)</span
                      >
                    </div>
                  </div>
                  <div class="text-right">
                    <div class="text-xs text-gray-500">Assignee</div>
                    <div class="text-sm font-semibold text-gray-800">{{ t.assignedToUser?.name || '—' }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- SVG Connector Layer -->
          <svg ref="svgLayer" class="pointer-events-none absolute inset-0" :style="{ zIndex: 0 }">
            <defs>
              <marker id="arrow" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L6,3 z" />
              </marker>
            </defs>
            <path
              v-for="(ln, i) in connectorLines"
              :key="i"
              :d="ln.d"
              stroke="currentColor"
              class="text-blue-400"
              stroke-width="1.5"
              fill="none"
              marker-end="url(#arrow)"
            />
          </svg>
        </div>
      </div>
    </div>

    <!-- Unmapped Original Tasks -->
    <div v-if="tasksWithoutMappings.length" class="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
      <div class="font-semibold text-yellow-900 mb-2">Tasks without any mapped deliverables</div>
      <ul class="list-disc ml-6 text-sm text-yellow-800">
        <li v-for="t in tasksWithoutMappings" :key="t.id || t.tempId">
          {{ t.name }} — {{ t.startDate || '—' }} → {{ t.dueDate || '—' }}
        </li>
      </ul>
    </div>

    <!-- Deliverables that will become NEW tasks -->
    <div v-if="unmappedItems.length" class="mb-4 p-4 bg-rose-50 border border-rose-200 rounded">
      <div class="font-semibold text-rose-900 mb-2">Deliverables that will create NEW tasks</div>
      <ul class="list-disc ml-6 text-sm text-rose-800">
        <li v-for="it in unmappedItems" :key="it.id">
          {{ it.deliverable.deliverable }} — {{ it.startDate }} → {{ it.dueDate }} ({{ it.hours || 0 }}h)
        </li>
      </ul>
    </div>

    <!-- After-Mapping Preview (display only) -->
    <div class="overflow-x-auto bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="px-6 py-3 text-sm text-gray-700 bg-amber-50 border-b border-amber-200">
        Preview of how tasks will look <span class="font-semibold">after applying mappings</span>. This is
        <span class="font-semibold">display-only</span>.
      </div>
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-8">Sel</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Date</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estimated Hours</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Available Hours</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Spent Time</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <template v-for="task in previewTasks" :key="task.id || task.tempId">
            <tr :class="{ 'bg-blue-50': task.expanded, 'bg-white': !task.expanded }">
              <td class="px-6 py-4 whitespace-nowrap">
                <input type="checkbox" v-model="task.include" disabled class="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <input v-model="task.name" disabled class="form-input bg-transparent border-none focus:border focus:bg-white w-full max-w-md" />
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <input type="date" v-model="task.startDate" disabled class="form-input text-sm border border-gray-300 rounded px-2 py-1" />
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <input type="date" v-model="task.dueDate" disabled class="form-input text-sm border border-gray-300 rounded px-2 py-1" />
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <input type="number" v-model.number="task.estimatedTime" min="0" disabled class="form-input text-sm border border-gray-300 rounded px-2 py-1 w-20" />
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <VueMultiselect
                  v-model="task.assignedToUser"
                  :options="users"
                  :custom-label="userLabel"
                  :disabled="true"
                  placeholder="Select user"
                  :searchable="false"
                  :internal-search="true"
                  :allow-empty="true"
                  class="w-64"
                  label="name"
                  track-by="id"
                >
                  <template #noResult>
                    <div class="text-gray-500 p-2 text-sm">No users found</div>
                  </template>
                </VueMultiselect>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span
                  v-if="task.assignedToUser && task.startDate"
                  class="text-sm font-medium"
                  :class="{ 'text-green-600': task.availableHours >= task.estimatedTime, 'text-red-600': task.availableHours < task.estimatedTime }"
                >
                  {{ task.availableHours }}h / {{ task.assignedToUser.availability }}h
                </span>
                <span v-else class="text-sm text-gray-400">-</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap"><span class="text-sm text-gray-600">{{ formatMinutes(task.spentTime) }}</span></td>
              <td class="px-6 py-4 whitespace-nowrap">
                <select v-model="task.status" disabled class="form-select text-sm border border-gray-300 rounded px-2 py-1">
                  <option value="To do">To do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Review">Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span class="inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-gray-500 text-xs">Preview</span>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted, watch, nextTick, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import api from '@/services/request-interceptor';
import VueMultiselect from 'vue-multiselect';

interface User { id: number; name: string; email: string; role: string; availability: number; }
interface Comment { id: number; content: string; createdAt: string; createdByEmail: string; createdByName: string; }
interface RoomTask { id: number; roomId: string; roomType: string; roomName: string; estimatedHours: number; startDate?: string; dueDate?: string; spentTime?: number; }

interface Task {
  id: number; taskNumber: string; title: string; summary: string; description: string; taskType: string; status: string; priority: string; label: string;
  startDate: string; dueDate: string; projectId: number; projectName: string; assignedToUserId: number; assignedToUserName: string; reportedByUserId: number; reportedByUserName: string;
  parentTaskId: number; estimatedTime: number; sprint: string; storyPoints: number; spentTime: number; roomTasks: RoomTask[]; comments: Comment[];
}

interface Project { projectName: string; createdAt: string; managerId?: number; rooms: any[]; client: any; }

interface UITask {
  id?: number | null; tempId?: string; name: string; subtasks: UISubtask[]; assignedToUser: User | null; status: string; expanded: boolean; ruleType: string; include: boolean; sprint: string;
  startDate: string; dueDate: string; summary?: string; description?: string; priority?: string; label?: string; estimatedTime: number; spentTime: number; storyPoints?: number; availableHours: number;
}

interface UISubtask { id?: number | null; tempId?: string; name: string; hours: number; assignedToUser: User | null; status: string; roomId?: string; roomName?: string; include: boolean; startDate: string; dueDate: string; roomType?: string; spentTime: number; availableHours: number; }

interface MapperDeliverable { week: string; deliverable: string; hours: number | null; user: string | null; }
interface MapperConfig { project: string; manager: string; clientName: string; projectClientName: string; deliverables: MapperDeliverable[]; }
interface NameMapConfig { [category: string]: string[] }
interface MappingItem {
  id: string; deliverable: MapperDeliverable; category: string | null; targetTaskId: number | string | null; _targetOption?: {label:string; value:any}|null;
  hours: number | null; assignedUser: User | null; startDate: string; dueDate: string; autoMatched: boolean;
}
interface AvailableHoursResponse { userId: number; userName: string; availableHours: number; weekStart: string; weekEnd: string; }

const synonymMap: NameMapConfig = {
  'CAD & Design': [
    'CAD | Designs','CAD | Designs 1','CAD | Designs 2','CAD |Designs','CAD |Designs 1','CAD|Designs','CAD|Designs 1','CAD|Designs 2','CAD|Designs 3','CAD|Designs 4','CAD|Designs 5',
    'Furniture Designs 1','Furniture Designs 2','Furniture Designs 3','Furniture Designs 4','Furniture Designs 5','Living Room CAD | Designs','Ph1 CAD|Designs 1','Ph1 CAD|Designs 2','Ph1 CAD|Designs 3','Ph2 CAD|Designs 1','Ph2 CAD|Designs 2','Ph2 CAD|Designs 3'
  ],
  'CAD & Design Edits': ['CAD | Design Edits','Design Edits'],
  'Elevation Edits': ['Elevation Edits'],
  'Elevations': [
    'Drawing Sched + Elevations','Drawing Sched + Elevations 1','Drawing Schedule + Elevations 1','Elevations 1','Elevations 2','Elevations 3','Elevations 4','Elevations 5','Elevation 3'
  ],
  'Inspiration Board': [
    'Client Pinterest Due','Furniture Client Pinterest Due','Furniture Inspo','Furniture Inspo Boards','Inspo','Inspo Board','Inspo Boards','Ph 3 Pinterest Due','Ph2 Client Pinterest Due','Ph2 Inspo'
  ],
  Links: ['Links','Links (2)+ Deliver','Links (4) + Deliver ( 1)','Links + Deliver','Links 1','Links 2','Ph2 Links + Deliver'],
  'Measuring consult': [],
  Ordering: ['Ordering'],
  'Paint Map': ['Grout|Paint Map','Paint Map'],
  'Project Syncs + Management': [
    'Client Feedback + No Measure', 'DELIVER','Client Feedback','Client Sync','Deliver (1) + Client Sync (3)','Deliver (1) + Client Sync (4)','Design Sync','Paint Site Visit Jory + Jess+ Gianna','Site Visit','Elec Walkthough','Elec Walkthrough','Elec Walkthrough Jory + Gianna'
  ],
  'RCP + Switchplan': [],
  'Slab Shopping': ['Slab Shopping','Slab Shopping Jess + Kelly','Virtual Slab Shopping']
};

export default {
  components: { VueMultiselect },
  setup() {
    const route = useRoute();
    const projectId = route.params.projectId as string;

    const isLoading = ref(true);
    const isSaving = ref(false);

    const project = ref<Project>({ projectName: '', createdAt: '', rooms: [], client: {} });
    const projectManager = ref<User | null>(null);
    const users = ref<User[]>([]);
    const apiTasks = ref<Task[]>([]);
    const tasks = ref<UITask[]>([]);

    // Mapper config (fetched, not hard-coded)
    const mapperConfig = ref<MapperConfig>({ project: '', manager: '', clientName: '', projectClientName: '', deliverables: [] });
    const mappingItems = ref<MappingItem[]>([]);

    // Connectors
    const connectorLines = ref<{ d: string }[]>([]);
    const mapperWrap = ref<HTMLElement | null>(null);
    const svgLayer = ref<SVGSVGElement | null>(null);

    // Totals
    const totalEstimatedTime = computed(() => tasks.value.reduce((acc, t) => acc + (t.estimatedTime || 0), 0));
    const totalSpentTime = computed(() => tasks.value.reduce((acc, t) => acc + (t.spentTime || 0), 0));
    const totalRemainingTime = computed(() => Math.max(0, totalEstimatedTime.value * 60 - totalSpentTime.value));

    // -------- Fetchers --------
    const fetchUsers = async () => {
      try { users.value = (await api.get('/api/v1/users/all')).data; }
      catch (e) { console.error('Error fetching users:', e); }
    };

    const fetchProject = async () => {
      try {
        const proj = (await api.get(`/api/v1/projects/${projectId}`)).data;
        project.value = proj;
        if (proj.assignedManagerId) projectManager.value = users.value.find(u => u.id == proj.assignedManagerId) || null;
      } catch (e) { console.error('Error fetching project:', e); }
    };

    const fetchProjectTasks = async () => {
      try {
        apiTasks.value = (await api.get(`/api/v1/projects/${projectId}/tasks`)).data;
        transformTasksForUI();
      } catch (e) { console.error('Error fetching tasks:', e); }
    };

    // NEW: deliverables from backend
    const fetchTempData = async () => {
      try {
        const res = await api.get(`/api/v1/projects/${projectId}/temp-data`);
        const data = res.data || {};
        mapperConfig.value = {
          project: data.project || '',
          manager: data.manager || '',
          clientName: data.clientName || '',
          projectClientName: data.projectClientName || '',
          deliverables: Array.isArray(data.deliverables) ? data.deliverables : []
        };
        buildInitialMappingItems();
        await nextTick();
        recalcLines();
      } catch (e) {
        console.error('Error fetching temp-data deliverables:', e);
        mapperConfig.value = { project: '', manager: '', clientName: '', projectClientName: '', deliverables: [] };
        mappingItems.value = [];
      }
    };

    // -------- Transformers --------
    const transformTasksForUI = () => {
      tasks.value = apiTasks.value.map(task => {
        const assignedUser = users.value.find(u => u.id == task.assignedToUserId) || null;
        return {
          id: task.id,
          name: task.title,
          subtasks: task.roomTasks.map(rt => ({
            id: rt.id,
            name: `${task.title} - ${rt.roomName}`,
            hours: rt.estimatedHours,
            assignedToUser: assignedUser ? JSON.parse(JSON.stringify(assignedUser)) : null,
            status: task.status,
            roomId: rt.roomId,
            roomName: rt.roomName,
            roomType: rt.roomType,
            include: true,
            startDate: rt.startDate || task.startDate || '',
            dueDate: rt.dueDate || task.dueDate || '',
            spentTime: rt.spentTime || 0,
            availableHours: 0
          }) as UISubtask),
          assignedToUser: assignedUser ? JSON.parse(JSON.stringify(assignedUser)) : null,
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
        } as UITask;
      });

      // Availability (non-blocking)
      tasks.value.forEach(async (task, idx) => {
        if (task.assignedToUser && task.startDate) await fetchAvailableHours(task, idx);
        task.subtasks.forEach(async (st, sidx) => {
          if (st.assignedToUser && st.startDate) await fetchSubtaskAvailableHours(idx, sidx);
        });
      });
    };

    // Build initial mapping list (one item per deliverable)
    const buildInitialMappingItems = () => {
      mappingItems.value = (mapperConfig.value.deliverables || []).map((d, idx) => {
        const { start, end } = parseWeekRange(d.week || '');
        const category = categorizeDeliverable(d.deliverable || '');
        const assignedUser = findUserByAlias(d.user);
        return {
          id: `map-${idx}-${Math.random().toString(36).slice(2,8)}`,
          deliverable: d,
          category,
          targetTaskId: null,
          _targetOption: null,
          hours: d.hours,
          assignedUser,
          startDate: start,
          dueDate: end,
          autoMatched: false
        } as MappingItem;
      });
    };

    // -------- Utilities --------
    const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').replace(/\|/g, '|').trim();

    const categorizeDeliverable = (name: string): string | null => {
      const n = normalize(name);
      for (const [cat, list] of Object.entries(synonymMap)) {
        for (const label of list) { const m = normalize(label); if (n === m || n.includes(m) || m.includes(n)) return cat; }
      }
      if (/elevations?/.test(n)) return 'Elevations';
      if (/edit/.test(n) && /elev/.test(n)) return 'Elevation Edits';
      if (/cad/.test(n) || /design/.test(n)) return 'CAD & Design';
      if (/link/.test(n)) return 'Links';
      if (/walkthrough|walkthough/.test(n)) return 'Project Syncs + Management';
      if (/pinterest|inspo/.test(n)) return 'Inspiration Board';
      if (/paint/.test(n)) return 'Paint Map';
      if (/sync|feedback|deliver/.test(n)) return 'Project Syncs + Management';
      return null;
    };

    const userLabel = (user: User) => (user ? user.name : '');

    const findUserByAlias = (alias: string | null): User | null => {
      if (!alias) return null;
      const a = alias.toLowerCase().trim();
      return users.value.find(u => u.name.toLowerCase().includes(a)) || null;
    };

    // Parse dd/mm/yyyy -> yyyy-mm-dd (no offset)
    const parseDMY = (s: string): string => {
      if (!s) return '';
      const [ddStr, mmStr, yyyyStr] = s.split('/').map(p => p.trim());
      const dd = parseInt(ddStr, 10), mm = parseInt(mmStr, 10), yyyy = parseInt(yyyyStr, 10);
      if (!yyyy || !mm || !dd) return '';
      return `${yyyy}-${String(mm).padStart(2,'0')}-${String(dd).padStart(2,'0')}`;
    };

    const parseWeekRange = (week: string): { start: string; end: string } => {
      const parts = (week || '').split('-').map(p => p.trim());
      if (parts.length < 2) return { start: '', end: '' };
      return { start: parseDMY(parts[0]), end: parseDMY(parts[1]) };
    };

    // Multiselect task options
    const taskOptions = computed(() => tasks.value.map(t => ({ label: t.name, value: (t.id || t.tempId) as any })));

    const onTargetPick = (mi: MappingItem, opt: {label:string;value:any}|null) => {
      mi._targetOption = opt;
      mi.targetTaskId = opt ? opt.value : null;
      nextTick().then(recalcLines);
    };

    const mappingChipsByTask = (t: UITask) => {
      const id = t.id || t.tempId;
      return mappingItems.value
        .filter(m => m.targetTaskId === id)
        .map(m => ({ id: m.id, label: m.deliverable.deliverable, hours: m.hours ?? 0, user: m.assignedUser?.name || m.deliverable.user }));
    };

    const unmappedItems = computed(() => mappingItems.value.filter(mi => !mi.targetTaskId));

    // Tasks without deliverables mapped
    const tasksWithoutMappings = computed<UITask[]>(() => {
      const mappedIds = new Set(
        mappingItems.value
          .map(mi => mi.targetTaskId)
          .filter(id => id !== null && id !== undefined && id !== '')
          .map(id => String(id as any))
      );
      return tasks.value.filter(t => !mappedIds.has(String(t.id || t.tempId)));
    });

    // Synthetic tasks for unmapped deliverables
    const syntheticTasks = computed<UITask[]>(() => {
      return unmappedItems.value.map(mi => {
        const assignee = mi.assignedUser || findUserByAlias(mi.deliverable.user);
        return {
          id: null,
          tempId: `preview-${mi.id}`,
          name: mi.deliverable.deliverable,
          subtasks: [],
          assignedToUser: assignee ? JSON.parse(JSON.stringify(assignee)) : null,
          status: 'To do',
          expanded: false,
          ruleType: mi.category || 'general',
          include: true,
          sprint: '1',
          startDate: mi.startDate,
          dueDate: mi.dueDate,
          summary: '',
          description: '',
          priority: 'medium',
          label: '',
          estimatedTime: mi.hours || 0,
          spentTime: 0,
          storyPoints: 0,
          availableHours: 0
        } as UITask;
      });
    });

    // Preview list (replace mapped originals with one task per deliverable; add synthetic for unmapped deliverables)
    const previewTasks = computed<UITask[]>(() => {
      const out: UITask[] = [];
      for (const orig of tasks.value) {
        const id = orig.id || orig.tempId;
        const mapped = mappingItems.value.filter(mi => mi.targetTaskId === id);
        if (mapped.length > 0) {
          for (const mi of mapped) {
            const assignee = mi.assignedUser || findUserByAlias(mi.deliverable.user);
            out.push({
              id: null,
              tempId: `preview-${mi.id}`,
              name: mi.deliverable.deliverable,
              subtasks: [],
              assignedToUser: assignee ? JSON.parse(JSON.stringify(assignee)) : null,
              status: 'To do',
              expanded: false,
              ruleType: mi.category || 'general',
              include: true,
              sprint: orig.sprint || '1',
              startDate: mi.startDate || orig.startDate,
              dueDate: mi.dueDate || orig.dueDate,
              summary: '',
              description: '',
              priority: 'medium',
              label: '',
              estimatedTime: mi.hours || 0,
              spentTime: 0,
              storyPoints: 0,
              availableHours: 0
            } as UITask);
          }
        } else {
          out.push(JSON.parse(JSON.stringify(orig)) as UITask);
        }
      }
      out.push(...syntheticTasks.value);
      out.sort((a, b) => {
        const ad = a.startDate ? new Date(a.startDate).getTime() : Number.MAX_SAFE_INTEGER;
        const bd = b.startDate ? new Date(b.startDate).getTime() : Number.MAX_SAFE_INTEGER;
        if (ad !== bd) return ad - bd;
        return (a.name || '').localeCompare(b.name || '');
      });
      return out;
    });

    // -------- Auto-map (tasks-only) --------
    const autoMapDeliverables = () => {
      const taskByCategory: Record<string, UITask[]> = {};
      for (const t of tasks.value) {
        const tNorm = normalize(t.name);
        for (const [cat, list] of Object.entries(synonymMap)) {
          for (const label of list) {
            const m = normalize(label);
            if (tNorm.includes(m) || m.includes(tNorm)) {
              (taskByCategory[cat] ||= []).push(t);
              break;
            }
          }
        }
        if (!Object.values(taskByCategory).some(arr => arr.includes(t))) {
          if (/elevations?/.test(tNorm)) (taskByCategory['Elevations'] ||= []).push(t);
          else if (/edit/.test(tNorm) && /elev/.test(tNorm)) (taskByCategory['Elevation Edits'] ||= []).push(t);
          else if (/cad/.test(tNorm) || /design/.test(tNorm)) (taskByCategory['CAD & Design'] ||= []).push(t);
          else if (/link/.test(tNorm)) (taskByCategory['Links'] ||= []).push(t);
          else if (/paint/.test(tNorm)) (taskByCategory['Paint Map'] ||= []).push(t);
          else if (/sync|feedback|walkthrough|deliver/.test(tNorm)) (taskByCategory['Project Syncs + Management'] ||= []).push(t);
        }
      }

      mappingItems.value = mappingItems.value.map(mi => {
        const candidates = mi.category ? (taskByCategory[mi.category] || []) : [];
        let chosen: UITask | undefined = candidates[0];
        if (!chosen) {
          const dNorm = normalize(mi.deliverable.deliverable);
          chosen = tasks.value.find(t => normalize(t.name).includes(dNorm));
        }
        const chosenId = chosen ? (chosen.id || (chosen as any).tempId) : null as any;
        const opt = chosenId != null ? taskOptions.value.find(o => o.value === chosenId) || null : null;
        return { ...mi, targetTaskId: chosenId, _targetOption: opt || null, autoMatched: !!chosen };
      });

      nextTick().then(recalcLines);
    };

    const resetMappings = () => {
      buildInitialMappingItems();
      nextTick().then(recalcLines);
    };

    // -------- Availability --------
    const fetchAvailableHours = async (task: UITask, taskIndex: number) => {
      if (!task.assignedToUser || !task.startDate) return;
      try {
        const resp = await api.get<AvailableHoursResponse>(`/api/v1/users/${task.assignedToUser.id}/available-hours`, {
          params: { startDate: task.startDate, endDate: task.dueDate || task.startDate }
        });
        tasks.value[taskIndex].availableHours = resp.data.availableHours;
      } catch (e) {
        console.error('Error fetching available hours:', e);
        tasks.value[taskIndex].availableHours = 0;
      }
    };

    const fetchSubtaskAvailableHours = async (taskIndex: number, subtaskIndex: number) => {
      const subtask = tasks.value[taskIndex].subtasks[subtaskIndex];
      if (!subtask.assignedToUser || !subtask.startDate) return;
      try {
        const resp = await api.get<AvailableHoursResponse>(`/api/v1/users/${subtask.assignedToUser.id}/available-hours`, {
          params: { startDate: subtask.startDate }
        });
        tasks.value[taskIndex].subtasks[subtaskIndex].availableHours = resp.data.availableHours;
      } catch (e) {
        console.error('Error fetching available hours for subtask:', e);
        tasks.value[taskIndex].subtasks[subtaskIndex].availableHours = 0;
      }
    };

    // -------- Formatting --------
    const formatDate = (dateString: string): string => {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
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

    const updateAllAssignments = async () => {
      tasks.value.forEach(async (task, idx) => {
        if (!task.assignedToUser) task.assignedToUser = projectManager.value;
        task.subtasks.forEach(st => { if (!st.assignedToUser) st.assignedToUser = projectManager.value ? JSON.parse(JSON.stringify(projectManager.value)) : null; });
        if (task.assignedToUser && task.startDate) await fetchAvailableHours(task, idx);
      });
    };

    // -------- Connectors --------
    const recalcLines = () => {
      const lines: { d: string }[] = [];
      mappingItems.value.forEach((mi, idx) => {
        if (!mi.targetTaskId) return;
        const dEl = document.getElementById(`deliverable-${idx}`);
        const tEl = document.getElementById(`task-${String(mi.targetTaskId)}`);
        if (!dEl || !tEl || !mapperWrap.value) return;
        const dRect = dEl.getBoundingClientRect();
        const tRect = tEl.getBoundingClientRect();
        const containerRect = (mapperWrap.value as HTMLElement).getBoundingClientRect();
        const startX = (dRect.right - containerRect.left) + 8;
        const startY = (dRect.top - containerRect.top) + dRect.height / 2;
        const endX = (tRect.left - containerRect.left) - 8;
        const endY = (tRect.top - containerRect.top) + 18;
        const mx = (startX + endX) / 2;
        lines.push({ d: `M ${startX},${startY} C ${mx},${startY} ${mx},${endY} ${endX},${endY}` });
      });
      connectorLines.value = lines;
    };

    const saveMappings = async () => {
      isSaving.value = true;
      try {
        const mappingsPayload = mappingItems.value.map(mi => ({
          projectId: Number(projectId),
          targetTaskId: mi.targetTaskId === undefined || mi.targetTaskId === null || mi.targetTaskId === '' ? null
            : (typeof mi.targetTaskId === 'string' ? Number(mi.targetTaskId) : mi.targetTaskId),
          deliverable: mi.deliverable.deliverable,
          category: mi.category,
          week: mi.deliverable.week,
          startDate: mi.startDate,
          dueDate: mi.dueDate,
          hours: mi.hours ?? 0,
          assignedUserId: mi.assignedUser?.id || null,
          assignedUserAlias: mi.deliverable.user
        }));
        const payload = { projectId: Number(projectId), managerId: projectManager.value?.id || null, mappings: mappingsPayload };
        const resp = await api.post(`/api/v1/projects/task-mapping/redistribute`, payload);
        if (resp.status === 200) alert('Mappings saved successfully!');
        else throw new Error(resp.data?.message || 'Failed to save mappings');
      } catch (e: any) {
        console.error('Error saving mappings:', e);
        alert(`Failed to save mappings: ${e?.message || 'Please try again.'}`);
      } finally {
        isSaving.value = false;
      }
    };

    onMounted(async () => {
      try {
        await fetchUsers();
        await fetchProject();
        await Promise.all([fetchProjectTasks(), fetchTempData()]);
        await nextTick();
        recalcLines();
        window.addEventListener('resize', recalcLines);
      } finally {
        isLoading.value = false;
      }
    });

    onBeforeUnmount(() => { window.removeEventListener('resize', recalcLines); });

    watch([mappingItems, tasks], () => nextTick().then(recalcLines), { deep: true });

    return {
      // state
      isLoading, isSaving, project, projectManager, users, tasks,
      mapperConfig, mappingItems, connectorLines,
      // computeds
      totalEstimatedTime, totalSpentTime, totalRemainingTime, taskOptions,
      unmappedItems, tasksWithoutMappings, syntheticTasks, previewTasks,
      // methods
      formatDate, formatMinutes, formatHours, userLabel, updateAllAssignments,
      autoMapDeliverables, resetMappings, saveMappings, mappingChipsByTask, onTargetPick,
      // refs
      mapperWrap, svgLayer
    };
  }
};
</script>

<style scoped>
.form-input.bg-transparent { background-color: transparent; }
.form-input.bg-transparent:focus { background-color: white; border: 1px solid #e5e7eb; }
.table-responsive { overflow-x: auto; -webkit-overflow-scrolling: touch; }
.timeline-task { transition: all 0.3s ease; }
.timeline-task:hover { transform: translateY(-2px); box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
tr { transition: background-color 0.2s ease; }
input[type="date"] { max-width: 150px; }
input[type="number"] { max-width: 100px; }

/* VueMultiselect styles */
:deep(.multiselect) { min-width: 200px; max-width: 260px; }
:deep(.multiselect__tags) { border: 1px solid #d1d5db; border-radius: .375rem; background: white; min-height: 36px; padding: 6px 40px 0 8px; }
:deep(.multiselect__input), :deep(.multiselect__single) { background: transparent; color: #374151; font-size: .875rem; margin-bottom: 0; padding-left: 0; }
:deep(.multiselect__placeholder) { color: #9ca3af; margin-bottom: 0; padding-top: 0; }
:deep(.multiselect__select) { height: 34px; }
:deep(.multiselect__option--highlight) { background: #2563eb; color: white; }
:deep(.multiselect__option--selected) { background: #f3f4f6; color: #374151; }
:deep(.multiselect__option--selected.multiselect__option--highlight) { background: #ef4444; color: white; }
:deep(.multiselect__content-wrapper) { border: 1px solid #d1d5db; background: white; }
:deep(.multiselect__tag) { background: #2563eb; color: white; }
:deep(.multiselect__tag-icon) { background: #2563eb; color: white; }
:deep(.multiselect__tag-icon:hover) { background: #dc2626; }
:deep(.multiselect__tag-icon:after) { color: white; }
</style>
