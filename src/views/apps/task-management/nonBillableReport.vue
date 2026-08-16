<template>
  <div class="non-billable-timesheet">
    <!-- Header with controls -->
    <div class="header">
      <h1>Non-Billable Time Report</h1>
      <div class="timezone-info">
        Displaying times in: {{ timezone }}
      </div>
      <div class="controls">
        <div class="date-range-picker">
          <label>Date Range:</label>
          <input type="date" v-model="startDateLocal" @change="updateDateRange">
          <span>to</span>
          <input type="date" v-model="endDateLocal" @change="updateDateRange">
        </div>
        <label>Select a team member:</label>
        <select v-model="selectedUser" @change="fetchData">
          <option disabled :value="null">Select a team member</option>
          <option v-for="user in users" :key="user.id" :value="user.id">{{ user.name }}</option>
        </select>
      </div>
    </div>

    <!-- Timesheet Table -->
    <div class="table-container" v-if="!loading && apiData.length > 0">
      <table>
        <thead>
          <tr>
            <th class="row-header">Non-Billable Items</th>
            <th v-for="week in weeks" :key="week">
              <div class="week-header">
                <div>{{ week }}</div>
                <div class="week-total">{{ formatHours(getWeekTotal(week)) }}</div>
              </div>
            </th>
            <th class="total-column">
              <div>Total</div>
              <div class="week-total">{{ formatHours(totalAllWeeks) }}</div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in apiData" :key="item.taskId">
            <td class="row-header">{{ item.title }}</td>
            <td v-for="week in weeks" :key="`${item.taskId}-${week}`">
              {{ formatHours(getItemWeekHours(item, week)) }}
            </td>
            <td class="total-column">
              {{ formatHours(item.total) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="!loading && apiData.length === 0" class="no-data">
      No data available for the selected period
    </div>

    <div v-if="loading" class="loading">
      Loading data...
    </div>

    <div v-if="error" class="error">
      Error loading data: {{ error }}
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, watch } from 'vue';
import api from '@/services/request-interceptor';
import Swal from 'sweetalert2';

export default {
  setup() {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const today = new Date();
    const defaultEndDate = new Date();
    defaultEndDate.setDate(today.getDate() + 7);
    
    const startDateLocal = ref(formatDateForInput(today));
    const endDateLocal = ref(formatDateForInput(defaultEndDate));
    const selectedUser = ref('all');
    const loading = ref(false);
    const error = ref(null);
    const apiData = ref([]);
    const users = ref([]);
    const weeks = ref([]);

    // Format date as YYYY-MM-DD for input fields
    function formatDateForInput(date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    
    // Parse input date string to Date object
    function parseInputDate(dateString) {
      return new Date(dateString);
    }
    
    // Format week range display (e.g. "Jan 1 - Jan 7")
    function formatWeekRange(startDate, endDate) {
      const options = { month: 'short', day: 'numeric' };
      const startStr = startDate.toLocaleDateString('en-US', options);
      const endStr = endDate.toLocaleDateString('en-US', options);
      return `${startStr} - ${endStr}`;
    }
    
    // Format hours for display
    function formatHours(hours) {
      if (!hours) return '0';
      if (hours % 1 === 0) return hours.toString();
      return hours.toFixed(2);
    }

    // Handle date range changes
    function updateDateRange() {
      const start = parseInputDate(startDateLocal.value);
      const end = parseInputDate(endDateLocal.value);
      
      if (start > end) {
        [startDateLocal.value, endDateLocal.value] = [endDateLocal.value, startDateLocal.value];
      }
      
      generateWeekHeaders();
      fetchData();
    }
    
    // Generate week headers based on date range
    function generateWeekHeaders() {
      const weeksArray = [];
      let currentDate = parseInputDate(startDateLocal.value);
      const endDate = parseInputDate(endDateLocal.value);

      while (currentDate <= endDate) {
        const weekStart = new Date(currentDate);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        
        if (weekEnd > endDate) {
          weekEnd.setTime(endDate.getTime());
        }
        
        weeksArray.push(formatWeekRange(weekStart, weekEnd));
        
        // Move to next week
        currentDate = new Date(weekEnd);
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      weeks.value = weeksArray;
    }

    // Fetch all team members
    async function fetchUsers() {
      try {
        const response = await api.get('/api/v1/users/all');
        users.value = response.data;
      } catch (err) {
        console.error('Error fetching users:', err);
        users.value = [];
        Swal.fire('Error!', 'Failed to load users', 'error');
      }
    }
    
    // Fetch non-billable time data
    async function fetchData() {
      loading.value = true;
      error.value = null;
      apiData.value = []; // Clear previous data
      
      try {
        const params = {
          startDate: startDateLocal.value,
          endDate: endDateLocal.value,
          userId: selectedUser.value === 'all' ? null : selectedUser.value
        };
        
        const response = await api.get('/api/v1/tasks/non-billable/time-log-report', { params });
        apiData.value = response.data;
      } catch (err) {
        console.error('Error fetching non-billable report:', err);
        error.value = err.message || 'Failed to load data';
        Swal.fire('Error!', 'Failed to load non-billable time data', 'error');
      } finally {
        loading.value = false;
      }
    }

    // Calculate total hours for a specific week
    function getWeekTotal(week) {
      return apiData.value.reduce((sum, item) => {
        const weekEntry = item.weekly.find(w => w.week === week);
        return sum + (weekEntry ? weekEntry.hours : 0);
      }, 0);
    }
    
    // Get hours for a specific item in a specific week
    function getItemWeekHours(item, week) {
      const weekEntry = item.weekly.find(w => w.week === week);
      return weekEntry ? weekEntry.hours : 0;
    }

    // Calculate total hours across all weeks
    const totalAllWeeks = computed(() => {
      return apiData.value.reduce((sum, item) => sum + item.total, 0);
    });

    // Watch for changes in selected user and refetch data
    watch(selectedUser, (newVal, oldVal) => {
      if (newVal !== oldVal) {
        fetchData();
      }
    });

    // Initialize component
    onMounted(() => {
      generateWeekHeaders();
      fetchUsers();
    });

    return {
      timezone,
      startDateLocal,
      endDateLocal,
      selectedUser,
      loading,
      error,
      apiData,
      users,
      weeks,
      totalAllWeeks,
      updateDateRange,
      formatHours,
      getWeekTotal,
      getItemWeekHours
    };
  }
};
</script>

<style scoped>
/* Keep all the same styles as before */
.non-billable-timesheet {
  width: 100%;
  height: 100vh;
  padding: 20px;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
  font-family: Arial, sans-serif;
}

.header {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 20px;
  padding: 15px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.timezone-info {
  font-size: 0.9em;
  color: #666;
  font-style: italic;
}

.controls {
  display: flex;
  gap: 20px;
  align-items: center;
  flex-wrap: wrap;
}

.date-range-picker {
  display: flex;
  align-items: center;
  gap: 10px;
}

.date-range-picker input {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  min-width: 200px;
}

.table-container {
  flex: 1;
  overflow: auto;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 800px;
}

th, td {
  padding: 12px 15px;
  text-align: center;
  border: 1px solid #e9ecef;
}

th {
  background-color: #f1f3f5;
  position: sticky;
  top: 0;
}

.row-header {
  text-align: left;
  font-weight: bold;
  background-color: #f1f3f5;
  position: sticky;
  left: 0;
  min-width: 200px;
}

.week-header {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 120px;
}

.week-total {
  font-weight: bold;
  color: #2b8a3e;
}

.total-column {
  background-color: #f1f3f5;
  font-weight: bold;
  min-width: 80px;
}

.loading, .no-data, .error {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
  font-size: 18px;
}

.no-data {
  color: #666;
}

.error {
  color: #c92a2a;
}

@media (max-width: 768px) {
  .controls {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .date-range-picker {
    width: 100%;
  }
  
  select {
    width: 100%;
  }
}
</style>