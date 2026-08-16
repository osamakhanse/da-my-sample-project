<template>
  <div class="panel p-6">
    <!-- Loading overlay -->
    <div v-if="isLoading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <span
        class="animate-[spin_3s_linear_infinite] border-8 border-r-warning border-l-primary border-t-danger border-b-success rounded-full w-14 h-14 inline-block align-middle m-auto"></span>
    </div>

    <!-- Header -->
    <div class="mb-8 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="flex justify-between items-start">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">Monthly Time Spent Overview</h1>
          <p class="text-sm text-gray-500 mt-1">View billable and non-billable time spent by users</p>
        </div>
      </div>
    </div>

    <!-- User and Date Selection -->
    <div class="mb-6 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="flex flex-wrap items-center gap-4">
        <div class="flex-1 min-w-[300px]">
          <label class="text-sm font-medium text-gray-700 mb-2 block">Select Users:</label>
          <VueMultiselect
            v-model="selectedUsers"
            :options="users"
            :custom-label="userLabel"
            placeholder="Select one or more users"
            :searchable="true"
            :internal-search="true"
            :multiple="true"
            :close-on-select="false"
            :clear-on-select="false"
            :preserve-search="true"
            :show-labels="false"
            label="name"
            track-by="id"
          >
            <template v-slot:noResult>
              <div class="text-gray-500 p-2 text-sm">No users found</div>
            </template>
            <template v-slot:selection="{ values }">
              <span class="multiselect__single" v-if="values.length">
                {{ values.length }} user{{ values.length > 1 ? 's' : '' }} selected
              </span>
            </template>
          </VueMultiselect>
        </div>

        <div class="flex items-center gap-4">
          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-gray-600">Month:</label>
            <select v-model="selectedMonth" @change="loadMonthlyData" 
              class="form-select text-sm border border-gray-300 rounded px-3 py-2">
              <option v-for="month in months" :key="month.value" :value="month.value">{{ month.label }}</option>
            </select>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-gray-600">Year:</label>
            <select v-model="selectedYear" @change="loadMonthlyData" 
              class="form-select text-sm border border-gray-300 rounded px-3 py-2">
              <option v-for="year in availableYears" :key="year" :value="year">{{ year }}</option>
            </select>
          </div>

          <button 
            @click="loadMonthlyData" 
            class="btn btn-primary px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            :disabled="selectedUsers.length === 0 || isLoading"
          >
            Load Data
          </button>
        </div>
      </div>
    </div>

    <!-- Content shown when data is loaded -->
    <div v-if="monthlyData && selectedUsers.length > 0">
      <!-- Summary Cards -->
      <div class="mb-6 grid grid-cols-4 gap-4">
        <div class="p-4 bg-blue-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Billable Time</h3>
          <p class="text-2xl font-bold text-blue-600">{{ formatHours(totalBillableMinutes) }}</p>
        </div>
        <div class="p-4 bg-orange-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Non-Billable Time</h3>
          <p class="text-2xl font-bold text-orange-600">{{ formatHours(totalNonBillableMinutes) }}</p>
        </div>
        <div class="p-4 bg-purple-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Grand Total</h3>
          <p class="text-2xl font-bold text-purple-600">{{ formatHours(totalMinutes) }}</p>
        </div>
        <div class="p-4 bg-green-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Users</h3>
          <p class="text-2xl font-bold text-green-600">{{ monthlyData.totalUsers || selectedUsers.length }}</p>
        </div>
      </div>

      <!-- User Details (Collapsible) -->
      <div class="mb-6 bg-white rounded-lg border border-gray-200 shadow-sm">
        <div class="px-6 py-4 border-b border-gray-200">
          <button @click="showUserDetails = !showUserDetails" 
            class="flex items-center justify-between w-full text-left">
            <h3 class="text-lg font-semibold text-gray-800">User Breakdown</h3>
            <svg class="w-5 h-5 transform transition-transform" :class="{ 'rotate-180': showUserDetails }" 
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
            </svg>
          </button>
        </div>

        <div v-if="showUserDetails" class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div v-for="user in monthlyData.users" :key="user.userId" 
              class="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
              <h4 class="font-semibold text-gray-800 mb-3">{{ user.userName }}</h4>
              <div class="space-y-2 text-sm">
                <div class="flex justify-between">
                  <span class="text-gray-600">Billable:</span>
                  <span class="font-medium text-blue-600">{{ formatHours(user.monthBillableMinutes) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Non-Billable:</span>
                  <span class="font-medium text-orange-600">{{ formatHours(user.monthNonBillableMinutes) }}</span>
                </div>
                <div class="flex justify-between pt-2 border-t border-gray-200">
                  <span class="text-gray-800 font-medium">Total:</span>
                  <span class="font-bold text-purple-600">{{ formatHours(user.monthTotalMinutes) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Calendar View -->
      <div class="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <h3 class="text-lg font-semibold text-gray-800">
            {{ getMonthName(selectedMonth) }} {{ selectedYear }} - Time Tracking Calendar
          </h3>
        </div>

        <div class="p-6">
          <!-- Calendar Header (Days of Week) -->
          <div class="grid grid-cols-7 gap-2 mb-2">
            <div v-for="day in daysOfWeek" :key="day" 
              class="text-center font-semibold text-gray-600 text-sm py-2">
              {{ day }}
            </div>
          </div>

          <!-- Calendar Days -->
          <div class="grid grid-cols-7 gap-2">
            <!-- Empty cells for days before month starts -->
            <div v-for="blank in startDayOfMonth" :key="`blank-${blank}`" 
              class="aspect-square min-h-[120px] bg-gray-50 rounded-lg">
            </div>

            <!-- Actual days of the month -->
            <div v-for="day in daysInMonth" :key="day" 
              class="aspect-square min-h-[120px] border-2 rounded-lg p-2 transition-all hover:shadow-lg"
              :class="getDayClasses(day)">
              <div class="flex flex-col h-full">
                <!-- Day Number -->
                <div class="text-right font-bold text-gray-700 mb-1">{{ day }}</div>

                <!-- Time Data -->
                <div v-if="getDayData(day)" class="flex-1 flex flex-col justify-center space-y-1">
                  <div class="text-xs">
                    <div class="flex items-center justify-between bg-blue-100 rounded px-2 py-1">
                      <span class="text-blue-700 font-medium">Billable:</span>
                      <span class="text-blue-900 font-bold">{{ formatHours(getDayData(day)?.billableMinutes || 0) }}</span>
                    </div>
                  </div>
                  <div class="text-xs">
                    <div class="flex items-center justify-between bg-orange-100 rounded px-2 py-1">
                      <span class="text-orange-700 font-medium">Non-Bill:</span>
                      <span class="text-orange-900 font-bold">{{ formatHours(getDayData(day)?.nonBillableMinutes || 0) }}</span>
                    </div>
                  </div>
                  <div class="text-xs mt-1 pt-1 border-t border-gray-300">
                    <div class="flex items-center justify-between bg-purple-100 rounded px-2 py-1">
                      <span class="text-purple-700 font-bold">Total:</span>
                      <span class="text-purple-900 font-bold">{{ formatHours(getDayData(day)?.totalMinutes || 0) }}</span>
                    </div>
                  </div>
                </div>

                <!-- No Data -->
                <div v-else class="flex-1 flex items-center justify-center">
                  <span class="text-gray-400 text-xs">No data</span>
                </div>
              </div>
            </div>

            <!-- Empty cells after month ends -->
            <div v-for="blank in endDayPadding" :key="`end-blank-${blank}`" 
              class="aspect-square min-h-[120px] bg-gray-50 rounded-lg">
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty state when no users selected -->
    <div v-else-if="selectedUsers.length === 0" class="p-12 text-center bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="text-gray-400 mb-4">
        <svg class="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path>
        </svg>
      </div>
      <h3 class="text-lg font-medium text-gray-700">No Users Selected</h3>
      <p class="text-sm text-gray-500 mt-2">Please select one or more users and click "Load Data" to view the monthly time overview</p>
    </div>

    <!-- Empty state when no data loaded yet -->
    <div v-else class="p-12 text-center bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="text-gray-400 mb-4">
        <svg class="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
        </svg>
      </div>
      <h3 class="text-lg font-medium text-gray-700">Click "Load Data" to View Calendar</h3>
      <p class="text-sm text-gray-500 mt-2">Select users, month, and year, then click the button to load time tracking data</p>
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted } from 'vue';
import VueMultiselect from 'vue-multiselect';
import api from '@/services/request-interceptor';

interface User {
  id: number;
  name: string;
}

interface DayData {
  date: string;
  billableMinutes: number;
  nonBillableMinutes: number;
  totalMinutes: number;
}

interface UserMonthlyData {
  userId: number;
  userName: string;
  monthBillableMinutes: number;
  monthNonBillableMinutes: number;
  monthTotalMinutes: number;
  days: DayData[];
}

interface MonthlyTimeData {
  year: number;
  month: number;
  totalUsers: number;
  users: UserMonthlyData[];
}

export default {
  components: {
    VueMultiselect
  },
  setup() {
    const isLoading = ref(false);
    const showUserDetails = ref(false);
    const selectedUsers = ref<User[]>([]);
    const users = ref<User[]>([]);
    const monthlyData = ref<MonthlyTimeData | null>(null);

    const currentDate = new Date();
    const selectedMonth = ref(currentDate.getMonth() + 1); // 1-12
    const selectedYear = ref(currentDate.getFullYear());

    const months = [
      { value: 1, label: 'January' },
      { value: 2, label: 'February' },
      { value: 3, label: 'March' },
      { value: 4, label: 'April' },
      { value: 5, label: 'May' },
      { value: 6, label: 'June' },
      { value: 7, label: 'July' },
      { value: 8, label: 'August' },
      { value: 9, label: 'September' },
      { value: 10, label: 'October' },
      { value: 11, label: 'November' },
      { value: 12, label: 'December' }
    ];

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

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

    const availableYears = computed(() => {
      const currentYear = new Date().getFullYear();
      const years: number[] = [];
      for (let i = currentYear - 2; i <= currentYear + 1; i++) {
        years.push(i);
      }
      return years;
    });

    // Calculate days in selected month (using local timezone)
    const daysInMonth = computed(() => {
      // Create date in local timezone for last day of month
      return new Date(selectedYear.value, selectedMonth.value, 0).getDate();
    });

    // Calculate start day of month (0 = Sunday, 6 = Saturday) in local timezone
    const startDayOfMonth = computed(() => {
      // Create date in local timezone for first day of month
      return new Date(selectedYear.value, selectedMonth.value - 1, 1).getDay();
    });

    // Calculate end padding
    const endDayPadding = computed(() => {
      const totalCells = startDayOfMonth.value + daysInMonth.value;
      const remainder = totalCells % 7;
      return remainder === 0 ? 0 : 7 - remainder;
    });

    // Aggregate data across all selected users using local timezone
    const aggregatedDayData = computed(() => {
      if (!monthlyData.value) return new Map<number, DayData>();

      const dayMap = new Map<number, DayData>();

      monthlyData.value.users.forEach(user => {
        user.days.forEach(dayData => {
          // Extract day number from date string in local timezone
          const localDateStr = extractLocalDateYMD(dayData.date);
          const dayNum = parseInt(localDateStr.split('-')[2]);
          
          if (dayMap.has(dayNum)) {
            const existing = dayMap.get(dayNum)!;
            existing.billableMinutes += dayData.billableMinutes;
            existing.nonBillableMinutes += dayData.nonBillableMinutes;
            existing.totalMinutes += dayData.totalMinutes;
          } else {
            dayMap.set(dayNum, {
              date: localDateStr,
              billableMinutes: dayData.billableMinutes,
              nonBillableMinutes: dayData.nonBillableMinutes,
              totalMinutes: dayData.totalMinutes
            });
          }
        });
      });

      return dayMap;
    });

    // Calculate totals
    const totalBillableMinutes = computed(() => {
      if (!monthlyData.value) return 0;
      return monthlyData.value.users.reduce((sum, user) => sum + user.monthBillableMinutes, 0);
    });

    const totalNonBillableMinutes = computed(() => {
      if (!monthlyData.value) return 0;
      return monthlyData.value.users.reduce((sum, user) => sum + user.monthNonBillableMinutes, 0);
    });

    const totalMinutes = computed(() => {
      if (!monthlyData.value) return 0;
      return monthlyData.value.users.reduce((sum, user) => sum + user.monthTotalMinutes, 0);
    });

    const fetchUsers = async () => {
      try {
        const response = await api.get('/api/v1/users/all');
        users.value = response.data;
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };

    const loadMonthlyData = async () => {
      if (selectedUsers.value.length === 0) {
        alert('Please select at least one user');
        return;
      }

      isLoading.value = true;
      try {
        const userIds = selectedUsers.value.map(u => u.id);
        
        // Build query string manually for array parameters
        const params = new URLSearchParams();
        params.append('year', selectedYear.value.toString());
        params.append('month', selectedMonth.value.toString());
        userIds.forEach(id => params.append('userIds', id.toString()));
        
        const response = await api.get(`/api/v1/users/monthly-time-spent?${params.toString()}`);

        monthlyData.value = response.data;
      } catch (error: any) {
        console.error('Error loading monthly data:', error);
        console.error('Error details:', error.response?.data || error.message);
        alert(`Failed to load monthly time data: ${error.response?.data?.message || error.message}`);
        monthlyData.value = null;
      } finally {
        isLoading.value = false;
      }
    };

    const getDayData = (day: number) => {
      return aggregatedDayData.value.get(day) || null;
    };

    const getDayClasses = (day: number) => {
      const today = new Date();
      const isToday = today.getDate() === day && 
                      today.getMonth() === selectedMonth.value - 1 && 
                      today.getFullYear() === selectedYear.value;
      
      const hasData = getDayData(day) !== null;

      return {
        'border-blue-500 bg-blue-50': isToday,
        'border-gray-200 bg-white': !isToday && hasData,
        'border-gray-200 bg-gray-50': !isToday && !hasData
      };
    };

    const getMonthName = (monthNum: number) => {
      return months.find(m => m.value === monthNum)?.label || '';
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

    const userLabel = (user: User) => (user ? user.name : '');

    onMounted(async () => {
      await fetchUsers();
    });

    return {
      isLoading,
      showUserDetails,
      selectedUsers,
      users,
      monthlyData,
      selectedMonth,
      selectedYear,
      months,
      daysOfWeek,
      availableYears,
      daysInMonth,
      startDayOfMonth,
      endDayPadding,
      totalBillableMinutes,
      totalNonBillableMinutes,
      totalMinutes,
      loadMonthlyData,
      getDayData,
      getDayClasses,
      getMonthName,
      formatHours,
      userLabel
    };
  }
};
</script>

<style scoped>
.form-select {
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-select:focus {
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

/* Animation for collapsible section */
.transform {
  transition: transform 0.2s ease-in-out;
}

/* Calendar styling */
.aspect-square {
  aspect-ratio: 1 / 1;
}

/* VueMultiselect specific styles */
:deep(.multiselect) {
  min-width: 300px;
  @apply text-sm;
}

:deep(.multiselect__tags) {
  @apply border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700;
  min-height: 40px;
  padding: 8px 40px 0 8px;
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
  height: 38px;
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
  @apply bg-primary text-white mb-0;
  margin-bottom: 5px;
}

:deep(.multiselect__tag-icon) {
  @apply bg-primary text-white hover:bg-red-600;
}

:deep(.multiselect__tag-icon:after) {
  @apply text-white;
}
</style>

