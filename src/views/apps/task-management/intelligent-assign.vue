<template>
  <div class="p-6">
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-gray-800">Intelligent Assigning</h1>
        <p class="text-gray-500 text-sm">Project: {{ project?.projectName || 'Loading...' }}</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-secondary px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700" @click="goBack">
          Back
        </button>
        <div class="hidden sm:flex items-center gap-1 px-2 py-1 border rounded bg-white text-gray-600">
          <span class="text-xs">Zoom</span>
          <button class="px-2 py-0.5 border rounded" @click="decZoom">-</button>
          <span class="text-xs w-12 text-center">{{ Math.round(uiScale * 100) }}%</span>
          <button class="px-2 py-0.5 border rounded" @click="incZoom">+</button>
        </div>
        <div class="hidden sm:flex items-center gap-1 px-2 py-1 border rounded bg-white text-gray-600">
          <span class="text-xs">Details</span>
          <button class="px-2 py-0.5 border rounded" @click="pageCollapsed = !pageCollapsed">{{ pageCollapsed ? 'Show' : 'Hide' }}</button>
        </div>
        <div class="hidden sm:flex items-center gap-1 px-2 py-1 border rounded bg-white text-gray-600">
          <span class="text-xs">Col width</span>
          <button class="px-2 py-0.5 border rounded" @click="decColWidth">-</button>
          <span class="text-xs w-12 text-center">{{ columnWidth }}px</span>
          <button class="px-2 py-0.5 border rounded" @click="incColWidth">+</button>
        </div>
        <button class="btn btn-primary px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700" @click="save" :disabled="isSaving">
          {{ isSaving ? 'Saving…' : 'Save' }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <span class="animate-[spin_3s_linear_infinite] border-8 border-r-warning border-l-primary border-t-danger border-b-success rounded-full w-14 h-14 inline-block align-middle m-auto"></span>
    </div>

    <!-- Project Settings -->
    <div class="bg-white rounded-lg border border-gray-200 shadow-sm mb-4 p-4">
      <div class="flex items-center justify-between mb-4">
        <h2 class="font-semibold text-gray-700">Project Settings</h2>
        <div class="flex items-center gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Project Start Date</label>
            <input 
              type="date" 
              v-model="projectStartDateFormatted"
              @change="onProjectStartDateChange"
              class="form-input w-48"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Starting Week</label>
            <input 
              type="number" 
              v-model="projectStartWeek"
              @change="onProjectStartWeekChange"
              min="0"
              max="52"
              class="form-input w-20"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Team Selection -->
    <div class="bg-white rounded-lg border border-gray-200 shadow-sm mb-4 p-4">
      <div class="flex items-center justify-between mb-4">
        <h2 class="font-semibold text-gray-700">Team Selection</h2>
        <div class="flex items-center gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Select Team</label>
            <select 
              v-model="selectedTeamId" 
              @change="onTeamChange"
              class="form-select w-64"
              :disabled="loadingTeams"
            >
              <option value="">Choose a team...</option>
              <option v-for="team in teams" :key="team.id" :value="team.id">
                {{ team.teamName }}
              </option>
            </select>
          </div>
          <div v-if="loadingTeams" class="text-sm text-gray-500">
            Loading teams...
          </div>
        </div>
      </div>
      
      <!-- Team Members Display -->
      <div v-if="selectedTeam && flatTeam.length > 0">
        <h3 class="font-semibold text-gray-700 mb-2">Team Members</h3>
      <div class="flex flex-wrap gap-2 text-sm overflow-x-auto">
        <div v-for="member in flatTeam" :key="member.user.id" class="px-3 py-1 rounded border border-gray-200 bg-gray-50 whitespace-nowrap">
          <span class="font-medium">{{ member.user.name }}</span>
            <span class="text-gray-500"> · {{ member.user.roleName || 'Member' }}</span>
          <span class="ml-1 text-gray-500"> · {{ member.user.workingHours === 0 ? 0 : (member.user.workingHours || 25) }}h/wk</span>
            <div v-if="member.user.skills && member.user.skills.length > 0" class="mt-1">
              <span class="text-xs text-gray-400">Skills: </span>
              <span class="text-xs text-gray-600">
                {{ member.user.skills.map(skill => skill.name).join(', ') }}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <div v-else-if="selectedTeamId && !loadingTeam" class="text-gray-500 text-sm">
        No team selected or team data not available.
      </div>
      
      <!-- Unassigned Tasks Info -->
      <div v-if="selectedTeam && segments.some(s => s.userId === 0)" class="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div class="flex items-start">
          <div class="text-yellow-600 mr-2 mt-0.5">⚠️</div>
          <div class="text-sm text-yellow-800">
            <div class="font-semibold mb-1">Unassigned Tasks:</div>
            <div class="mb-2">The following tasks have been placed in the "Unassigned" section because no team members have the required skills:</div>
            <ul class="list-disc list-inside space-y-1">
              <li v-for="taskName in getUnassignedTasks()" :key="taskName" class="text-yellow-700">
                {{ taskName }}
              </li>
            </ul>
            <div class="mt-2 text-xs text-yellow-600">
              Consider adding team members with relevant skills or manually reassigning these tasks.
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Calendar-like grid -->
    <div class="bg-white rounded-lg border border-gray-200 shadow-sm overflow-x-auto">
      <div class="min-w-[1200px]">
        <!-- Debug info -->
        <div class="p-2 bg-yellow-100 text-xs">
          Debug: Grid rendering with {{ flatTeam.length }} team members and {{ weeks.length }} weeks
          <br>Segments count: {{ segments.length }}
          <br>Last segment: {{ segments[segments.length - 1]?.title || 'None' }}
        </div>
        <!-- Header Weeks -->
         <div class="flex border-b border-gray-200">
           <div class="flex-none p-3" :style="{ width: Math.max(200, Math.round(220 * uiScale)) + 'px' }"></div>
          <div v-for="(week, wi) in weeks" :key="wi" class="flex-none p-3 text-center text-gray-600 border-l border-gray-200" :style="{ width: columnWidthPx + 'px', fontSize: Math.round(12 * uiScale) + 'px' }">
            <div>{{ formatWeek(week.start) }}</div>
            <div class="mt-1 flex items-center justify-center gap-1 text-[10px]">
              <button class="px-1 py-0.5 border rounded bg-white hover:bg-gray-50" @click="insertWeekAt(wi)">+ Col</button>
              <button class="px-1 py-0.5 border rounded bg-white hover:bg-gray-50 disabled:opacity-40" :disabled="weeks.length <= 1" @click="removeWeekAt(wi)">- Col</button>
            </div>
          </div>
        </div>

        <!-- Rows per user -->
         <div v-for="member in flatTeam" :key="member.user.id" class="flex items-stretch border-b border-gray-200">
           <div class="flex-none p-3 font-semibold text-gray-700 truncate flex items-center" :style="{ width: Math.max(200, Math.round(220 * uiScale)) + 'px', fontSize: Math.round(13 * uiScale) + 'px' }">
             <span v-if="member.user.id === 0" class="text-red-600 mr-2">📋</span>
             <span v-else-if="member.user.id === 14" class="text-purple-600 mr-2">🎨</span>
             <span v-else-if="member.user.id === hierarchy?.manager?.id" class="text-blue-600 mr-2">👑</span>
             <span v-else class="text-green-600 mr-2">👤</span>
             {{ member.user.name }}
           </div>
          <div v-for="(week, wi) in weeks" :key="wi" class="flex-none relative border-l border-gray-200 min-h-[56px]" :style="{ width: columnWidthPx + 'px' }">
            <div class="px-2 pt-1 pb-0 text-[11px] text-gray-500 flex justify-between items-center">
              <span>{{ usedHours(member.user.id, wi).toFixed(1) }}/{{ capacity(member.user.id, wi).toFixed(1) }}h</span>
              <button class="px-1.5 py-0.5 border rounded text-[11px] bg-white hover:bg-gray-50" @click="createAtCell(member.user.id, wi)">+ New</button>
            </div>
             <div class="p-2 pt-1 pr-2 flex flex-col gap-2 items-stretch">
               <AssignTile v-for="(grp, gi) in groupedSegmentsFor(member.user.id, wi)" :key="gi"
                 :title="grp.title" :hours="grp.hours" :rooms="grp.rooms" :header-size="Math.round(14 * uiScale)"
                 :tone="toneFor(grp.taskId, grp.title)" :collapsed="pageCollapsed" :task-id="grp.taskId" :user-id="member.user.id" :week-index="wi"
                 @open-edit="openEditFromTile" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Group editor modal -->
    <div v-if="segmentModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-lg w-full max-w-2xl p-4">
        <h3 class="font-semibold mb-3">{{ editTaskId ? 'Edit Assignment' : 'Create Task' }}</h3>
        <div class="grid grid-cols-3 gap-3 text-sm">
          <div class="col-span-2">
            <label class="block text-gray-600 mb-1">Task Title</label>
            <input class="form-input w-full" v-model="editTitle" />
          </div>
          <div>
            <label class="block text-gray-600 mb-1">Week</label>
            <select class="form-select w-full" v-model.number="editWeekIndex">
              <option v-for="(w, i) in weeks" :key="i" :value="i">{{ formatWeek(w.start) }}</option>
            </select>
          </div>
          <div>
            <label class="block text-gray-600 mb-1">Assign To</label>
            <select class="form-select w-full" v-model.number="editUserId">
              <option v-for="m in flatTeam" :key="m.user.id" :value="m.user.id">{{ m.user.name }}</option>
            </select>
          </div>
          <div class="col-span-2">
            <label class="block text-gray-600 mb-1">Total Hours</label>
            <div class="px-3 py-2 border rounded bg-gray-50">{{ editRooms.reduce((s,r)=>s+(r.hours||0),0).toFixed(1) }}h</div>
          </div>
        </div>
        <div class="mt-4">
          <div class="flex items-center justify-between mb-2">
            <h4 class="font-medium">Rooms</h4>
            <button class="px-2 py-1 border rounded text-xs" @click="addRoom">+ Add room</button>
          </div>
          <div class="space-y-2 max-h-72 overflow-auto">
            <div v-for="(r, idx) in editRooms" :key="idx" class="grid grid-cols-12 gap-2 items-center">
              <input class="form-input col-span-6" v-model="r.roomName" placeholder="Room name" />
              <input type="number" class="form-input col-span-2" v-model.number="r.hours" min="0" />
              <button class="col-span-2 px-2 py-1 border rounded text-xs" @click="startSplit(idx)">Split…</button>
              <button class="col-span-2 px-2 py-1 border rounded text-xs text-red-600" @click="removeRoom(idx)">Remove</button>
              <div v-if="splittingIndex === idx" class="col-span-12 grid grid-cols-12 gap-2 mt-2 p-2 border rounded bg-gray-50">
                <input type="number" class="form-input col-span-2" v-model.number="splitHours" min="1" placeholder="Hours" />
                <select class="form-select col-span-4" v-model.number="splitWeekIndex">
                  <option v-for="(w, i) in weeks" :key="i" :value="i">{{ formatWeek(w.start) }}</option>
                </select>
                <select class="form-select col-span-4" v-model.number="splitUserId">
                  <option v-for="m in flatTeam" :key="m.user.id" :value="m.user.id">{{ m.user.name }}</option>
                </select>
                <label class="col-span-2 flex items-center gap-1 text-xs">
                  <input type="checkbox" v-model="splitNewTask" /> New task
                </label>
                <div class="col-span-12 flex justify-end gap-2">
                  <button class="px-2 py-1 border rounded text-xs" @click="applySplit(idx)">Apply split</button>
                  <button class="px-2 py-1 border rounded text-xs" @click="cancelSplit">Cancel</button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-1.5 border rounded" @click="segmentModal=false">Cancel</button>
          <button class="px-3 py-1.5 bg-blue-600 text-white rounded" @click="applyGroupEdit">Apply</button>
        </div>
      </div>
    </div>

    <!-- Group info modal -->
    <div v-if="groupModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-lg w-full max-w-md p-4">
        <h3 class="font-semibold mb-3">Assignment Details</h3>
        <div class="text-sm text-gray-700 mb-2">
          <div class="font-medium">{{ groupDraft.title }}</div>
          <div>Week: {{ formatWeek(weeks[groupDraft.weekIndex].start) }}</div>
        </div>
        <ul class="text-sm list-disc pl-5 max-h-64 overflow-auto">
          <li v-for="(r, i) in groupDraft.rooms" :key="i">{{ r.roomName || 'Room' }} — {{ r.hours.toFixed(1) }}h</li>
        </ul>
        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-1.5 border rounded" @click="groupModal=false">Close</button>
        </div>
      </div>
    </div>
  </div>
  
</template>

<script lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '@/services/request-interceptor';
import AssignTile from './components/AssignTile.vue';

type Phase =
  | 'Measuring consult'
  | '2D layouts'
  | 'Inspiration Board'
  | 'CAD & Design'
  | 'CAD & Design Review'
  | 'Product Links'
  | 'Client Design Meeting'
  | 'CAD & Design Edits'
  | 'Elevations and Drawing Schedule'
  | 'Kick off Meeting'
  | 'Electrical Walk through'
  | 'Elevation edits'
  | 'Slab shopping'
  | 'Mid Project Construction check in'
  | 'Paint and Grout walk through'
  | 'Project Close out';

type Skill = { id: number; name: string };
type PlannedWeek = {
  weekStart: string;
  weekEnd: string;
  totalHours: number;
  leaveHours: number;
  plannedHours: number;
};

type HoursReport = {
  userId: number;
  name: string;
  email: string;
  workingHours: number | null;
  weeks: PlannedWeek[];
};

type TeamUser = {
  id: number;
  name: string;
  email: string;
  workingHours: number;
  roleId: number;
  roleName: string;
  billableHoursPercentage: number;
  skills: Skill[];
  hoursReport?: HoursReport;
};

type TeamHierarchy = {
  manager: TeamUser;
  team: { user: TeamUser; reports: string[] }[];
};

type RoomTask = {
  id: number | null;
  roomId: string;
  roomType: string;
  roomName: string;
  estimatedHours: number;
  startDate?: string;
  dueDate?: string;
  spentTime?: number;
};

type APITask = {
  id: number | null;
  title: string;
  description?: string;
  status: string;
  priority?: string;
  label?: string;
  startDate: string | null;
  dueDate: string | null;
  estimatedTime: number; // hours
  sprint?: string;
  storyPoints?: number;
  spentTime: number;
  taskType?: string;
  assignedToUserId?: number | null;
  roomTasks: RoomTask[];
};

type Project = { projectName: string; intelligentlyAssigned?: boolean; team?: any };

type Week = { start: Date; end: Date };

type Segment = {
  // Represents scheduled work for one user in one week for one task/room
  taskId: number | null;
  title: string;
  roomId?: string;
  roomName?: string;
  weekIndex: number;
  userId: number;
  hours: number; // hours in this week allocated
};

  type GroupedSegment = {
    taskId: number | null;
    title: string;
    weekIndex: number;
    userId: number;
    hours: number;
    rooms: { roomId?: string; roomName?: string; hours: number }[];
  };

export default {
  components: { AssignTile },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const projectId = route.params.projectId as string | undefined;

    const loading = ref(true);
    const isAssigning = ref(false);
    const isSaving = ref(false);
    const loadingTeams = ref(false);
    const loadingTeam = ref(false);
    
    // Project starting week feature
    const projectStartWeek = ref(0);
    const projectStartDate = ref(new Date());
    
    // Computed property for date input formatting
    const projectStartDateFormatted = computed({
      get: () => {
        const date = projectStartDate.value;
        return date.toISOString().split('T')[0];
      },
      set: (value: string) => {
        projectStartDate.value = new Date(value);
      }
    });

    const project = ref<Project | null>(null);
    const tasks = ref<APITask[]>([]);
    const weeks = ref<Week[]>([]);
    const segments = ref<Segment[]>([]);
    const taskGeneratedIntelligently = ref<boolean>(false);
    const columnWidth = ref<number>(208); // default close to w-52
    const uiScale = ref<number>(1.15);
    const columnWidthPx = computed(() => Math.round(columnWidth.value * uiScale.value));
    const pageCollapsed = ref<boolean>(false);

    // Team management
    const teams = ref<any[]>([]);
    const selectedTeamId = ref<number | null>(null);
    const selectedTeam = ref<any>(null);
    const hierarchy = ref<TeamHierarchy | null>(null);

    const UNASSIGNED_USER: TeamUser = {
      id: 0,
      name: 'Unassigned',
      email: '',
      workingHours: 999999, // Limitless capacity for unassigned tasks
      roleId: -1,
      roleName: 'Unassigned',
      billableHoursPercentage: 0,
      skills: [],
    };

    // Store Creative Director data
    const creativeDirectorData = ref<any>(null);

    // Fetch Creative Director data
    const fetchCreativeDirector = async () => {
      try {
        const startDate = projectStartDate.value.toISOString().split('T')[0];
        const response = await api.get(`/api/v1/users/14`, {
          params: {
            startDate: startDate
          }
        });
        creativeDirectorData.value = response.data;
        console.log('✅ Fetched Creative Director data:', creativeDirectorData.value);
      } catch (error) {
        console.error('Error fetching Creative Director data:', error);
        // Fallback to basic data
        creativeDirectorData.value = {
          id: 14,
          name: 'Jessica Nelson',
          email: '',
          workingHours: 25,
          roleId: 3,
          roleName: 'Creative Director',
          billableHoursPercentage: 100,
          skills: [],
          hoursReport: null
        };
      }
    };

    const flatTeam = computed(() => {
      if (!hierarchy.value) return [{ user: UNASSIGNED_USER, reports: [] as string[] }];
      
      // Create ordered hierarchy as requested:
      // 1. Unassigned
      // 2. Creative Director  
      // 3. Manager
      // 4. Team members (sorted by skills)
      
      const arr = [
        { user: UNASSIGNED_USER, reports: [] as string[] },
      ];
      
      // Add Creative Director (Jessica Nelson, ID 14) in position 2
      const creativeDirectorId = 14;
      const isManagerCreativeDirector = hierarchy.value.manager?.id === creativeDirectorId;
      
      if (!isManagerCreativeDirector && creativeDirectorData.value) {
        // Check if Creative Director is already in the team
        const creativeDirectorInTeam = hierarchy.value.team.some(member => member.user.id === creativeDirectorId);
        
        if (!creativeDirectorInTeam) {
          // Add Creative Director as second position
          arr.push({ 
            user: creativeDirectorData.value, 
            reports: [] as string[] 
          });
          console.log('✅ Added Creative Director (Jessica Nelson) to team - position 2');
        }
      } else if (isManagerCreativeDirector) {
        console.log('ℹ️ Creative Director is already the manager, not adding to team');
      }
      
      // Add Manager in position 3
      arr.push({ user: hierarchy.value.manager, reports: [] as string[] });
      
      // Sort team members by skills (more skills first) and add them
      const sortedTeamMembers = [...hierarchy.value.team].sort((a, b) => {
        const aSkillsCount = a.user.skills?.length || 0;
        const bSkillsCount = b.user.skills?.length || 0;
        
        // Sort by skills count (descending)
        if (aSkillsCount !== bSkillsCount) {
          return bSkillsCount - aSkillsCount;
        }
        
        // If same skills count, sort by name
        return a.user.name.localeCompare(b.user.name);
      });
      
      // Add sorted team members
      arr.push(...sortedTeamMembers);
      
      console.log('📋 Team hierarchy order:', arr.map(member => ({
        name: member.user.name,
        role: member.user.roleName,
        skills: member.user.skills?.length || 0
      })));
      
      return arr;
    });

    const getPlannedHours = (userId: number, weekIndex: number): number => {
      const member = flatTeam.value.find(m => m.user.id === userId);
      if (!member?.user.hoursReport?.weeks) return 0;
      
      const week = weeks.value[weekIndex];
      if (!week) return 0;
      
      // Find matching week in planned hours data
      const plannedWeek = member.user.hoursReport.weeks.find(pw => {
        const pwStart = new Date(pw.weekStart);
        const pwEnd = new Date(pw.weekEnd);
        return pwStart.getTime() === week.start.getTime() && pwEnd.getTime() === week.end.getTime();
      });
      
      return plannedWeek ? Math.max(0, plannedWeek.plannedHours) : 0;
    };

    const capacity = (userId: number, weekIndex?: number) => {
      if (weekIndex !== undefined) {
        // Use planned hours for specific week if available
        const plannedHours = getPlannedHours(userId, weekIndex);
        if (plannedHours > 0) return plannedHours;
      }
      
      // Fallback to working hours
      const member = flatTeam.value.find(m => m.user.id === userId)?.user;
      return member?.workingHours || 25;
    };

    const usedHours = (userId: number, weekIndex: number) => {
      return segments.value
        .filter(s => s.userId === userId && s.weekIndex === weekIndex)
        .reduce((sum, s) => sum + s.hours, 0);
    };

    const segmentsFor = (userId: number, weekIndex: number) => {
      return segments.value.filter(s => s.userId === userId && s.weekIndex === weekIndex);
    };

    const groupedSegmentsFor = (userId: number, weekIndex: number): GroupedSegment[] => {
      const items = segmentsFor(userId, weekIndex);
      
      
      // Debug CAD & Design Edits specifically
      if (userId === 21 && weekIndex === 9) {
        console.log(`groupedSegmentsFor: User ${userId}, Week ${weekIndex}`);
        console.log(`Found ${items.length} segments:`, items.map(s => ({
          title: s.title,
          hours: s.hours,
          room: s.roomName
        })));
      }
      
      // Debug if no segments found for user 21 at week 9
      if (userId === 21 && weekIndex === 9 && items.length === 0) {
        console.log(`WARNING: No segments found for User 21 at Week 9!`);
        console.log(`All segments for User 21:`, segments.value.filter(s => s.userId === 21));
        console.log(`All segments for Week 9:`, segments.value.filter(s => s.weekIndex === 9));
      }
      
      const map = new Map<string, GroupedSegment>();
      for (const s of items) {
        const key = `${s.taskId || 'new'}|${s.title}`;
        if (!map.has(key)) {
          map.set(key, { taskId: s.taskId || null, title: s.title, weekIndex, userId, hours: 0, rooms: [] });
        }
        const g = map.get(key)!;
        g.hours += s.hours;
        g.rooms.push({ roomId: s.roomId, roomName: s.roomName, hours: s.hours });
      }
      
      const result = Array.from(map.values());
      
      // Format hours to 1 decimal place
      result.forEach(g => {
        g.hours = parseFloat(g.hours.toFixed(1));
        g.rooms.forEach(room => {
          room.hours = parseFloat(room.hours.toFixed(1));
        });
      });
      
      // Debug CAD & Design Edits specifically
      if (userId === 21 && weekIndex === 9) {
        console.log(`groupedSegmentsFor result:`, result.map(g => ({
          title: g.title,
          hours: g.hours,
          roomCount: g.rooms.length
        })));
      }
      
      return result;
    };

    const PHASE_COLOR: Record<Phase | 'OTHER', string> = {
      // Each exact task name gets its own unique color
      'Measuring consult': 'blue',
      '2D layouts': 'indigo',
      'Inspiration Board': 'cyan',
      'CAD & Design': 'green',
      'CAD & Design Review': 'green',
      'Product Links': 'lime',
      'Client Design Meeting': 'teal',
      'CAD & Design Edits': 'emerald',
      'Elevations and Drawing Schedule': 'purple',
      'Kick off Meeting': 'orange',
      'Electrical Walk through': 'amber',
      'Elevation edits': 'violet',
      'Slab shopping': 'pink',
      'Mid Project Construction check in': 'red',
      'Paint and Grout walk through': 'rose',
      'Project Close out': 'gray',
      
      // Fallback
      OTHER: 'gray',
    };

    const toneFor = (taskId: number | null, fallbackTitle?: string) => {
      const task = tasks.value.find(t => t.id === taskId);
      const title = task ? task.title : (fallbackTitle || '');
      
      // Handle review tasks by matching them to their parent task colors
      if (title.includes('Inspiration Board')) {
        return PHASE_COLOR['Inspiration Board'];
      }
      if (title.includes('CAD & Design')) {
        return PHASE_COLOR['CAD & Design'];
      }
      if (title.includes('Elevations')) {
        return PHASE_COLOR['Elevations and Drawing Schedule'];
      }
      
      // For regular tasks, use the phase matching
      const phase = task ? getPhaseFromTitle(task.title) : getPhaseFromTitle(fallbackTitle || '');
      const key = (phase && phase !== 'EXCLUDED' ? (phase as Phase) : 'OTHER');
      return PHASE_COLOR[key] || PHASE_COLOR.OTHER;
    };

    const formatWeek = (start: Date) => {
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      const s = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const e = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `${s} - ${e}`;
    };

    const goBack = () => {
      router.back();
    };

    const incColWidth = () => {
      columnWidth.value = Math.min(columnWidth.value + 24, 420);
    };
    const decColWidth = () => {
      columnWidth.value = Math.max(columnWidth.value - 24, 140);
    };

    const incZoom = () => {
      uiScale.value = Math.min(uiScale.value + 0.1, 1.8);
    };
    const decZoom = () => {
      uiScale.value = Math.max(uiScale.value - 0.1, 0.8);
    };

    const buildWeeks = (minStart: Date, numWeeks: number) => {
      const start = new Date(minStart);
      const day = start.getDay();
      const diff = start.getDate() - day + (day == 0 ? -6 : 1);
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      console.log(`buildWeeks called: creating ${numWeeks} weeks starting from ${start.toDateString()}`);
      weeks.value = Array.from({ length: numWeeks }, (_, i) => {
        const ws = new Date(start);
        ws.setDate(ws.getDate() + i * 7);
        const we = new Date(ws);
        we.setDate(we.getDate() + 6);
        return { start: ws, end: we };
      });
      console.log(`buildWeeks completed: created ${weeks.value.length} weeks`);
    };

    // Insert an empty week column at the given index and push all subsequent segments 1 week forward
    const insertWeekAt = (index: number) => {
      if (index < 0) return;
      const baseStart = weeks.value[0]?.start ? new Date(weeks.value[0].start) : new Date();
      for (const s of segments.value) {
        if (s.weekIndex >= index) {
          s.weekIndex = s.weekIndex + 1;
        }
      }
      buildWeeks(baseStart, weeks.value.length + 1);
    };

    // Remove a week column at the given index and pull all subsequent segments 1 week back
    const removeWeekAt = (index: number) => {
      if (index < 0) return;
      if (weeks.value.length <= 1) return;
      const baseStart = weeks.value[0]?.start ? new Date(weeks.value[0].start) : new Date();
      for (const s of segments.value) {
        if (s.weekIndex >= index) {
          const nextIdx = s.weekIndex - 1;
          s.weekIndex = nextIdx < 0 ? 0 : nextIdx;
        }
      }
      buildWeeks(baseStart, Math.max(1, weeks.value.length - 1));
    };


    const isExcludedTitle = (rawTitle: string): boolean => {
      const t = (rawTitle || '').toLowerCase();
      return (
        t.includes('project management') ||
        t.includes('ordering') ||
        t.includes('custom order') ||
        t.includes('custom orders')
      );
    };

    const getPhaseFromTitle = (rawTitle: string): Phase | 'EXCLUDED' | 'OTHER' => {
      const t = (rawTitle || '').toLowerCase();
      
      // Debug logging for 2D Layouts
      if (rawTitle && (rawTitle.toLowerCase().includes('2d') || rawTitle.toLowerCase().includes('layout'))) {
        console.log(`Phase detection for task: "${rawTitle}" -> lowercase: "${t}"`);
      }
      
      if (isExcludedTitle(rawTitle)) return 'EXCLUDED';
      if (t.includes('measuring consult')) return 'Measuring consult';
      if (t.includes('2d layout') || t.includes('2d layouts') || rawTitle.includes('2D Layout')) {
        console.log(`Matched 2D layouts phase for: "${rawTitle}"`);
        return '2D layouts';
      }
      if (t.includes('inspiration board') || t.includes('inspo')) return 'Inspiration Board';
      // Order matters: detect Review and Edits BEFORE generic CAD & Design
      if (t.includes('cad & design review') || (t.includes('cad') && t.includes('review'))) return 'CAD & Design Review';
      if (t.includes('cad & design edits') || t.includes('cad edits') || t.includes('design edits') || (t.includes('cad') && t.includes('edit'))) return 'CAD & Design Edits';
      if ((t.includes('cad & design') && !t.includes('review') && !t.includes('edit')) || (t.includes('cad') && t.includes('design') && !t.includes('edit')) || t.includes('cad design') || t.includes('cad-design')) return 'CAD & Design';
      if (t.includes('product links')) return 'Product Links';
      if (t.includes('client design meeting') || t.includes('client meeting') || t.includes('design meeting')) return 'Client Design Meeting';
      if (t.includes('elevations') && t.includes('drawing') && t.includes('schedule')) return 'Elevations and Drawing Schedule';
      if (t.includes('kick off meeting') || t.includes('kickoff')) return 'Kick off Meeting';
      if (t.includes('electrical walk')) return 'Electrical Walk through';
      if (t.includes('elevations edits')) return 'Elevation edits';
      if (t.includes('slab shopping')) return 'Slab shopping';
      if (t.includes('mid project construction check in') || t.includes('mid project') || t.includes('construction check')) return 'Mid Project Construction check in';
      if (t.includes('paint and grout walk') || t.includes('grout walk')) return 'Paint and Grout walk through';
      if (t.includes('project close out') || t.includes('project closeout')) return 'Project Close out';
      return 'OTHER';
    };

    const phaseOfSegment = (s: Segment): Phase | 'EXCLUDED' | 'OTHER' => {
      const t = s.taskId ? tasks.value.find(tt => tt.id === s.taskId)?.title : s.title;
      return getPhaseFromTitle(t || s.title);
    };

    const getSkillMatchScore = (userId: number, taskTitle: string): number => {
      const member = flatTeam.value.find(m => m.user.id === userId);
      if (!member || !member.user.skills) return 0;
      
      const taskTitleLower = taskTitle.toLowerCase();
      const skills = member.user.skills.map(skill => skill.name.toLowerCase());
      const hasExactLinksSkill = skills.some(skill => skill.trim() === 'links');
      const managerIdForScoring = hierarchy.value?.manager?.id;
      
      // Special restriction for Creative Director (User ID 14) - only assign to review tasks
      if (userId === 14) {
        const isReviewTask = taskTitleLower.includes('review');
        if (isReviewTask) {
          console.log(`✅ Creative Director assigned to review task: "${taskTitle}"`);
          return 3; // High score for review tasks
        } else {
          console.log(`❌ Creative Director blocked from non-review task: "${taskTitle}"`);
          return 0; // No score for non-review tasks
        }
      }
      
      // Special rule: Slab Shopping must match ONLY skill "Slab Shopping" and assign to Manager
      if (taskTitleLower.includes('slab shopping')) {
        const hasExactSlab = skills.some(skill => skill.trim() === 'slab shopping');
        if (!hasExactSlab) return 0;
        // Only manager gets a score > 0 for Slab Shopping
        return userId === managerIdForScoring ? 5 : 0;
      }
      
      // Debug logging for Measuring Consultant
      if (taskTitleLower.includes('measuring') || taskTitleLower.includes('consultant')) {
        console.log(`Checking skills for task "${taskTitle}" and user ${member.user.name}:`, skills);
      }
      
      // Debug logging for 2D Layouts
      if (taskTitleLower.includes('2d') || taskTitleLower.includes('layout')) {
        console.log(`Checking skills for task "${taskTitle}" and user ${member.user.name}:`, skills);
      }
      
      // Debug logging for Haley specifically
      if (member.user.name.toLowerCase().includes('haley')) {
        console.log(`🔍 Checking skills for task "${taskTitle}" and user ${member.user.name}:`, skills);
        console.log(`   Task contains CAD: ${taskTitleLower.includes('cad')}`);
        console.log(`   Task contains Design: ${taskTitleLower.includes('design')}`);
        console.log(`   Task contains Edit: ${taskTitleLower.includes('edit')}`);
      }
      
      // Debug logging for Inspiration Board tasks
      if (taskTitleLower.includes('inspiration') || taskTitleLower.includes('board')) {
        console.log(`🎨 Checking skills for task "${taskTitle}" and user ${member.user.name}:`, skills);
        console.log(`   Task contains inspiration: ${taskTitleLower.includes('inspiration')}`);
        console.log(`   Task contains board: ${taskTitleLower.includes('board')}`);
        console.log(`   User has creative skills: ${skills.some(skill => skill.includes('creative'))}`);
        console.log(`   User has design skills: ${skills.some(skill => skill.includes('design'))}`);
        console.log(`   User has inspiration skills: ${skills.some(skill => skill.includes('inspiration'))}`);
      }
      
      
      // Check for skill matches
      let score = 0;
      if (taskTitleLower.includes('cad') && skills.some(skill => skill.includes('cad'))) score += 2;
      if (taskTitleLower.includes('design') && skills.some(skill => 
        (skill.includes('design') && !skill.includes('link')) || skill.includes('creative')
      )) score += 2;
      
      // Special handling for CAD & Design Edits - requires BOTH CAD and Design skills
      if (taskTitleLower.includes('cad') && taskTitleLower.includes('edit')) {
        const hasCad = skills.some(skill => skill.includes('cad'));
        const hasDesign = skills.some(skill => 
          (skill.includes('design') && !skill.includes('link')) || skill.includes('creative')
        );
        if (hasCad && hasDesign) score += 3; // Higher score for perfect match
        else if (hasCad || hasDesign) score += 1; // Lower score for partial match
      } else if (taskTitleLower.includes('elevations edits')) {
        // Elevations Edits - only match users with "Elevation edits" skill
        if (skills.some(skill => skill.includes('elevation edits'))) {
          score += 3;
          console.log(`🏗️ ELEVATIONS EDITS SKILL MATCH: "${taskTitle}" matched with skills:`, skills.filter(skill => skill.includes('elevation edits')));
        }
      } else if (taskTitleLower.includes('edit') && !taskTitleLower.includes('cad')) {
        // Regular edits that don't require CAD
        if (skills.some(skill => skill.includes('edit') || skill.includes('design') || skill.includes('cad'))) score += 2;
      }
      if (taskTitleLower.includes('construction') && skills.some(skill => skill.includes('construction') || skill.includes('building'))) score += 2;
      if (taskTitleLower.includes('electrical') && skills.some(skill => skill.includes('electrical') || skill.includes('electrical'))) score += 2;
      if (taskTitleLower.includes('meeting') && skills.some(skill => skill.includes('management') || skill.includes('coordination'))) score += 1;
      // Explicit mapping for Client Design Meeting
      if ((taskTitleLower.includes('client design meeting') || taskTitleLower.includes('client meeting') || taskTitleLower.includes('design meeting')) &&
          skills.some(skill => skill.includes('client design meeting') || skill.includes('client meeting') || skill.includes('design meeting'))) {
        score += 3;
      }
      if (taskTitleLower.includes('review') && skills.some(skill => skill.includes('review') || skill.includes('quality'))) score += 1;
      if (taskTitleLower.includes('inspiration') && skills.some(skill => skill.includes('creative') || skill.includes('design') || skill.includes('inspiration'))) score += 2;
      if (taskTitleLower.includes('board') && skills.some(skill => skill.includes('creative') || skill.includes('design') || skill.includes('visual'))) score += 2;
      if (taskTitleLower.includes('layout') && skills.some(skill => skill.includes('design') || skill.includes('layout') || skill.includes('planning'))) score += 2;
      if (taskTitleLower.includes('elevations') && skills.some(skill => skill.includes('elevations'))) {
        score += 2;
        console.log(`📐 ELEVATIONS SKILL MATCH: "${taskTitle}" matched with skills:`, skills.filter(skill => skill.includes('elevations')));
      }
      if (taskTitleLower.includes('drawing') && skills.some(skill => skill.includes('elevations'))) score += 2;
      if (taskTitleLower.includes('schedule') && skills.some(skill => skill.includes('elevations'))) score += 1;
      // Note: Generic "shopping" boost is disabled for Slab Shopping; handled above
      if (taskTitleLower.includes('shopping') && !taskTitleLower.includes('slab') && skills.some(skill => skill.includes('procurement') || skill.includes('sourcing') || skill.includes('purchasing'))) score += 1;
      if (taskTitleLower.includes('walk') && skills.some(skill => skill.includes('inspection') || skill.includes('quality') || skill.includes('review'))) score += 1;
      
      // Add specific patterns for Measuring Consultant
      if (taskTitleLower.includes('measuring') && skills.some(skill => skill.includes('measuring') || skill.includes('consultant'))) score += 3;
      if (taskTitleLower.includes('consultant') && skills.some(skill => skill.includes('consultant') || skill.includes('measuring'))) score += 3;
      
      // Add specific patterns for Links and Procurement
      // Product Links should ONLY match exact 'Links' skill, not 'Designer Link Prep'
      const isProductLinksTask = taskTitleLower.includes('product links') || (taskTitleLower.includes('product') && taskTitleLower.includes('links'));
      if (isProductLinksTask && !hasExactLinksSkill) {
        return 0;
      }
      if (taskTitleLower.includes('links') && hasExactLinksSkill) score += 3;
      if (taskTitleLower.includes('product') && hasExactLinksSkill) score += 3;
      if (taskTitleLower.includes('procurement') && skills.some(skill => skill.includes('procurement') || skill.includes('management'))) score += 3;
      if (taskTitleLower.includes('shopping') && skills.some(skill => skill.includes('procurement') || skill.includes('management'))) score += 3;
      
      // Debug logging for Measuring Consultant
      if (taskTitleLower.includes('measuring') || taskTitleLower.includes('consultant')) {
        console.log(`Skill score for "${taskTitle}" and user ${member.user.name}: ${score}`);
      }
      
      // Debug logging for 2D Layouts
      if (taskTitleLower.includes('2d') || taskTitleLower.includes('layout')) {
        console.log(`Skill score for "${taskTitle}" and user ${member.user.name}: ${score}`);
      }
      
      // Debug logging for Haley specifically
      if (member.user.name.toLowerCase().includes('haley')) {
        console.log(`Skill score for "${taskTitle}" and user ${member.user.name}: ${score}`);
      }
      
      // Debug logging for Inspiration Board tasks
      if (taskTitleLower.includes('inspiration') || taskTitleLower.includes('board')) {
        console.log(`🎨 Final skill score for "${taskTitle}" and user ${member.user.name}: ${score}`);
      }
      
      
      return score;
    };

    const hasAnyTeamMemberWithSkills = (taskTitle: string): boolean => {
      const teamUsers = flatTeam.value.map(m => m.user.id).filter(id => id !== 0); // Exclude unassigned
      return teamUsers.some(userId => getSkillMatchScore(userId, taskTitle) > 0);
    };

    const getUnassignedTasks = () => {
      const unassignedSegments = segments.value.filter(s => s.userId === 0);
      const uniqueTasks = new Map();
      unassignedSegments.forEach(segment => {
        if (segment.taskId) {
          const task = tasks.value.find(t => t.id === segment.taskId);
          if (task) {
            uniqueTasks.set(segment.taskId, task.title);
          }
        } else {
          uniqueTasks.set(segment.title, segment.title);
        }
      });
      return Array.from(uniqueTasks.values());
    };

    // Compute a scope key for a segment's task so room-ownership checks don't
    // cross different task types. If a persisted taskId exists, we scope by it.
    // For new (unsaved) tasks, scope by normalized title/phase so e.g.
    // "CAD & Design" and "Elevations" with the same room name don't conflict.
    const getTaskScopeKeyForSegment = (s: Segment): string => {
      if (s.taskId != null) return `id:${s.taskId}`;
      const normalizedTitle = (s.title || '').trim().toLowerCase();
      const phase = getPhaseFromTitle(normalizedTitle);
      return `phase:${phase}|title:${normalizedTitle}`;
    };

    // Helper: strict enforcement used for auto-assign/save. Message should prefer roomName over id.
    const ensureSingleOwnerPerRoom = (segments: Segment[]) => {
      const ownerByKey = new Map<string, number>(); // key = `${taskScopeKey}|${roomId || roomName}`
      for (const s of segments) {
        const identityKey = s.roomId || s.roomName; // grouping identity
        if (!identityKey) continue;
        const key = `${getTaskScopeKeyForSegment(s)}|${identityKey}`;
        const owner = ownerByKey.get(key);
        if (owner == null) {
          ownerByKey.set(key, s.userId);
        } else if (owner !== s.userId) {
          const displayName = s.roomName || s.roomId || 'Room';
          throw new Error(`Room "${displayName}" is assigned to multiple users. Please keep one owner per room.`);
        }
      }
    };
    
    // Helper: non-throwing conflict detector for manual user moves
    const findRoomOwnerConflicts = (segmentsList: Segment[]): string[] => {
      const ownersByKey = new Map<string, Set<number>>();
      const nameByKey = new Map<string, string>(); // for display
      for (const s of segmentsList) {
        const identityKey = s.roomId || s.roomName;
        if (!identityKey) continue;
        const key = `${getTaskScopeKeyForSegment(s)}|${identityKey}`;
        if (!ownersByKey.has(key)) ownersByKey.set(key, new Set<number>());
        ownersByKey.get(key)!.add(s.userId);
        // prefer roomName for display
        if (!nameByKey.has(key)) nameByKey.set(key, s.roomName || s.roomId || 'Room');
      }
      const messages: string[] = [];
      for (const [key, owners] of ownersByKey) {
        if (owners.size > 1) {
          const displayName = nameByKey.get(key) || 'Room';
          messages.push(`Room "${displayName}" is assigned to multiple users. Please keep one owner per room.`);
        }
      }
      return messages;
    };

    // Normalize a base room name by stripping "(Week N - Part M)" suffixes
    const normalizeBaseRoomName = (name?: string) => {
      const n = (name || '').trim();
      return n.replace(/\s*\(Week\s+\d+\s*[-–]\s*Part\s+\d+\)\s*$/i, '').trim();
    };

    // Reassign an entire room (all parts across weeks for the same task) to a new user
    const reassignEntireRoomForTask = (params: {
      taskId: number | null;
      taskTitle: string;
      roomId?: string;
      roomName?: string;
      newUserId: number;
      anchorWeek: number;
      additionalHours?: number; // hours that were part of the edited cell that we already removed
    }) => {
      const { taskId, taskTitle, roomId, roomName, newUserId, anchorWeek } = params;
      let extra = Math.max(0, params.additionalHours || 0);
      const baseName = normalizeBaseRoomName(roomName || '');

      // Gather all existing segments for this room within the same task scope (exclude review)
      const isSameTask = (s: Segment) => {
        if (taskId != null) return s.taskId === taskId;
        return (s.title || '') === (taskTitle || '');
      };
      const matchesRoom = (s: Segment) => {
        if (roomId && roomId.length > 0) return s.roomId === roomId;
        return normalizeBaseRoomName(s.roomName) === baseName;
      };

      const segsForRoom = segments.value.filter(s => isSameTask(s) && matchesRoom(s) && !(s as any)._isReviewTask);
      const totalExisting = segsForRoom.reduce((sum, s) => sum + (s.hours || 0), 0);
      let hoursLeft = Math.round(((totalExisting + extra) + Number.EPSILON) * 10) / 10;

      // Remove all existing segments for this room across all weeks/users
      if (segsForRoom.length > 0) {
        segments.value = segments.value.filter(s => !(isSameTask(s) && matchesRoom(s) && !(s as any)._isReviewTask));
      }

      // Nothing to allocate
      if (hoursLeft <= 0) return;

      // Allocate to the new user starting from the anchor week forward
      let wi = Math.max(0, anchorWeek);
      let part = 1;
      while (hoursLeft > 0) {
        ensureWeekExists(wi);
        const free = Math.max(0, capacity(newUserId, wi) - usedHours(newUserId, wi));
        if (free <= 0) {
          wi++;
          continue;
        }
        const takeRaw = Math.min(hoursLeft, free);
        const takeRounded = Math.round((takeRaw + Number.EPSILON) * 10) / 10;
        // If rounding would produce 0.0h, skip adding a zero-hour segment and try next week
        if (takeRounded <= 0) {
          wi++;
          continue;
        }
        const label =
          hoursLeft > free || part > 1
            ? `${baseName} (Week ${wi + 1} - Part ${part})`
            : baseName || (roomName || 'Room');

        segments.value.push({
          taskId: taskId,
          title: taskTitle,
          roomId: roomId || '',
          roomName: label,
          weekIndex: wi,
          userId: newUserId,
          hours: takeRounded,
        });

        hoursLeft = Math.round(((hoursLeft - takeRounded) + Number.EPSILON) * 10) / 10;
        part++;
        if (hoursLeft > 0) wi++;
      }
    };

    // Debug function to detect cross-owner room conflicts
    const logCrossOwnerRooms = () => {
      const groups = new Map<string, Set<number>>();
      const roomNameGroups = new Map<string, Set<number>>(); // Track by roomName for debugging
      
      console.log('=== ROOM IDENTITY DEBUG ===');
      for (const s of segments.value) {
        console.log(`Segment: "${s.roomName}" (roomId: "${s.roomId}", userId: ${s.userId}, taskId: ${s.taskId})`);
        
        // Track by roomId if available
        if (s.roomId) {
          const k = `${s.taskId ?? 'new'}|${s.roomId}`;
          if (!groups.has(k)) groups.set(k, new Set());
          groups.get(k)!.add(s.userId);
        }
        
        // Also track by roomName for comparison
        const nameKey = `${s.taskId ?? 'new'}|${s.roomName}`;
        if (!roomNameGroups.has(nameKey)) roomNameGroups.set(nameKey, new Set());
        roomNameGroups.get(nameKey)!.add(s.userId);
      }
      
      console.log('=== ROOM ID CONFLICTS ===');
      for (const [k, owners] of groups) {
        if (owners.size > 1) {
          console.warn('⚠️ Room assigned to multiple users (by roomId):', k, 'owners=', Array.from(owners));
        }
      }
      
      console.log('=== ROOM NAME CONFLICTS ===');
      for (const [k, owners] of roomNameGroups) {
        if (owners.size > 1) {
          console.warn('⚠️ Room assigned to multiple users (by roomName):', k, 'owners=', Array.from(owners));
        }
      }
      console.log('=== END DEBUG ===');
    };

    // Create review tasks for specified task types
    const createReviewTasks = (task: APITask, originalRooms: RoomTask[], assignedSegments: any[]): { creativeDirectorHours: number, managerHours: number, remainingRooms: RoomTask[] } => {
      const taskTitle = task.title.toLowerCase();
      const reviewTaskTypes = ['inspiration board', 'cad & design', 'elevations'];
      
      // Check if this task type needs review - be more specific to avoid matching "CAD & Design Edits"
      const needsReview = reviewTaskTypes.some(type => {
        if (type === 'cad & design') {
          // Only match exact "CAD & Design", not "CAD & Design Edits"
          return taskTitle === 'cad & design' || taskTitle.includes('cad & design') && !taskTitle.includes('edit');
        }
        if (type === 'elevations') {
          // Match "elevations" but not "elevation edits"
          return taskTitle.includes('elevations') && !taskTitle.includes('edit');
        }
        return taskTitle.includes(type);
      });
      if (!needsReview) {
        return { creativeDirectorHours: 0, managerHours: 0, remainingRooms: originalRooms };
      }
      
      console.log(`🔍 Creating review tasks for "${task.title}"`);
      
      // Calculate total hours for this task
      const totalHours = originalRooms.reduce((sum, room) => sum + (room.estimatedHours || 0), 0);
      console.log(`   Total hours: ${totalHours.toFixed(1)}`);
      
      
      // 5% for Creative Director review (always upfront)
      const creativeDirectorHours = totalHours * 0.05;
      console.log(`   Creative Director review: ${creativeDirectorHours.toFixed(1)}h`);

      // Manager review is now computed AFTER assignment based on non-manager hours
      const managerHours = 0;
      const remainingHours = totalHours - creativeDirectorHours;
      console.log(`   Remaining for actual work: ${remainingHours.toFixed(1)}h`);
      
      // Adjust room hours proportionally
      const scaleFactor = remainingHours / totalHours;
      const remainingRooms = originalRooms.map(room => ({
        ...room,
        estimatedHours: (room.estimatedHours || 0) * scaleFactor
      }));
      
      console.log(`   Scale factor applied: ${scaleFactor.toFixed(1)}`);
      
      
      return { creativeDirectorHours, managerHours, remainingRooms };
    };

    // Update review task weeks to the actual last week when the original task ends
    const updateReviewTaskWeeks = (taskList: APITask[], lastWeekUsed: number) => {
      for (const task of taskList) {
        const taskTitle = task.title;
        const reviewTaskTypes = ['inspiration board', 'cad & design', 'elevations'];
        const needsReview = reviewTaskTypes.some(type => {
          const taskTitleLower = taskTitle.toLowerCase();
          if (type === 'cad & design') {
            // Only match exact "CAD & Design", not "CAD & Design Edits"
            return taskTitleLower === 'cad & design' || taskTitleLower.includes('cad & design') && !taskTitleLower.includes('edit');
          }
          return taskTitleLower.includes(type);
        });
        
        if (needsReview) {
          // Find the latest week for this specific task
          const taskSegments = segments.value.filter(s => 
            s.taskId === task.id && 
            s.title === taskTitle && 
            !(s as any)._isReviewTask
          );
          
          let taskLastWeek = 0;
          for (const segment of taskSegments) {
            taskLastWeek = Math.max(taskLastWeek, segment.weekIndex);
          }
          
          // Update review tasks for this task to the last week
          const reviewSegments = segments.value.filter(s => 
            s.taskId === task.id && 
            (s as any)._isReviewTask &&
            (s as any)._originalTaskTitle === taskTitle
          );
          
          for (const reviewSegment of reviewSegments) {
            reviewSegment.weekIndex = taskLastWeek;
            console.log(`🔄 Updated review task "${reviewSegment.title}" to week ${taskLastWeek}`);
          }
        }
      }
    };

    // Allocate Manager Reviews AFTER assignment: 5% of non-manager hours; subtract from manager's task segments
    const allocateManagerReviews = (taskList: APITask[]) => {
      const managerId = hierarchy.value?.manager?.id || null;
      const creativeDirectorId = 14;
      if (!managerId || managerId === creativeDirectorId) return; // No manager review when Jessica is manager

      for (const task of taskList) {
        const title = task.title;
        const tl = title.toLowerCase();
        // Only for these types, excluding edits
        const isCadDesign = tl === 'cad & design' || (tl.includes('cad & design') && !tl.includes('edit'));
        const isInspo = tl.includes('inspiration board');
        const isElevations = tl.includes('elevations') && !tl.includes('edit');
        // Per request: skip Manager Review for CAD & Design; keep for Inspiration Board and Elevations
        if (isCadDesign) continue;
        const needs = isInspo || isElevations;
        if (!needs) continue;

        // Sum non-manager, non-CD, non-unassigned hours for this task
        const taskSegs = segments.value.filter(s => s.taskId === task.id && !(s as any)._isReviewTask);
        const nonManagerHours = taskSegs
          .filter(s => s.userId !== managerId && s.userId !== creativeDirectorId && s.userId !== 0)
          .reduce((sum, s) => sum + (s.hours || 0), 0);

        let reviewHours = Math.round(nonManagerHours * 0.05 * 10) / 10; // 5% rounded to 0.1h
        if (reviewHours <= 0) continue;

        // Collect manager segments for this task, sorted by week
        const managerSegs = segments.value
          .filter(s => s.taskId === task.id && !(s as any)._isReviewTask && s.userId === managerId)
          .sort((a, b) => b.weekIndex - a.weekIndex); // allocate from latest week backward

        if (managerSegs.length === 0) {
          console.log(`   Manager review skipped for "${title}" (manager has no assigned work to reclassify)`);
          continue;
        }

        for (const seg of managerSegs) {
          if (reviewHours <= 0) break;
          const take = Math.min(seg.hours, reviewHours);
          if (take > 0) {
            const takeRounded = Math.round(take * 10) / 10;
            seg.hours = Math.round((seg.hours - takeRounded) * 10) / 10;
            segments.value.push({
              taskId: task.id,
              title: `${title} - Manager Review`,
              roomId: '',
              roomName: 'Manager Review Task',
              weekIndex: seg.weekIndex,
              userId: managerId,
              hours: takeRounded,
              _isReviewTask: true,
              _originalTaskTitle: title
            } as any);
            reviewHours = Math.round((reviewHours - takeRounded) * 10) / 10;
          }
        }

        // Drop any zero-hour manager segments for cleanliness
        segments.value = segments.value.filter(s => !(s.taskId === task.id && s.userId === managerId && !(s as any)._isReviewTask && (s.hours || 0) <= 0));

        if (reviewHours > 0) {
          console.warn(`   Manager review for "${title}" could not be fully allocated (${reviewHours.toFixed(1)}h remaining).`);
        }
      }
    };

    const scheduleRoomsForTasks = (taskList: APITask[], earliestWeek: number, teamUsers: number[], preferSingleUser: boolean = false): number => {
      console.log(`scheduleRoomsForTasks called with ${taskList.length} tasks, starting week ${earliestWeek}`);
      
      // Debug: Check if Elevations Edits is in the task list
      const elevationTask = taskList.find(task => task.title.toLowerCase().includes('elevations'));
      if (elevationTask) {
        console.log(`🏗️ ELEVATIONS TASK FOUND: "${elevationTask.title}" (${elevationTask.estimatedTime}h)`);
      } else {
        console.log(`❌ NO ELEVATIONS TASK FOUND IN THE TASK LIST!`);
      }
      
      let lastWeekUsed = earliestWeek - 1;

      for (const task of taskList) {
        const taskTitle = task.title;
      console.log(`Processing task: "${taskTitle}" in scheduleRoomsForTasks`);
      
      // Debug: Check if this is an Elevations edits task
      if (taskTitle.toLowerCase().includes('elevations')) {
        console.log(`🏗️ PROCESSING: "${taskTitle}" (${task.estimatedTime}h)`);
      }
      
      // Debug: Check if this is an Elevations & Drawing Schedule task
      if (taskTitle.toLowerCase().includes('elevations') && taskTitle.toLowerCase().includes('drawing')) {
        console.log(`📐 ELEVATIONS & DRAWING SCHEDULE: "${taskTitle}" (${task.estimatedTime}h)`);
      }
      
        const roomsOrig: RoomTask[] = task.roomTasks.length
          ? task.roomTasks
          : ([{ id: null, roomId: '', roomType: '', roomName: '', estimatedHours: task.estimatedTime }] as RoomTask[]);
        
      // Calculate total hours and create review tasks BEFORE splitting
      const totalHours = roomsOrig.reduce((sum, room) => sum + (room.estimatedHours || 0), 0);
      
      // Debug logging for Elevations edits tasks
      if (taskTitle.toLowerCase().includes('elevations edits')) {
        console.log(`🏗️ ELEVATIONS EDITS: ${totalHours}h total`);
      }
      
      const reviewData = createReviewTasks(task, roomsOrig, []);
        
        // Create review tasks with temporary week assignment (will be updated later)
        const reviewSegments: any[] = [];
        
        // Create Creative Director review task if needed
        if (reviewData.creativeDirectorHours > 0) {
          const creativeDirectorId = 14;
          const reviewSegment = {
            taskId: task.id,
            title: `${taskTitle} - Review`,
            roomId: '',
            roomName: 'Review Task',
            weekIndex: 0, // Temporary - will be updated after assignment
            userId: creativeDirectorId,
            hours: reviewData.creativeDirectorHours,
            _isReviewTask: true,
            _originalTaskTitle: taskTitle
          };
          reviewSegments.push(reviewSegment);
          segments.value.push(reviewSegment);
          console.log(`📝 Created Creative Director review task: "${taskTitle} - Review" (${reviewData.creativeDirectorHours.toFixed(1)}h)`);
        }
        
        // Create Manager review task if needed
        if (reviewData.managerHours > 0) {
          const managerId = hierarchy.value?.manager?.id;
          if (managerId) {
            const reviewSegment = {
              taskId: task.id,
              title: `${taskTitle} - Manager Review`,
              roomId: '',
              roomName: 'Manager Review Task',
              weekIndex: 0, // Temporary - will be updated after assignment
              userId: managerId,
              hours: reviewData.managerHours,
              _isReviewTask: true,
              _originalTaskTitle: taskTitle
            };
            reviewSegments.push(reviewSegment);
            segments.value.push(reviewSegment);
            console.log(`📝 Created Manager review task: "${taskTitle} - Manager Review" (${reviewData.managerHours.toFixed(1)}h)`);
          }
        }
        
        // Now work with adjusted rooms (reduced hours)
        const roomsLeft: (RoomTask & { splitPart?: number })[] = reviewData.remainingRooms.map(r => ({ ...r }));
        
        // Debug logging for Elevations edits tasks
        if (taskTitle.toLowerCase().includes('elevations edits')) {
          console.log(`🏗️ REMAINING: ${roomsLeft.reduce((sum, r) => sum + (r.estimatedHours || 0), 0)}h`);
        }

        // Check if any team member has the required skills for this task
        const hasSkills = hasAnyTeamMemberWithSkills(taskTitle);
        console.log(`Task "${taskTitle}" has skills match: ${hasSkills}`);
        
        // Debug: Show skill scores for all team members for Elevations edits
        if (taskTitle.toLowerCase().includes('elevations edits')) {
          console.log(`🏗️ SKILLS: hasSkills=${hasSkills}`);
          flatTeam.value.forEach(member => {
            if (member.user.id !== 0) {
              const score = getSkillMatchScore(member.user.id, taskTitle);
              if (score > 0) {
                console.log(`   ${member.user.name}: score ${score}`);
              }
            }
          });
        }
        
        // Debug: Check individual skill scores for Measuring Consultant
        if (taskTitle.toLowerCase().includes('measuring') || taskTitle.toLowerCase().includes('consultant')) {
          console.log(`Debugging Measuring Consultant assignment for task: "${taskTitle}"`);
          flatTeam.value.forEach(member => {
            if (member.user.id !== 0) {
              const score = getSkillMatchScore(member.user.id, taskTitle);
              console.log(`  ${member.user.name}: score ${score}, skills:`, member.user.skills?.map(s => s.name));
            }
          });
        }
        
        
        // If no team member has the required skills, assign to unassigned
        if (!hasSkills) {
          console.log(`No skills match for task "${taskTitle}", assigning to unassigned`);
          // Distribute unassigned tasks across weeks to avoid overcrowding
          let currentWeek = earliestWeek;
          for (const room of roomsLeft) {
            const need = room.estimatedHours || 0;
            if (need > 0) {
              // No capacity limit for unassigned tasks - they can be assigned to any week
              
              console.log(`Assigning "${taskTitle}" to unassigned at week ${currentWeek} (${need}h)`);
              segments.value.push({
                taskId: task.id,
                title: taskTitle,
                roomId: room.roomId,
                roomName: room.roomName,
                weekIndex: currentWeek,
                userId: 0, // Unassigned user
                hours: need,
              });
              lastWeekUsed = Math.max(lastWeekUsed, currentWeek);
            }
          }
          continue; // Skip to next task
        }

        console.log(`Task "${taskTitle}" has skills, proceeding with skill-based assignment`);
        
        // Choose a primary user based on skills and availability
        let primaryUser: number | null = null;
        const isCadDesignEdits = getPhaseFromTitle(taskTitle) === 'CAD & Design Edits';
        const isCadDesign = getPhaseFromTitle(taskTitle) === 'CAD & Design';
        const isSlabShopping = getPhaseFromTitle(taskTitle) === 'Slab shopping';
        const managerIdGlobal = hierarchy.value?.manager?.id;
        const creativeDirectorIdGlobal = 14;
        const managerAssignableId = (managerIdGlobal && managerIdGlobal !== creativeDirectorIdGlobal) ? managerIdGlobal : null;
        // For CAD & Design Edits: determine a forced non-manager skilled assignee if any exists (capacity-independent)
        let forcedCadEditsUserId: number | null = null;
        if (isCadDesignEdits) {
          const nonManagerSkilled = teamUsers
            .filter(uid => uid !== managerIdGlobal && getSkillMatchScore(uid, taskTitle) > 0);
          if (nonManagerSkilled.length > 0) {
            // Pick the one with highest total free across all future weeks; tie-break on skill score
            const scored = nonManagerSkilled.map(uid => {
              let totalFree = 0;
              for (let wi2 = earliestWeek; wi2 < weeks.value.length; wi2++) {
                totalFree += Math.max(0, capacity(uid, wi2) - usedHours(uid, wi2));
              }
              const skillScore = getSkillMatchScore(uid, taskTitle);
              return { uid, totalFree, skillScore };
            });
            scored.sort((a, b) => {
              if (a.totalFree !== b.totalFree) return b.totalFree - a.totalFree;
              return b.skillScore - a.skillScore;
            });
            forcedCadEditsUserId = scored[0].uid;
            console.log(`🔒 CAD & Design Edits forced assignee (non-manager with skill): ${forcedCadEditsUserId}`);
          }
        }
        
        // Always rank users by skills, not just when preferSingleUser is true
          let ranked = [] as { uid: number; totalFree: number; skillScore: number }[];
          if ((isCadDesign || isSlabShopping) && managerAssignableId) {
            // CAD & Design and Slab shopping: restrict to manager only (unless manager is Creative Director)
            let totalFree = 0;
            for (let wi = earliestWeek; wi < weeks.value.length; wi++) {
              totalFree += Math.max(0, capacity(managerAssignableId, wi) - usedHours(managerAssignableId, wi));
            }
            ranked = [{
              uid: managerAssignableId,
              totalFree,
              skillScore: getSkillMatchScore(managerAssignableId, taskTitle)
            }];
          } else {
            ranked = teamUsers
              .map(uid => {
                let totalFree = 0;
                for (let wi = earliestWeek; wi < weeks.value.length; wi++) {
                  totalFree += Math.max(0, capacity(uid, wi) - usedHours(uid, wi));
                }
                const skillScore = getSkillMatchScore(uid, taskTitle);
                return { uid, totalFree, skillScore };
              })
              .filter(user => user.skillScore > 0) // Only consider users with matching skills
              .sort((a, b) => {
                // Prioritize skill match, then availability
                if (a.skillScore !== b.skillScore) return b.skillScore - a.skillScore;
                return b.totalFree - a.totalFree;
              });
          }
        
        // For CAD & Design Edits: prefer non-manager with skill; fallback to manager only if skilled
        if (isCadDesignEdits) {
          const managerId = hierarchy.value?.manager?.id;
          const nonMgr = ranked.filter(r => r.uid !== managerId);
          if (nonMgr.length > 0) {
            ranked = nonMgr;
          } else {
            ranked = ranked.filter(r => r.uid === managerId);
          }
        }
        
        primaryUser = ranked.length ? ranked[0].uid : null;

        // If no user has matching skills, assign to unassigned
        if (!primaryUser) {
          console.log(`No user has matching skills for "${taskTitle}", assigning to unassigned`);
          let currentWeek = earliestWeek;
          for (const room of roomsLeft) {
            const need = room.estimatedHours || 0;
            if (need > 0) {
              // No capacity limit for unassigned tasks - they can be assigned to any week
              
              console.log(`Assigning "${taskTitle}" to unassigned at week ${currentWeek} (${need}h)`);
              segments.value.push({
                taskId: task.id,
                title: taskTitle,
                roomId: room.roomId,
                roomName: room.roomName,
                weekIndex: currentWeek,
                userId: 0, // Unassigned user
                hours: need,
              });
              lastWeekUsed = Math.max(lastWeekUsed, currentWeek);
            }
          }
          continue; // Skip to next task
        }

        // Iterate weeks and pack multiple rooms into the same weekly bucket/user where possible
        let wi = earliestWeek;
        console.log(`Starting assignment loop for "${taskTitle}" at week ${wi} with ${roomsLeft.length} rooms`);
        while (roomsLeft.length > 0) {
          ensureWeekExists(wi);

          // Build weekly free map for all users with matching skills
          const freeByUser = new Map<number, number>();
          if ((isCadDesign || isSlabShopping) && managerAssignableId) {
            const uid = managerAssignableId;
            const userCapacity = capacity(uid, wi);
            const used = usedHours(uid, wi);
            const free = Math.max(0, userCapacity - used);
            freeByUser.set(uid, free);
            if (used > userCapacity) {
              console.warn(`⚠️ User ${uid} is already overloaded: ${used}h used vs ${userCapacity}h capacity`);
            }
          } else {
            teamUsers.forEach(uid => {
              const skillScore = getSkillMatchScore(uid, taskTitle);
              // If we have a forced CAD edits user, only include them
              if (forcedCadEditsUserId !== null && uid !== forcedCadEditsUserId) return;
              if (skillScore > 0) { // Only include users with matching skills
                const userCapacity = capacity(uid, wi);
                const used = usedHours(uid, wi);
                const free = Math.max(0, userCapacity - used);
                freeByUser.set(uid, free);
                
                // Safety check: warn if user is already overloaded
                if (used > userCapacity) {
                  console.warn(`⚠️ User ${uid} is already overloaded: ${used}h used vs ${userCapacity}h capacity`);
                }
              }
            });
          }

          const beforeCount = roomsLeft.length;

          // 1) First, try to assign complete rooms to ANY user who can fit them
            roomsLeft.sort((a, b) => (a.estimatedHours || 0) - (b.estimatedHours || 0));
            for (let i = 0; i < roomsLeft.length; ) {
              const room = roomsLeft[i];
              const need = room.estimatedHours || 0;
            
            if (need > 0) {
              // Find the best user who can fit the ENTIRE room this week
              // Build candidate list, with special rule for CAD & Design Edits:
              // prefer non-manager with skill; fallback to skilled manager only
              const managerId = hierarchy.value?.manager?.id;
              let candidatesComplete = (isCadDesign && managerAssignableId ? [managerAssignableId] : teamUsers)
                .map(uid => ({ 
                  uid, 
                  free: freeByUser.get(uid) || 0,
                  skillScore: getSkillMatchScore(uid, taskTitle),
                  isManager: uid === managerId
                }))
                .filter(c => {
                  // Exclude Jessica Nelson (Creative Director) from regular work assignments
                  if (c.uid === 14) {
                    console.log(`   Excluding Creative Director (User 14) from regular work assignments`);
                    return false;
                  }
                  // For CAD & Design Edits with forced assignee, restrict to that user only
                  if (forcedCadEditsUserId !== null) {
                    return c.uid === forcedCadEditsUserId && c.free >= need && c.skillScore > 0;
                  }
                  // Default: allow skilled or manager fallback
                  return c.free >= need && (c.skillScore > 0 || c.isManager);
                });

              candidatesComplete = candidatesComplete.sort((a, b) => {
                // No manager priority here for edits; otherwise keep current behavior
                if (!isCadDesignEdits) {
                  if (a.isManager && !b.isManager) return -1;
                  if (!a.isManager && b.isManager) return 1;
                }
                if (a.skillScore !== b.skillScore) return b.skillScore - a.skillScore;
                return b.free - a.free;
              });
              
              if (candidatesComplete.length > 0) {
                const bestUser = candidatesComplete[0];
                console.log(`🎯 Assigning "${taskTitle}" room "${room.roomName}" (${need.toFixed(1)}h) to user ${bestUser.uid} at week ${wi} - complete assignment${bestUser.isManager ? ' - MANAGER' : ''}`);
                
                // Check if this room is already assigned to a different user
                const existingAssignment = segments.value.find(s => 
                  (s.roomId === room.roomId || s.roomName === room.roomName) && 
                  s.taskId === task.id && 
                  s.userId !== bestUser.uid
                );
                
                if (existingAssignment) {
                  console.warn(`⚠️ Room "${room.roomName}" already assigned to user ${existingAssignment.userId}, skipping assignment to user ${bestUser.uid}`);
                  i++;
                  continue;
                }
                
                segments.value.push({
                  taskId: task.id,
                  title: taskTitle,
                  roomId: room.roomId,
                  roomName: room.roomName,
                  weekIndex: wi,
                  userId: bestUser.uid,
                  hours: need,
                });
                freeByUser.set(bestUser.uid, bestUser.free - need);
                lastWeekUsed = Math.max(lastWeekUsed, wi);
                roomsLeft.splice(i, 1);
                continue;
              }
              }
              i++;
            }
          
          // 2) PRIORITIZE FILLING FIRST USER COMPLETELY before distributing to others
          if (roomsLeft.length > 0) {
            console.log(`Distributing ${roomsLeft.length} remaining rooms for "${taskTitle}" - prioritizing first user`);
            
            // Sort users by skill match and available capacity
            const managerId = hierarchy.value?.manager?.id;
            let availableUsers = (isCadDesign && managerAssignableId ? [managerAssignableId] : teamUsers)
              .map(uid => ({
                uid,
                free: freeByUser.get(uid) || 0,
                skillScore: getSkillMatchScore(uid, taskTitle),
                isManager: uid === managerId
              }))
              .filter(u => {
                // Exclude Jessica Nelson (Creative Director) from regular work assignments
                if (u.uid === 14) {
                  console.log(`   Excluding Creative Director (User 14) from regular work assignments`);
                  return false;
                }
                // If we have a forced CAD edits assignee, only allow that user
                if (forcedCadEditsUserId !== null) {
                  return u.free > 0 && u.skillScore > 0 && u.uid === forcedCadEditsUserId;
                }
                return u.free > 0 && (u.skillScore > 0 || u.isManager);
              });


            availableUsers = availableUsers.sort((a, b) => {
              if (!isCadDesignEdits) {
                if (a.isManager && !b.isManager) return -1;
                if (!a.isManager && b.isManager) return 1;
              }
              if (a.skillScore !== b.skillScore) return b.skillScore - a.skillScore;
              return b.free - a.free;
            });
            
            console.log(`Available users for distribution:`, availableUsers.map(u => `User ${u.uid}: ${u.free}h free, skill: ${u.skillScore}${u.isManager ? ' (MANAGER)' : ''}`));
            
            // PRIORITY: Try to assign ALL remaining work to the FIRST user before considering others
            if (availableUsers.length > 0) {
              const firstUser = availableUsers[0];
              const totalRemainingHours = roomsLeft.reduce((sum, room) => sum + (room.estimatedHours || 0), 0);
              console.log(`🎯 PRIORITY: Trying to assign ALL remaining work (${totalRemainingHours.toFixed(1)}h) to first user ${firstUser.uid} (${firstUser.free.toFixed(1)}h free)${firstUser.isManager ? ' - MANAGER' : ''}`);
              
              if (firstUser.free >= totalRemainingHours) {
                console.log(`✅ First user ${firstUser.uid} can handle ALL remaining work! Assigning everything to them.`);
                
                // Assign all remaining rooms to the first user
                for (let i = 0; i < roomsLeft.length; ) {
                  const room = roomsLeft[i];
                  const need = room.estimatedHours || 0;
                  
                  if (need > 0) {
                    const currentUsed = usedHours(firstUser.uid, wi);
                    const userCapacity = capacity(firstUser.uid, wi);
                    if (currentUsed + need <= userCapacity) {
                      console.log(`🎯 Assigning ALL remaining "${taskTitle}" room "${room.roomName}" (${need.toFixed(1)}h) to FIRST user ${firstUser.uid} at week ${wi}`);
                      
                      segments.value.push({
                        taskId: task.id,
                        title: taskTitle,
                        roomId: room.roomId,
                        roomName: room.roomName,
                        weekIndex: wi,
                        userId: firstUser.uid,
                        hours: need,
                      });
                      firstUser.free -= need;
                      freeByUser.set(firstUser.uid, firstUser.free);
                      lastWeekUsed = Math.max(lastWeekUsed, wi);
                      roomsLeft.splice(i, 1);
                      continue;
                    } else {
                      console.warn(`⚠️ First user ${firstUser.uid} would exceed capacity for "${room.roomName}" (${need}h)`);
                      break; // Exit the loop if first user can't handle more
                    }
                  } else {
                    roomsLeft.splice(i, 1);
                  }
                }
              } else {
                console.log(`❌ First user ${firstUser.uid} cannot handle ALL remaining work (${firstUser.free.toFixed(1)}h free < ${totalRemainingHours.toFixed(1)}h needed). Will distribute across multiple users.`);
              }
            }
            
            // If still have remaining rooms, distribute across multiple users
          if (roomsLeft.length > 0) {
              console.log(`Distributing ${roomsLeft.length} remaining rooms across multiple users for "${taskTitle}"`);
            
            for (let i = 0; i < roomsLeft.length; ) {
              const room = roomsLeft[i];
              const need = room.estimatedHours || 0;
              
              if (need > 0) {
                // Find the best user who can fit this room (complete or partial)
                // Enforce single owner per room across users: if already assigned earlier, stick to that user
                const priorOwner = segments.value.find(s =>
                  s.taskId === task.id && !(s as any)._isReviewTask &&
                  ((room.roomId && s.roomId === room.roomId) || (!room.roomId && s.roomName === room.roomName))
                )?.userId;

                let bestUser = null as null | { uid: number; free: number; skillScore: number; isManager: boolean };
                if (priorOwner != null) {
                  bestUser = availableUsers.find(u => u.uid === priorOwner) || null;
                } else {
                  bestUser = availableUsers.find(u => u.free >= need) || availableUsers.find(u => u.free > 0) || null;
                }
                
                if (bestUser) {
                  if (bestUser.free >= need) {
                    // Complete assignment - double check capacity
                    const currentUsed = usedHours(bestUser.uid, wi);
                    const userCapacity = capacity(bestUser.uid, wi);
                    if (currentUsed + need <= userCapacity) {
                      console.log(`Assigning "${taskTitle}" room "${room.roomName}" (${need.toFixed(1)}h) to user ${bestUser.uid} at week ${wi} - complete assignment`);
                      
                segments.value.push({
                  taskId: task.id,
                  title: taskTitle,
                  roomId: room.roomId,
                  roomName: room.roomName,
                  weekIndex: wi,
                        userId: bestUser.uid,
                  hours: need,
                });
                      bestUser.free -= need;
                      freeByUser.set(bestUser.uid, bestUser.free);
                lastWeekUsed = Math.max(lastWeekUsed, wi);
                roomsLeft.splice(i, 1);
                continue;
                    } else {
                      console.warn(`⚠️ Cannot assign "${room.roomName}" (${need}h) to user ${bestUser.uid}: would exceed capacity (${currentUsed + need}h > ${userCapacity}h)`);
                    }
                  } else {
                    // Partial assignment - split across weeks for this user
                    const currentUsed = usedHours(bestUser.uid, wi);
                    const userCapacity = capacity(bestUser.uid, wi);
                    const assignableHours = Math.min(bestUser.free, userCapacity - currentUsed);
                    
                    if (assignableHours > 0) {
                      const partNumber = (room.splitPart || 0) + 1;
                      console.log(`Splitting "${taskTitle}" room "${room.roomName}" (${need.toFixed(1)}h) across weeks for user ${bestUser.uid}`);
                      console.log(`  Week ${wi}: ${assignableHours.toFixed(1)}h (Part ${partNumber}), Remaining: ${(need - assignableHours).toFixed(1)}h`);
                      
                      segments.value.push({
                        taskId: task.id,
                        title: taskTitle,
                        roomId: room.roomId,
                        roomName: `${room.roomName} (Week ${wi + 1} - Part ${partNumber})`,
                        weekIndex: wi,
                        userId: bestUser.uid,
                        hours: assignableHours,
                      });
                      bestUser.free -= assignableHours;
                      freeByUser.set(bestUser.uid, bestUser.free);
                      lastWeekUsed = Math.max(lastWeekUsed, wi);
                      
                      // Update room with remaining hours for next week
                      const remainingHours = need - assignableHours;
                      room.estimatedHours = remainingHours;
                      room.splitPart = partNumber;
                      
                      // Remove this user from available list if they're at capacity
                      if (bestUser.free <= 0) {
                        const userIndex = availableUsers.findIndex(u => u.uid === bestUser.uid);
                        if (userIndex >= 0) {
                          availableUsers.splice(userIndex, 1);
                        }
                      }
                      
                      // Don't remove room from list, will be processed in next week
                      continue;
                    } else {
                      console.warn(`⚠️ User ${bestUser.uid} has no capacity for partial assignment of "${room.roomName}"`);
                    }
                  }
                }
              }
              i++;
            }
            }
          }


          // 3) If nothing more assigned this week, move to next week
          if (roomsLeft.length === beforeCount) {
          console.log(`No progress made for "${taskTitle}" at week ${wi}, moving to week ${wi + 1}`);
            wi++;
          }
        
        // Special debugging for CAD & Design Edits
        if (taskTitle === 'CAD & Design Edits') {
          console.log(`CAD & Design Edits: Week ${wi}, ${roomsLeft.length} rooms left, ${segments.value.filter(s => s.title === 'CAD & Design Edits').length} segments created so far`);
          }
        }
      }

      // After all assignments, allocate manager reviews and then update review task weeks
      allocateManagerReviews(taskList);
      updateReviewTaskWeeks(taskList, lastWeekUsed);
      
      console.log(`scheduleRoomsForTasks completed for "${taskList[0]?.title || 'unknown'}", created ${segments.value.length} total segments`);
      return lastWeekUsed;
    };

    // Serial phase flow in required order
    const PHASE_FLOW: { 
      key: Phase; 
      breakAfter?: number; 
      isOptional?: boolean;
      constructionOnly?: boolean;
    }[] = [
      { key: 'Measuring consult', isOptional: true },
      { key: '2D layouts', isOptional: true },
      { key: 'Inspiration Board', breakAfter: 1 },
      { key: 'CAD & Design' }, // Review tasks now handled by new review system in scheduleRoomsForTasks
      { key: 'Product Links' },
      { key: 'Client Design Meeting', breakAfter: 2 },
      { key: 'CAD & Design Edits', breakAfter: 1 },
      { key: 'Elevations and Drawing Schedule' },
      { key: 'Kick off Meeting', isOptional: true },
      { key: 'Electrical Walk through', isOptional: true },
      { key: 'Elevation edits' },
      { key: 'Slab shopping', isOptional: true },
      { key: 'Mid Project Construction check in', isOptional: true },
      { key: 'Paint and Grout walk through', isOptional: true },
      { key: 'Project Close out', isOptional: true },
    ];

    const schedulePhaseSerial = (phase: Phase, startWeek: number, teamUsers: number[], phaseConfig?: { isOptional?: boolean; constructionOnly?: boolean }) => {
      const phaseTasks = tasks.value.filter(t => getPhaseFromTitle(t.title) === phase);
      
      console.log(`\n=== Processing Phase: ${phase} ===`);
      console.log(`Found ${phaseTasks.length} tasks for this phase`);
      phaseTasks.forEach(task => {
        console.log(`  - "${task.title}" (${task.estimatedTime}h)`);
      });
      
      // For optional tasks, only schedule if they exist in the task list
      if (phaseConfig?.isOptional && phaseTasks.length === 0) {
        console.log(`Skipping optional phase ${phase} - no tasks found`);
        return startWeek - 1; // Skip this phase entirely
      }
      
      // For construction-only tasks, check if any rooms are construction service
      if (phaseConfig?.constructionOnly) {
        console.log(`Checking construction-only phase: ${phase}`);
        const hasConstructionRooms = phaseTasks.some(task => 
          task.roomTasks.some(room => 
            room.roomType?.toLowerCase().includes('construction') || 
            room.roomName?.toLowerCase().includes('construction')
          )
        );
        console.log(`Has construction rooms: ${hasConstructionRooms}`);
        if (!hasConstructionRooms) {
          console.log(`Skipping construction-only phase ${phase} - no construction rooms found`);
          return startWeek - 1; // Skip if no construction rooms
        }
      }
      
      if (phaseTasks.length === 0) {
        ensureWeekExists(startWeek);
        segments.value.push({ taskId: null, title: phase, weekIndex: startWeek, userId: 0, hours: 0 });
        return startWeek;
      }
      
      // Always show all tasks, but assign to unassigned if no skills match
      // This ensures all tasks are visible in the grid
      
      // Guard: if existing segments already placed CAD & Design Edits wrongly, move them to >= startWeek
      if (phase === 'CAD & Design Edits') {
        let maxMovedTo = startWeek;
        segments.value = segments.value.map(s => {
          if (phaseOfSegment(s) === 'CAD & Design Edits' && s.weekIndex < startWeek) {
            maxMovedTo = Math.max(maxMovedTo, startWeek);
            return { ...s, weekIndex: startWeek };
          }
          return s;
        });
      }
      console.log(`Calling scheduleRoomsForTasks for "${phase}" with ${phaseTasks.length} tasks starting at week ${startWeek}`);
      const last = scheduleRoomsForTasks(phaseTasks, startWeek, teamUsers, false);
      console.log(`scheduleRoomsForTasks for "${phase}" returned week ${last}`);
      return Math.max(last, startWeek);
    };

    const fetchTeams = async () => {
      try {
        loadingTeams.value = true;
        const startDate = projectStartDate.value.toISOString().split('T')[0];
        const response = await api.get('/api/v1/teams', {
          params: {
            startDate: startDate
          }
        });
        teams.value = response.data || [];
      } catch (error) {
        console.error('Error fetching teams:', error);
        teams.value = [];
      } finally {
        loadingTeams.value = false;
      }
    };

    const fetchTeamDetails = async (teamId: number) => {
      try {
        loadingTeam.value = true;
        const startDate = projectStartDate.value.toISOString().split('T')[0];
        const response = await api.get(`/api/v1/teams/${teamId}`, {
          params: {
            startDate: startDate
          }
        });
        selectedTeam.value = response.data;
        
        // Convert team data to hierarchy format
        if (selectedTeam.value) {
          hierarchy.value = {
            manager: {
              id: selectedTeam.value.manager.id,
              name: selectedTeam.value.manager.name,
              email: selectedTeam.value.manager.email,
              workingHours: selectedTeam.value.manager.hoursReport?.workingHours || 25,
              roleId: 1,
              roleName: 'Manager',
              billableHoursPercentage: 100,
              skills: selectedTeam.value.manager.skills || [],
              hoursReport: selectedTeam.value.manager.hoursReport
            },
            team: selectedTeam.value.members.map((member: any) => ({
              user: {
                id: member.id,
                name: member.name,
                email: member.email,
                workingHours: member.hoursReport?.workingHours || 25,
                roleId: 2,
                roleName: 'Member',
                billableHoursPercentage: 100,
                skills: member.skills || [],
                hoursReport: member.hoursReport
              },
              reports: []
            }))
          };
        }
      } catch (error) {
        console.error('Error fetching team details:', error);
        selectedTeam.value = null;
        hierarchy.value = null;
      } finally {
        loadingTeam.value = false;
      }
    };

    const onProjectStartDateChange = async () => {
      console.log('Project start date changed to:', projectStartDate.value);
      await regenerateWeeks();
    };

    const onProjectStartWeekChange = async () => {
      console.log('Project start week changed to:', projectStartWeek.value);
      await regenerateWeeks();
    };

    const regenerateWeeks = async () => {
      console.log('Regenerating weeks from project start date:', projectStartDate.value);
      const startDate = new Date(projectStartDate.value);
      const numWeeks = Math.max(20, weeks.value.length); // Keep at least 20 weeks
      buildWeeks(startDate, numWeeks);
      
      // Refetch teams with new start date
      await fetchTeams();
      
      // Clear existing segments and re-run auto-assignment if team is selected
      if (selectedTeamId.value && hierarchy.value) {
        segments.value = [];
        autoAssign();
      }
    };

    const onTeamChange = async () => {
      console.log('Team change triggered, selectedTeamId:', selectedTeamId.value);
      if (selectedTeamId.value) {
        await fetchTeamDetails(selectedTeamId.value);
        console.log('Team loaded, flatTeam members:', flatTeam.value.map(m => ({
          id: m.user.id,
          name: m.user.name,
          role: m.user.roleName
        })));
        console.log('About to run autoAssign...');
        // Re-run auto-assignment with new team
        if (hierarchy.value) {
          autoAssign();
          console.log('AutoAssign completed, grid should be updated...');
        }
      } else {
        selectedTeam.value = null;
        hierarchy.value = null;
        segments.value = [];
        console.log('Team cleared, segments reset');
      }
    };

    const fetchProjectAndTasks = async () => {
      if (!projectId) return;
      const [projRes, tasksRes] = await Promise.all([
        api.get(`/api/v1/projects/${projectId}`),
        api.get(`/api/v1/projects/${projectId}/tasks`),
      ]);

      project.value = projRes.data;
      taskGeneratedIntelligently.value = !!projRes.data?.intelligentlyAssigned;
      tasks.value = (tasksRes.data || []).map((t: any) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        status: t.status,
        priority: t.priority,
        label: t.label,
        startDate: t.startDate || null,
        dueDate: t.dueDate || null,
        estimatedTime: t.estimatedTime || 0,
        sprint: t.sprint,
        storyPoints: t.storyPoints,
        spentTime: t.spentTime || 0,
        taskType: t.taskType,
        assignedToUserId: t.assignedToUserId ?? null,
        roomTasks: (t.roomTasks || []).map((r: any) => ({
          id: r.id,
          roomId: r.roomId,
          roomType: r.roomType,
          roomName: r.roomName,
          estimatedHours: r.estimatedHours,
          startDate: r.startDate || t.startDate || null,
          dueDate: r.dueDate || t.dueDate || null,
          spentTime: r.spentTime || 0,
        })),
      }));

      // If already intelligently assigned, auto-select team from project and map tasks as-is
      if (taskGeneratedIntelligently.value) {
        const projTeam = projRes.data?.team;
        if (projTeam?.id) {
          selectedTeamId.value = projTeam.id;
          setHierarchyFromProjectTeam(projTeam);
        }
        mapExistingTasksAsIs();
      }

      // Build weeks range based on tasks
      const allDates: Date[] = [];
      tasks.value.forEach(task => {
        if (task.startDate) allDates.push(new Date(task.startDate));
        if (task.dueDate) allDates.push(new Date(task.dueDate));
        task.roomTasks.forEach(rt => {
          if (rt.startDate) allDates.push(new Date(rt.startDate));
          if (rt.dueDate) allDates.push(new Date(rt.dueDate));
        });
      });

      const minDate = allDates.length ? new Date(Math.min(...allDates.map(d => d.getTime()))) : new Date();
      const maxDate = allDates.length ? new Date(Math.max(...allDates.map(d => d.getTime()))) : new Date();
      const diffDays = Math.ceil(Math.abs(maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
      const numWeeks = Math.max(16, Math.ceil(diffDays / 7)); // Ensure at least 16 weeks
      console.log(`Initial week generation: creating ${numWeeks} weeks for ${diffDays} days`);
      buildWeeks(minDate, numWeeks);

      // If tasks were already generated intelligently, load the team from project and map existing tasks as-is
      if (taskGeneratedIntelligently.value) {
        if (projRes.data?.team) {
          setHierarchyFromProjectTeam(projRes.data.team);
        }
        mapExistingTasksAsIs();
      }
    };

    const ensureWeeksCapacity = (neededExtraWeeks: number) => {
      if (neededExtraWeeks <= 0) return;
      console.log(`ensureWeeksCapacity called: adding ${neededExtraWeeks} weeks, current count: ${weeks.value.length}`);
      
      if (weeks.value.length === 0) {
        // If no weeks exist, create from project start date
        const startDate = new Date(projectStartDate.value);
        buildWeeks(startDate, neededExtraWeeks);
        return;
      }
      
      const last = weeks.value[weeks.value.length - 1];
      for (let i = 0; i < neededExtraWeeks; i++) {
        const ws = new Date(last.end);
        ws.setDate(ws.getDate() + 1 + i * 7);
        ws.setHours(0, 0, 0, 0);
        const we = new Date(ws);
        we.setDate(we.getDate() + 6);
        weeks.value.push({ start: ws, end: we });
        console.log(`Added week ${weeks.value.length - 1}: ${ws.toDateString()} to ${we.toDateString()}`);
      }
      console.log(`ensureWeeksCapacity completed: now have ${weeks.value.length} weeks`);
    };

    const ensureWeekExists = (weekIndex: number) => {
      if (weekIndex < weeks.value.length) return;
      
      const neededWeeks = weekIndex - weeks.value.length + 1;
      console.log(`Week ${weekIndex} doesn't exist, adding ${neededWeeks} more weeks`);
      ensureWeeksCapacity(neededWeeks);
    };

    const getWeekIndexForDate = (dateStr?: string | null): number => {
      if (!dateStr) return 0;
      const d = new Date(dateStr);
      d.setHours(0, 0, 0, 0);
      let idx = weeks.value.findIndex(w => d.getTime() >= w.start.getTime() && d.getTime() <= w.end.getTime());
      if (idx === -1) {
        // If outside current range, extend weeks to include
        if (weeks.value.length === 0) {
          buildWeeks(d, 16);
          idx = 0;
        } else if (d.getTime() < weeks.value[0].start.getTime()) {
          // Prepend weeks until covers
          const first = weeks.value[0].start;
          const diffDays = Math.ceil((first.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
          const addWeeks = Math.ceil(diffDays / 7) + 1;
          // Rebuild from earlier date
          buildWeeks(new Date(d), Math.max(weeks.value.length + addWeeks, 16));
          idx = weeks.value.findIndex(w => d.getTime() >= w.start.getTime() && d.getTime() <= w.end.getTime());
        } else {
          // Append weeks
          const last = weeks.value[weeks.value.length - 1].end;
          const diffDays = Math.ceil((d.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
          const addWeeks = Math.ceil(diffDays / 7) + 1;
          ensureWeeksCapacity(addWeeks);
          idx = weeks.value.findIndex(w => d.getTime() >= w.start.getTime() && d.getTime() <= w.end.getTime());
        }
      }
      return Math.max(0, idx);
    };

    const setHierarchyFromProjectTeam = (projTeam: any) => {
      if (!projTeam) return;
      try {
        // Keep selectedTeamId null to avoid unintended auto-assign re-runs on week regen
        selectedTeam.value = projTeam;
        hierarchy.value = {
          manager: {
            id: projTeam.manager?.id,
            name: projTeam.manager?.name,
            email: projTeam.manager?.email,
            workingHours: projTeam.manager?.hoursReport?.workingHours || 25,
            roleId: 1,
            roleName: 'Manager',
            billableHoursPercentage: 100,
            skills: projTeam.manager?.skills || [],
            hoursReport: projTeam.manager?.hoursReport
          },
          team: (projTeam.members || []).map((member: any) => ({
            user: {
              id: member.id,
              name: member.name,
              email: member.email,
              workingHours: member.hoursReport?.workingHours || 25,
              roleId: 2,
              roleName: 'Member',
              billableHoursPercentage: 100,
              skills: member.skills || [],
              hoursReport: member.hoursReport
            },
            reports: []
          }))
        };
      } catch (e) {
        console.error('Failed to set hierarchy from project team', e);
        selectedTeam.value = null;
        hierarchy.value = null;
      }
    };

    const mapExistingTasksAsIs = () => {
      console.log('Mapping existing tasks as-is from API with taskGeneratedIntelligently=true');
      segments.value = [];
      tasks.value.forEach(task => {
        const assigneeId = task.assignedToUserId ?? 0;
        if (task.roomTasks && task.roomTasks.length > 0) {
          task.roomTasks.forEach(rt => {
            const wi = getWeekIndexForDate(rt.startDate || task.startDate);
            ensureWeekExists(wi);
            const hours = rt.estimatedHours || 0;
            if (hours > 0) {
              segments.value.push({
                taskId: task.id,
                title: task.title,
                roomId: rt.roomId,
                roomName: rt.roomName,
                weekIndex: wi,
                userId: assigneeId,
                hours: hours,
              });
            }
          });
        } else {
          // Fallback: map whole task into its start week
          const wi = getWeekIndexForDate(task.startDate);
          ensureWeekExists(wi);
          const hours = task.estimatedTime || 0;
          if (hours > 0) {
            segments.value.push({
              taskId: task.id,
              title: task.title,
              roomId: '',
              roomName: task.title,
              weekIndex: wi,
              userId: assigneeId,
              hours: hours,
            });
          }
        }
      });
    };
    const autoAssign = () => {
      if (!hierarchy.value) return;
      isAssigning.value = true;
      segments.value = [];

      console.log('=== ALL AVAILABLE TASKS ===');
      tasks.value.forEach(task => {
        console.log(`Task: "${task.title}" -> Detected Phase: ${getPhaseFromTitle(task.title)}`);
      });
      console.log('========================');
      
      // Ensure we have enough weeks for the entire project timeline
      const maxNeededWeeks = 20; // Based on the phases we have
      if (weeks.value.length < maxNeededWeeks) {
        console.log(`Ensuring we have at least ${maxNeededWeeks} weeks (currently have ${weeks.value.length})`);
        ensureWeeksCapacity(maxNeededWeeks - weeks.value.length);
      }
      
      let phaseCount = 0;
      const totalPhases = PHASE_FLOW.length;

      // Team users excluding Unassigned (0) - but unassigned tasks will still be shown in grid
      const teamUsers: number[] = flatTeam.value.map(m => m.user.id).filter(id => id !== 0);

      // Start at project start week, strictly serial phases
      let currentWeek = projectStartWeek.value;
      let lastClientMeetingEndWeek: number | null = null;
      for (const step of PHASE_FLOW) {
        phaseCount++;
        console.log(`\n[${phaseCount}/${totalPhases}] === Processing Phase: ${step.key} ===`);
        
        // Ensure CAD & Design Edits cannot start before Client Design Meeting + 2-week client review
        if (step.key === 'CAD & Design Edits' && lastClientMeetingEndWeek !== null) {
          const requiredWeek = lastClientMeetingEndWeek + 1 + 2;
          currentWeek = Math.max(currentWeek, requiredWeek);
          console.log(`CAD & Design Edits: Client meeting ended at week ${lastClientMeetingEndWeek}, starting at week ${currentWeek}`);
        }

        const phaseTasks = tasks.value.filter(t => getPhaseFromTitle(t.title) === step.key);
        console.log(`Found ${phaseTasks.length} tasks for this phase`);
        if (phaseTasks.length > 0) {
          console.log(`  - "${phaseTasks[0].title}" (${phaseTasks[0].estimatedTime}h)`);
        }

        const lastWeek = schedulePhaseSerial(step.key, currentWeek, teamUsers, {
          isOptional: step.isOptional,
          constructionOnly: step.constructionOnly
        });

        // Only advance week if the phase was actually scheduled
        if (lastWeek >= currentWeek) {
          // OLD REVIEW SYSTEM DISABLED - New review system handles this in scheduleRoomsForTasks
          // if (step.insertManagerReviewAfter) {
          //   const reviewWeek = lastWeek + 1;
          //   if (reviewWeek >= weeks.value.length) ensureWeeksCapacity(1);
          //   const managerId = hierarchy.value?.manager.id || 0;
          //   segments.value.push({
          //     taskId: null,
          //     title: 'CAD & Design Review',
          //     weekIndex: reviewWeek,
          //     userId: managerId,
          //     hours: 0,
          //   });
          //   currentWeek = reviewWeek + 1;
          // } else {
          currentWeek = lastWeek + 1;
          // }

        // Client review breaks
        if (step.breakAfter && step.breakAfter > 0) {
          currentWeek += step.breakAfter; // leave empty weeks for client review
        }

        if (step.key === 'Client Design Meeting') {
          lastClientMeetingEndWeek = lastWeek;
        }
        }
        // If phase was skipped (lastWeek < currentWeek), don't advance currentWeek
      }

      // Final enforcement: ensure all CAD & Design Edits start after Client Design Meeting + 2-week review
      const meetingWeeks = segments.value
        .filter(s => phaseOfSegment(s) === 'Client Design Meeting')
        .map(s => s.weekIndex);
      if (meetingWeeks.length > 0) {
        const lastMeetingWeek = Math.max(...meetingWeeks);
        const minEditsWeek = lastMeetingWeek + 1 + 2;
        console.log(`Client Design Meeting ended at week ${lastMeetingWeek}, CAD & Design Edits can start at week ${minEditsWeek}`);
        segments.value = segments.value.map(s => {
          if (phaseOfSegment(s) === 'CAD & Design Edits' && s.weekIndex < minEditsWeek) {
            console.log(`Moving CAD & Design Edits from week ${s.weekIndex} to week ${minEditsWeek}`);
            return { ...s, weekIndex: minEditsWeek };
          }
          return s;
        });
      } else {
        console.log('No Client Design Meeting tasks found, CAD & Design Edits can start immediately');
      }

      // Final check: ensure we have enough weeks for all segments
      const maxWeekUsed = Math.max(...segments.value.map(s => s.weekIndex), 0);
      if (maxWeekUsed >= weeks.value.length) {
        console.log(`Final check: max week used is ${maxWeekUsed}, but we only have ${weeks.value.length} weeks. Adding more...`);
        ensureWeeksCapacity(maxWeekUsed - weeks.value.length + 1);
      }

      isAssigning.value = false;
      console.log(`AutoAssign completed. Total segments created: ${segments.value.length}`);
      console.log(`Final week count: ${weeks.value.length} weeks`);
      console.log('Available weeks:', weeks.value.map((w, i) => `Week ${i}: ${w.start.toDateString()}`));
      console.log('All segments:', segments.value.map(s => ({
        title: s.title,
        week: s.weekIndex,
        user: s.userId,
        hours: s.hours,
        room: s.roomName
      })));
      console.log('CAD & Design Edits segments:', segments.value.filter(s => s.title === 'CAD & Design Edits').map(s => ({
        title: s.title,
        week: s.weekIndex,
        user: s.userId,
        hours: s.hours,
        room: s.roomName
      })));
      console.log('Available team members:', flatTeam.value.map(m => ({
        id: m.user.id,
        name: m.user.name,
        role: m.user.roleName
      })));
      
      // Debug: Check for cross-owner room conflicts
      logCrossOwnerRooms();
    };

    const segmentModal = ref(false);
    const segmentDraft = ref<Segment>({ taskId: null, title: '', weekIndex: 0, userId: 0, hours: 0 });
    const editingIndex = ref<number | null>(null);
    const editSegment = (seg: Segment) => {
      editingIndex.value = segments.value.indexOf(seg);
      segmentDraft.value = { ...seg };
      segmentModal.value = true;
    };
    const applySegmentEdit = () => {
      if (editingIndex.value === null) return;
      // capacity guard
      const weekUsedExceptThis = segments.value
        .filter((s, idx) => idx !== editingIndex.value && s.userId === segmentDraft.value.userId && s.weekIndex === segmentDraft.value.weekIndex)
        .reduce((sum, s) => sum + s.hours, 0);
      if (weekUsedExceptThis + (segmentDraft.value.hours || 0) > capacity(segmentDraft.value.userId, segmentDraft.value.weekIndex)) {
        alert('Exceeds weekly capacity for the selected user.');
        return;
      }
      // Enforce single-user-per-room across all weeks
      if (segmentDraft.value.roomId) {
        const currentUser = segmentDraft.value.userId;
        segments.value = segments.value.map((s, idx) => {
          if (s.taskId === segmentDraft.value.taskId && s.roomId === segmentDraft.value.roomId) {
            return { ...s, userId: currentUser };
          }
          return s;
        });
      }
      segments.value[editingIndex.value] = { ...segmentDraft.value };
      segmentModal.value = false;
      editingIndex.value = null;
    };

    const groupModal = ref(false);
    const groupDraft = ref<GroupedSegment>({ taskId: null, title: '', weekIndex: 0, userId: 0, hours: 0, rooms: [] });
    const openGroupInfo = (grp: GroupedSegment) => {
      groupDraft.value = { ...grp, rooms: grp.rooms.map(r => ({ ...r })) };
      groupModal.value = true;
    };

    // Track original group identity for reassignment cleanup
    let _editOriginalUserId = 0;
    let _editOriginalWeekIndex = 0;
    let _editOriginalTitle = '';
    let _isEditingFromTile = false;

    const openEditFromTile = (payload: { taskId: number | null; userId: number; weekIndex: number; title: string; hours: number; rooms: { roomId?: string; roomName?: string; hours: number }[] }) => {
      // initialize edit modal with the group's data
      segmentModal.value = true;
      editTitle.value = payload.title;
      editUserId.value = payload.userId;
      editWeekIndex.value = payload.weekIndex;
      editTaskId.value = payload.taskId;
      _editOriginalUserId = payload.userId;
      _editOriginalWeekIndex = payload.weekIndex;
      _editOriginalTitle = payload.title || '';
      _isEditingFromTile = true;
      editRooms.value = payload.rooms.map(r => ({ roomId: r.roomId, roomName: r.roomName || 'Room', hours: r.hours || 0 }));
    };

    const createAtCell = (userId: number, weekIndex: number) => {
      segmentModal.value = true;
      editTitle.value = '';
      editUserId.value = userId;
      editWeekIndex.value = weekIndex;
      editTaskId.value = null;
      _editOriginalUserId = userId;
      _editOriginalWeekIndex = weekIndex;
      _editOriginalTitle = '';
      _isEditingFromTile = false;
      editRooms.value = [{ roomName: 'Room', hours: 0 }];
    };

    // Group editor state
    const editTitle = ref<string>('');
    const editUserId = ref<number>(0);
    const editWeekIndex = ref<number>(0);
    const editTaskId = ref<number | null>(null);
    const editRooms = ref<{ roomId?: string; roomName?: string; hours: number }[]>([]);
    const splittingIndex = ref<number | null>(null);
    const splitHours = ref<number>(0);
    const splitWeekIndex = ref<number>(0);
    const splitUserId = ref<number>(0);
    const splitNewTask = ref<boolean>(false);

    const addRoom = () => {
      editRooms.value.push({ roomName: '', hours: 0 });
    };
    const removeRoom = (idx: number) => {
      editRooms.value.splice(idx, 1);
    };
    const startSplit = (idx: number) => {
      splittingIndex.value = idx;
      splitHours.value = 0;
      splitWeekIndex.value = editWeekIndex.value;
      splitUserId.value = editUserId.value;
      splitNewTask.value = false;
    };
    const cancelSplit = () => {
      splittingIndex.value = null;
    };
    const applySplit = (idx: number) => {
      try {
      const room = editRooms.value[idx];
      if (!room) return;
      const requested = Math.max(0, splitHours.value || 0);
      const moveEntire = requested <= 0; // allow moving without entering hours
      if (!moveEntire && requested > (room.hours || 0)) return;
      // Reduce original (or zero it if moving the entire room)
      room.hours = moveEntire ? 0 : Math.max(0, (room.hours || 0) - requested);

      // Decide target task for the split segment
      let targetTaskId: number | null = splitNewTask.value ? null : (editTaskId.value as number | null);
      let targetTitle: string = editTitle.value;

      if (!splitNewTask.value) {
        // Try to find an existing segment in the target week/user with the same PHASE
        const originalPhase = editTaskId.value
          ? (() => { const t = tasks.value.find(tt => tt.id === editTaskId.value); return t ? getPhaseFromTitle(t.title) : getPhaseFromTitle(editTitle.value); })()
          : getPhaseFromTitle(editTitle.value);

        const candidates = segments.value.filter(s => s.userId === splitUserId.value && s.weekIndex === splitWeekIndex.value);
        for (const s of candidates) {
          const tt = tasks.value.find(t => t.id === s.taskId);
          const cat = tt ? getPhaseFromTitle(tt.title) : getPhaseFromTitle(s.title);
          if (cat === originalPhase) {
            targetTaskId = (s.taskId as number | null) ?? null;
            targetTitle = tt?.title || s.title;
            break;
          }
        }
      }

      // Reassign the ENTIRE room across all weeks to the new user starting from the target week
      reassignEntireRoomForTask({
        taskId: targetTaskId ?? null,
        taskTitle: targetTitle,
        roomId: room.roomId,
        roomName: room.roomName,
        newUserId: splitUserId.value,
        anchorWeek: splitWeekIndex.value,
        // If moving entire room (no hours entered), do not add extra hours on top of existing ones
        additionalHours: moveEntire ? 0 : requested
      });
        
        // For manual split moves: allow the move but warn if conflicts exist
        const conflicts = findRoomOwnerConflicts(segments.value);
        if (conflicts.length > 0) {
          alert(conflicts[0]); // Show first conflict; move still proceeds
          console.warn('Room owner conflicts detected:', conflicts);
        }
        
      // If user chose new task, also create a separate grouped draft for consistency visually after save
      // Leave immediate UI as-is; re-run grouping when modal closes
      splittingIndex.value = null;
      } catch (error) {
        alert((error as Error).message);
        // Optionally revert changes here
      }
    };

    const applyGroupEdit = () => {
      try {
      if (editTaskId.value === null) {
        // New task creation: just append segments from rooms
        const currentTitle = editTitle.value || 'Task';
        const originalTitle = _editOriginalTitle || currentTitle;
        if (_isEditingFromTile) {
          // Remove previous placement from original cell when moving to a new user/date
          segments.value = segments.value.filter(s => !(
            s.taskId === null &&
            s.userId === _editOriginalUserId &&
            s.weekIndex === _editOriginalWeekIndex &&
            s.title === originalTitle
          ));
        } else {
          // Replace any existing unsaved 'new task' segments for the same user/week/title (same-cell reapply)
          segments.value = segments.value.filter(s => !(
            s.taskId === null &&
            s.userId === editUserId.value &&
            s.weekIndex === editWeekIndex.value &&
            s.title === currentTitle
          ));
        }
        editRooms.value.forEach(r => {
          if (!r || (r.hours || 0) <= 0) return;
          segments.value.push({
            taskId: null,
            title: currentTitle,
              roomId: r.roomId ?? '',
            roomName: r.roomName || 'Room',
            weekIndex: editWeekIndex.value,
            userId: editUserId.value,
            hours: r.hours || 0,
          });
        });
      } else {
        // Remove the original group's segments (taskId, original user, original week)
        segments.value = segments.value.filter(s => !(s.taskId === editTaskId.value && s.userId === _editOriginalUserId && s.weekIndex === _editOriginalWeekIndex));
        // For each room in the edit, reassign the ENTIRE room across weeks to the new user
        editRooms.value.forEach(r => {
          if (!r || (r.hours || 0) <= 0) return;
          reassignEntireRoomForTask({
            taskId: editTaskId.value,
            taskTitle: editTitle.value,
            roomId: r.roomId,
            roomName: r.roomName,
            newUserId: editUserId.value,
            anchorWeek: editWeekIndex.value,
            additionalHours: r.hours || 0,
          });
        });
      }
        
        // For manual group edit moves: allow but warn if conflicts exist
        const conflicts = findRoomOwnerConflicts(segments.value);
        if (conflicts.length > 0) {
          alert(conflicts[0]); // warn, do not block
          console.warn('Room owner conflicts detected:', conflicts);
        }
      segmentModal.value = false;
      } catch (error) {
        alert((error as Error).message);
        // Optionally revert changes here
      }
    };

    const save = async () => {
      if (!projectId) return;
      
      // Enforce single owner per room before saving
      try {
        ensureSingleOwnerPerRoom(segments.value);
      } catch (error) {
        alert(`Cannot save: ${(error as Error).message}`);
        isSaving.value = false;
        return;
      }
      
      isSaving.value = true;

      // Create new tasks per (original taskId, userId, weekIndex), preserving subtasks structure by grouping rooms under that task
      type GroupKey = string;
      const groups = new Map<GroupKey, { task: APITask | undefined; userId: number; weekIndex: number; items: Segment[] }>();
      segments.value.forEach(s => {
        const t = tasks.value.find(tk => tk.id === s.taskId);
        const key = `${s.taskId || 'new'}|${s.userId}|${s.weekIndex}`;
        if (!groups.has(key)) {
          groups.set(key, { task: t, userId: s.userId, weekIndex: s.weekIndex, items: [] });
        }
        groups.get(key)!.items.push(s);
      });
      

      const newTasksPayload = Array.from(groups.values()).map(g => {
        const orig = g.task;
        const week = weeks.value[g.weekIndex];
        return {
          ...(taskGeneratedIntelligently.value && orig?.id ? { id: orig.id } : {}),
          title: orig?.title || (g.items[0]?.title || 'Task'),
          summary: orig?.description || '',
          description: orig?.description || '',
          taskType: 'Task',
          status: 'To do',
          priority: orig?.priority || 'Medium',
          label: orig?.label || '',
          startDate: week.start.toISOString().split('T')[0],
          dueDate: week.end.toISOString().split('T')[0],
          projectId: parseInt(projectId, 10),
          assignedToUserId: g.userId === 0 ? null : g.userId,
          reportedByUserId: 0,
          parentTaskId: 0,
          estimatedTime: g.items.reduce((sum, it) => sum + it.hours, 0),
          sprint: orig?.sprint || '1',
          storyPoints: orig?.storyPoints || 0,
          spentTime: 0,
          roomTasks: g.items.map(it => ({
            id: null,
            roomId: it.roomId || '',
            roomType: '',
            roomName: it.roomName || '',
            estimatedHours: it.hours,
            spentTime: 0,
            startDate: week.start.toISOString().split('T')[0],
            dueDate: week.end.toISOString().split('T')[0],
          })),
        };
      });

      const payload = {
        projectId: parseInt(projectId, 10),
        managerId: hierarchy.value?.manager.id || null,
        teamId: selectedTeamId.value || null,
        intelligentlyAssigned: true,
        tasks: newTasksPayload,
      } as any;

      try {
        const res = await api.put('/api/v1/tasks/bulk', payload);
        if (res.status === 200) {
          alert('Assignments saved successfully');
          router.back();
        } else {
          throw new Error(res.data?.message || 'Failed to save');
        }
      } catch (e) {
        console.error(e);
        alert('Failed to save assignments');
      } finally {
        isSaving.value = false;
      }
    };

    onMounted(async () => {
      console.log('Component mounted, starting initialization...');
      try {
        await Promise.all([
          fetchTeams(),
          fetchProjectAndTasks(),
          fetchCreativeDirector()
        ]);
        console.log('Initialization complete, grid should be rendering...');
        // Don't auto-assign until a team is selected
      } finally {
        loading.value = false;
        console.log('Loading set to false, grid should be visible now');
      }
    });

    return {
      loading,
      isAssigning,
      isSaving,
      loadingTeams,
      loadingTeam,
      project,
      weeks,
      flatTeam,
      hierarchy,
      segments,
      columnWidth,
      columnWidthPx,
      uiScale,
      pageCollapsed,
      capacity,
      usedHours,
      segmentsFor,
      toneFor,
      formatWeek,
      goBack,
      incColWidth,
      decColWidth,
      incZoom,
      decZoom,
      autoAssign,
      save,
      segmentModal,
      segmentDraft,
      editSegment,
      applySegmentEdit,
      creativeDirectorData,
      groupedSegmentsFor,
      groupModal,
      groupDraft,
      openGroupInfo,
      openEditFromTile,
      createAtCell,
      // group editor bindings
      editTitle,
      editUserId,
      editWeekIndex,
      editTaskId,
      editRooms,
      splittingIndex,
      splitHours,
      splitWeekIndex,
      splitUserId,
      splitNewTask,
      addRoom,
      removeRoom,
      startSplit,
      cancelSplit,
      applySplit,
      applyGroupEdit,
      // team management
      teams,
      selectedTeamId,
      selectedTeam,
      onTeamChange,
      getUnassignedTasks,
      // project settings
      projectStartWeek,
      projectStartDate,
      projectStartDateFormatted,
      onProjectStartDateChange,
      onProjectStartWeekChange,
      regenerateWeeks,
      getPlannedHours,
      insertWeekAt,
      removeWeekAt,
    };
  }
};
</script>

<style scoped>
.form-input {
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  padding: 0.25rem 0.5rem;
}
.form-select {
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  padding: 0.25rem 0.5rem;
}
</style>


