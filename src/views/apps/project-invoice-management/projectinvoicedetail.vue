<template>
  <div class="panel p-6">
    <!-- Loading overlay -->
    <div v-if="isLoading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <span
        class="animate-[spin_3s_linear_infinite] border-8 border-r-warning border-l-primary border-t-danger border-b-success rounded-full w-14 h-14 inline-block align-middle m-auto"></span>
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
            <div>
              <span class="font-medium">Manager:</span> {{ project.managerName || 'Unassigned' }}
            </div>
          </div>
        </div>
        <div class="flex gap-2">
          <button @click="saveTimeReport" class="btn btn-primary px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            :disabled="isSaving">
            {{ isSaving ? 'Saving...' : 'Save Report' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Tab Navigation -->
    <div class="mb-6 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-bold text-gray-800">Time Report</h2>
        <div class="flex items-center gap-2 relative">
          <label class="text-sm font-medium text-gray-600">Period:</label>
          <div class="relative">
            <button 
              type="button"
              @click="togglePeriodDropdown"
              class="flex items-center gap-2 text-sm border border-gray-300 rounded-lg px-4 py-2 min-w-[180px] bg-white hover:border-blue-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all cursor-pointer"
            >
              <span>{{ months[selectedMonth - 1] }} {{ selectedYear }}</span>
              <svg class="w-4 h-4 ml-auto text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <div 
              v-if="showPeriodDropdown" 
              class="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-3 min-w-[280px]"
            >
              <div class="flex gap-3">
                <div class="flex-1">
                  <div class="text-xs font-semibold text-gray-500 uppercase mb-2 px-1">Year</div>
                  <div ref="yearListRef" class="max-h-[200px] overflow-y-auto">
                    <button
                      v-for="year in availableYears"
                      :key="year"
                      :ref="el => { if (selectedYear === year) selectedYearRef = el }"
                      type="button"
                      @click="selectYear(year)"
                      :class="[
                        'w-full text-left px-3 py-2 text-sm rounded-md transition-colors',
                        selectedYear === year 
                          ? 'bg-blue-500 text-white' 
                          : 'hover:bg-gray-100 text-gray-700'
                      ]"
                    >
                      {{ year }}
                    </button>
                  </div>
                </div>
                <div class="w-px bg-gray-200"></div>
                <div class="flex-1">
                  <div class="text-xs font-semibold text-gray-500 uppercase mb-2 px-1">Month</div>
                  <div ref="monthListRef" class="max-h-[200px] overflow-y-auto">
                    <button
                      v-for="(month, index) in months"
                      :key="index"
                      :ref="el => { if (selectedMonth === index + 1) selectedMonthRef = el }"
                      type="button"
                      @click="selectMonth(index + 1)"
                      :class="[
                        'w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors',
                        selectedMonth === index + 1 
                          ? 'bg-blue-500 text-white' 
                          : 'hover:bg-gray-100 text-gray-700'
                      ]"
                    >
                      {{ month }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-if="showPeriodDropdown" class="fixed inset-0 z-40" @click="closePeriodDropdown"></div>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="border-b border-gray-200 mb-6">
        <nav class="-mb-px flex space-x-8">
          <button
            @click="activeTab = 'current'"
            :class="[
              'py-2 px-1 border-b-2 font-medium text-sm',
              activeTab === 'current'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Current Report
          </button>
          <button
            @click="activeTab = 'original'"
            :class="[
              'py-2 px-1 border-b-2 font-medium text-sm',
              activeTab === 'original'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Original Report
          </button>
          <button
            @click="activeTab = 'previous'"
            :class="[
              'py-2 px-1 border-b-2 font-medium text-sm',
              activeTab === 'previous'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Previous Reports
          </button>
        </nav>
      </div>

      <!-- Summary Cards -->
      <div class="grid grid-cols-7 gap-4">
        <div class="p-4 bg-emerald-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Hours Remaining</h3>
          <p class="text-2xl font-bold text-emerald-600">
            {{ ((activeTab === 'current' ? timeReport.hoursRemaining : originalTimeReport.hoursRemaining) ?? 0).toFixed(2) }}h
          </p>
        </div>
        <div class="p-4 bg-blue-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Hours</h3>
          <p class="text-2xl font-bold text-blue-600">{{ formatHours(activeTab === 'current' ? timeReport.grandTotalMinutes : originalTimeReport.grandTotalMinutes) }}</p>
        </div>
        <div class="p-4 bg-green-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Hourly Rate</h3>
          <p class="text-2xl font-bold text-green-600">${{ (activeTab === 'current' ? timeReport.hourlyRate : originalTimeReport.hourlyRate).toFixed(2) }}</p>
        </div>
        <div class="p-4 bg-purple-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Discount</h3>
          <p class="text-2xl font-bold text-purple-600">{{ (activeTab === 'current' ? timeReport.discount : originalTimeReport.discount).toFixed(2) }}%</p>
        </div>
        <div class="p-4 bg-indigo-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Estimates from all Tasks</h3>
          <p class="text-2xl font-bold text-indigo-600">{{ (activeTab === 'current' ? timeReport.totalEstimates : originalTimeReport.totalEstimates).toFixed(1) }}h</p>
        </div>
        <button
          type="button"
          class="p-4 bg-sky-50 rounded-lg text-left cursor-pointer hover:shadow"
          @click="openProjectEstimatesModal"
        >
          <div class="flex items-start justify-between gap-2">
            <h3 class="text-sm font-medium text-gray-600">Total Estimates from Original Project</h3>
            <span class="text-[11px] leading-4 text-gray-500 whitespace-nowrap">Click for breakdown</span>
          </div>
          <p class="text-2xl font-bold text-sky-600">
            {{ (activeTab === 'current' ? timeReport.totalEstimatesFromProject : originalTimeReport.totalEstimatesFromProject).toFixed(1) }}h
          </p>
        </button>
        <div class="p-4 bg-orange-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Amount</h3>
          <p class="text-2xl font-bold text-orange-600">${{ (activeTab === 'current' ? timeReport.totalAmount : originalTimeReport.totalAmount).toFixed(2) }}</p>
        </div>
      </div>
    </div>

    <!-- Tab Content -->
    <div v-if="activeTab === 'current'">

    <!-- Editable Settings -->
<div class="mb-6 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
  <h3 class="text-lg font-semibold text-gray-800 mb-4">Invoice Settings</h3>

   <div class="flex gap-4">
     <div class="w-48">
       <label class="block text-sm font-medium text-gray-700 mb-2">Hourly Rate ($)</label>
       <input
         type="number"
         v-model.number="timeReport.hourlyRate"
         min="0"
         step="0.01"
         class="form-input w-full border border-gray-300 rounded px-3 py-2 text-lg"
       />
     </div>

     <div class="w-48">
       <label class="block text-sm font-medium text-gray-700 mb-2">Discount (%)</label>
       <input
         type="number"
         v-model.number="timeReport.discount"
         min="0"
         max="100"
         step="0.01"
         class="form-input w-full border border-gray-300 rounded px-3 py-2 text-lg"
       />
     </div>

     <!-- <div class="w-48">
       <label class="block text-sm font-medium text-gray-700 mb-2">Total Estimates (Hours)</label>
       <div class="form-input w-full border border-gray-300 rounded px-3 py-2 text-lg bg-gray-100 font-semibold text-center">
         {{ timeReport.totalEstimates.toFixed(1) }}h
       </div>
     </div> -->

     <!-- <div class="flex-1">
       <label class="block text-sm font-medium text-gray-700 mb-2">Total Amount ($)</label>
       <input
         type="number"
         v-model.number="timeReport.totalAmount"
         min="0"
         step="0.01"
         readonly
         class="form-input w-full border border-gray-300 rounded px-3 py-2 text-lg bg-gray-100 font-semibold"
       />
     </div> -->
   </div>
</div>





    <!-- Time Report Matrix Grid -->
    <div class="overflow-x-auto bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="min-w-full matrix-grid">
        <!-- Matrix Header with Users -->
        <div class="flex border-b border-gray-200 matrix-header">
          <!-- Empty corner cell -->
          <div class="w-64 p-4 bg-gray-50 border-r border-gray-200 font-medium text-gray-700 matrix-task-column">
            Task / User
          </div>
          <!-- User headers -->
          <div v-for="user in uniqueUsers" :key="user.id" 
            class="w-32 p-4 bg-gray-50 border-r border-gray-200 text-center">
            <div class="text-sm font-medium text-gray-700 truncate" :title="user.name">
              {{ user.name }}
            </div>
            <div class="text-xs text-gray-500 truncate" :title="user.email">
              {{ user.email }}
            </div>
          </div>
          <!-- Total column -->
          <div class="w-24 p-4 bg-gray-100 border-r border-gray-200 text-center font-medium text-gray-700 matrix-total-column">
            Total
          </div>
          <div class="w-32 p-4 bg-gray-100 border-r border-gray-200 text-center text-xs font-medium text-gray-700">
            Total Spent Overall (Tasks)
          </div>
          <div class="w-32 p-4 bg-gray-100 border-r border-gray-200 text-center text-xs font-medium text-gray-700">
            Total Estimated Overall (Tasks)
          </div>
          <div class="w-32 p-4 bg-gray-100 border-r border-gray-200 text-center text-xs font-medium text-gray-700">
            Total Estimated Overall (Project)
          </div>
          <div class="w-32 p-4 bg-gray-100 border-r border-gray-200 text-center text-xs font-medium text-gray-700">
            Total Invoiced Hours Overall
          </div>
          <!-- Notes column -->
          <div class="w-96 p-4 bg-gray-100 border-r border-gray-200 text-center font-medium text-gray-700 matrix-notes-column">
            Time Log Notes
          </div>
        </div>

        <!-- Matrix Rows with Tasks -->
        <div v-for="(group, groupIndex) in taskGroups" :key="group.key">
          <!-- Category row -->
          <div v-if="group.title" class="flex border-b border-gray-300 bg-blue-50">
            <div class="w-64 p-3 border-r border-gray-300 font-semibold text-blue-900 matrix-task-column">
              <span class="mr-2">{{ groupIndex + 1 }}.</span>
              {{ group.title }}
              <span
                v-if="group.taskStatus?.toLowerCase() === 'delivered'"
                class="ml-2 inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-800"
              >
                Delivered
              </span>
            </div>
            <div v-for="user in uniqueUsers" :key="`group-${group.key}-${user.id}`" 
              class="w-32 p-2 border-r border-gray-300 bg-blue-50">
              <div class="text-xs font-semibold text-blue-900 text-center">
                {{ formatHours(getGroupUserTotal(group, user.id)) }}
              </div>
              <div class="text-[11px] text-green-600 text-center">
                ${{ getGroupUserAmount(group, user.id).toFixed(2) }}
              </div>
            </div>
            <div class="w-24 p-2 border-r border-gray-300 bg-blue-50 text-center matrix-total-column">
              <div class="text-xs font-semibold text-blue-900">
                {{ formatHours(getGroupTotal(group)) }}
              </div>
              <div class="text-[11px] text-green-600">
                ${{ getGroupAmount(group).toFixed(2) }}
              </div>
            </div>
            <div class="w-32 p-2 border-r border-gray-300 bg-blue-50 text-center">
              <div class="text-xs font-semibold text-blue-900">
                {{ group.totalSpentTimeOverallFromTasks.toFixed(1) }}h
              </div>
            </div>
            <div class="w-32 p-2 border-r border-gray-300 bg-blue-50 text-center">
              <div class="text-xs font-semibold text-blue-900">
                {{ group.totalEstimatedTimeOverallFromTasks.toFixed(1) }}h
              </div>
            </div>
            <div class="w-32 p-2 border-r border-gray-300 bg-blue-50 text-center">
              <div class="text-xs font-semibold text-blue-900">
                {{ group.totalEstimatedTimeOverallFromProject.toFixed(1) }}h
              </div>
            </div>
            <div class="w-32 p-2 border-r border-gray-300 bg-blue-50 text-center">
              <div class="text-xs font-semibold text-blue-900">
                {{ getGroupInvoicedHoursOverall(group).toFixed(2) }}h
              </div>
            </div>
            <div class="w-96 p-3 border-r border-gray-300 bg-blue-50 matrix-notes-column">
              <div class="text-xs text-blue-900 text-center">-</div>
            </div>
          </div>

          <div v-for="(task, taskIndex) in group.tasks" :key="task.id" class="flex border-b border-gray-200 hover:bg-gray-50">
          <!-- Task name column -->
          <div class="w-64 p-4 border-r border-gray-200 bg-white matrix-task-column" :class="group.title ? 'pl-8' : ''">
            <div class="text-sm font-medium text-gray-900 whitespace-normal break-words" :title="task.title">
              <span class="mr-2 text-xs text-gray-500">
                {{ group.title ? `${groupIndex + 1}.${taskIndex + 1}` : `${taskIndex + 1}.` }}
              </span>
              {{ task.title }}
              <span
                v-if="isTaskDelivered(task.id, currentEditableRows)"
                class="ml-2 inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-800"
              >
                Subtask Delivered
              </span>
            </div>
          </div>
          
          <!-- User time cells -->
          <div v-for="user in uniqueUsers" :key="`${task.id}-${user.id}`" 
            class="w-32 p-2 border-r border-gray-200 bg-white matrix-cell">
            <div v-if="getTimeDataForTaskUser(task.id, user.id)" class="space-y-1">
              <!-- Time Logs Input -->
              <input 
                type="text" 
                :value="formatHoursMinutes(getTimeDataForTaskUser(task.id, user.id)!.timeFromTimeLogsMinutes)"
                @input="updateTimeLogsFromHoursMinutes(task.id, user.id, ($event.target as HTMLInputElement).value)"
                class="form-input text-xs border border-gray-300 rounded px-1 py-1 w-full"
                placeholder="Logs (h:m)" />
              
              <!-- Timer Input -->
              <input 
                type="text" 
                :value="formatHoursMinutes(getTimeDataForTaskUser(task.id, user.id)!.timeFromTimersMinutes)"
                @input="updateTimersFromHoursMinutes(task.id, user.id, ($event.target as HTMLInputElement).value)"
                class="form-input text-xs border border-gray-300 rounded px-1 py-1 w-full"
                placeholder="Timer (h:m)" />
              
              <!-- Total Hours Display -->
              <div class="text-xs font-medium text-gray-900 text-center">
                {{ formatHours(getTimeDataForTaskUser(task.id, user.id)!.totalMinutes) }}
              </div>
              
              <!-- Billable Checkbox -->
              <div class="flex items-center justify-center">
                <input 
                  type="checkbox" 
                  v-model="getTimeDataForTaskUser(task.id, user.id)!.isBillable" 
                  @change="updateTimeData(task.id, user.id)"
                  class="h-3 w-3 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
                <span class="text-xs text-gray-500 ml-1">Bill</span>
              </div>

              <!-- Move to Next Month Checkbox -->
              <div class="flex items-center justify-center">
                <input 
                  type="checkbox" 
                  v-model="getTimeDataForTaskUser(task.id, user.id)!.moveToNextMonth" 
                  class="h-3 w-3 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
                <span class="text-xs text-gray-500 ml-1">Next</span>
              </div>
              
              <!-- Amount Display -->
              <div class="text-xs font-medium text-green-600 text-center">
                ${{ calculateRowAmount(getTimeDataForTaskUser(task.id, user.id)!).toFixed(2) }}
              </div>
            </div>
            <div v-else class="text-xs text-gray-400 text-center py-2">
              No data
            </div>
          </div>
          
          <!-- Task total column -->
          <div class="w-24 p-4 border-r border-gray-200 bg-gray-50 text-center matrix-total-column">
            <div class="text-sm font-medium text-gray-900">
              {{ formatHours(getTaskTotal(task.id)) }}
            </div>
            <div class="text-xs text-green-600 font-medium">
              ${{ getTaskAmount(task.id).toFixed(2) }}
            </div>
          </div>
          
          <!-- Category total columns (blank for tasks) -->
          <div class="w-32 p-4 border-r border-gray-200 bg-gray-50 text-center">
            <div class="text-xs text-gray-400">-</div>
          </div>
          <div class="w-32 p-4 border-r border-gray-200 bg-gray-50 text-center">
            <div class="text-xs text-gray-400">-</div>
          </div>
          <div class="w-32 p-4 border-r border-gray-200 bg-gray-50 text-center">
            <div class="text-xs text-gray-400">-</div>
          </div>
          <div class="w-32 p-4 border-r border-gray-200 bg-gray-50 text-center">
            <div class="text-xs text-gray-400">-</div>
          </div>
          <!-- Task notes column -->
          <div class="w-96 p-4 border-r border-gray-200 bg-gray-50 matrix-notes-column">
            <NotesSection :notes="getTaskNotes(task.id)" />
          </div>
          </div>
        </div>

        <!-- Grand Total Row -->
        <div class="flex border-b border-gray-200 bg-gray-100">
          <div class="w-64 p-4 border-r border-gray-200 font-medium text-gray-700 matrix-task-column">
            Grand Total
          </div>
          <div v-for="user in uniqueUsers" :key="`total-${user.id}`" 
            class="w-32 p-4 border-r border-gray-200 text-center">
            <div class="text-sm font-medium text-gray-900">
              {{ formatHours(getUserTotal(user.id)) }}
            </div>
            <div class="text-xs text-green-600 font-medium">
              ${{ getUserAmount(user.id).toFixed(2) }}
            </div>
          </div>
          <div class="w-24 p-4 border-r border-gray-200 text-center matrix-total-column">
            <div class="text-sm font-bold text-gray-900">
              {{ formatHours(timeReport.grandTotalMinutes) }}
            </div>
            <div class="text-xs font-bold text-green-600">
              ${{ timeReport.totalAmount.toFixed(2) }}
            </div>
          </div>
          <div class="w-32 p-4 border-r border-gray-200 text-center">
            <div class="text-xs text-gray-500">-</div>
          </div>
          <div class="w-32 p-4 border-r border-gray-200 text-center">
            <div class="text-xs text-gray-500">-</div>
          </div>
          <div class="w-32 p-4 border-r border-gray-200 text-center">
            <div class="text-xs text-gray-500">-</div>
          </div>
          <div class="w-32 p-4 border-r border-gray-200 text-center">
            <div class="text-xs text-gray-500">-</div>
          </div>
          <!-- Grand total notes column (empty) -->
          <div class="w-96 p-4 border-r border-gray-200 bg-gray-100 matrix-notes-column">
            <div class="text-xs text-gray-500 text-center">-</div>
          </div>
        </div>
      </div>
    </div>

    <!-- No Data Message -->
    <div v-if="!isLoading && currentEditableRows.length === 0" 
      class="text-center py-12 bg-white rounded-lg border border-gray-200 shadow-sm">
      <div class="text-gray-500 text-lg">No time data available for {{ months[selectedMonth - 1] }} {{ selectedYear }}</div>
      <div class="text-gray-400 text-sm mt-2">Select a different month or year to view time reports</div>
    </div>
    </div>

    <!-- Original Report Tab -->
    <div v-if="activeTab === 'original'">
      <!-- Original Report Matrix Grid -->
      <div class="overflow-x-auto bg-white rounded-lg border border-gray-200 shadow-sm">
        <div class="min-w-full matrix-grid">
          <!-- Matrix Header with Users -->
          <div class="flex border-b border-gray-200 matrix-header">
            <!-- Empty corner cell -->
            <div class="w-64 p-4 bg-gray-50 border-r border-gray-200 font-medium text-gray-700 matrix-task-column">
              Task / User
            </div>
            <!-- User headers -->
            <div v-for="user in originalUniqueUsers" :key="user.id" 
              class="w-32 p-4 bg-gray-50 border-r border-gray-200 text-center">
              <div class="text-sm font-medium text-gray-700 truncate" :title="user.name">
                {{ user.name }}
              </div>
              <div class="text-xs text-gray-500 truncate" :title="user.email">
                {{ user.email }}
              </div>
            </div>
            <!-- Total column -->
            <div class="w-24 p-4 bg-gray-100 border-r border-gray-200 text-center font-medium text-gray-700 matrix-total-column">
              Total
            </div>
            <div class="w-32 p-4 bg-gray-100 border-r border-gray-200 text-center text-xs font-medium text-gray-700">
              Total Spent Overall (Tasks)
            </div>
            <div class="w-32 p-4 bg-gray-100 border-r border-gray-200 text-center text-xs font-medium text-gray-700">
              Total Estimated Overall (Tasks)
            </div>
            <div class="w-32 p-4 bg-gray-100 border-r border-gray-200 text-center text-xs font-medium text-gray-700">
              Total Estimated Overall (Project)
            </div>
            <div class="w-32 p-4 bg-gray-100 border-r border-gray-200 text-center text-xs font-medium text-gray-700">
              Total Invoiced Hours Overall
            </div>
            <!-- Notes column -->
            <div class="w-96 p-4 bg-gray-100 border-r border-gray-200 text-center font-medium text-gray-700 matrix-notes-column">
              Time Log Notes
            </div>
          </div>

          <!-- Matrix Rows with Tasks -->
          <div v-for="(group, groupIndex) in originalTaskGroups" :key="group.key">
            <!-- Category row -->
            <div v-if="group.title" class="flex border-b border-gray-300 bg-blue-50">
              <div class="w-64 p-3 border-r border-gray-300 font-semibold text-blue-900 matrix-task-column">
                <span class="mr-2">{{ groupIndex + 1 }}.</span>
                {{ group.title }}
                <span
                  v-if="group.taskStatus?.toLowerCase() === 'delivered'"
                  class="ml-2 inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-800"
                >
                  Delivered
                </span>
              </div>
              <div v-for="user in originalUniqueUsers" :key="`group-${group.key}-${user.id}`" 
                class="w-32 p-2 border-r border-gray-300 bg-blue-50">
                <div class="text-xs font-semibold text-blue-900 text-center">
                  {{ formatHours(getOriginalGroupUserTotal(group, user.id)) }}
                </div>
                <div class="text-[11px] text-green-600 text-center">
                  ${{ getOriginalGroupUserAmount(group, user.id).toFixed(2) }}
                </div>
              </div>
              <div class="w-24 p-2 border-r border-gray-300 bg-blue-50 text-center matrix-total-column">
                <div class="text-xs font-semibold text-blue-900">
                  {{ formatHours(getOriginalGroupTotal(group)) }}
                </div>
                <div class="text-[11px] text-green-600">
                  ${{ getOriginalGroupAmount(group).toFixed(2) }}
                </div>
              </div>
              <div class="w-32 p-2 border-r border-gray-300 bg-blue-50 text-center">
                <div class="text-xs font-semibold text-blue-900">
                  {{ group.totalSpentTimeOverallFromTasks.toFixed(1) }}h
                </div>
              </div>
              <div class="w-32 p-2 border-r border-gray-300 bg-blue-50 text-center">
                <div class="text-xs font-semibold text-blue-900">
                  {{ group.totalEstimatedTimeOverallFromTasks.toFixed(1) }}h
                </div>
              </div>
              <div class="w-32 p-2 border-r border-gray-300 bg-blue-50 text-center">
                <div class="text-xs font-semibold text-blue-900">
                  {{ group.totalEstimatedTimeOverallFromProject.toFixed(1) }}h
                </div>
              </div>
              <div class="w-32 p-2 border-r border-gray-300 bg-blue-50 text-center">
                <div class="text-xs font-semibold text-blue-900">
                  {{ getOriginalGroupInvoicedHoursOverall(group).toFixed(2) }}h
                </div>
              </div>
              <div class="w-96 p-3 border-r border-gray-300 bg-blue-50 matrix-notes-column">
                <div class="text-xs text-blue-900 text-center">-</div>
              </div>
            </div>

            <div v-for="(task, taskIndex) in group.tasks" :key="task.id" class="flex border-b border-gray-200 hover:bg-gray-50">
            <!-- Task name column -->
            <div class="w-64 p-4 border-r border-gray-200 bg-white matrix-task-column" :class="group.title ? 'pl-8' : ''">
              <div class="text-sm font-medium text-gray-900 whitespace-normal break-words" :title="task.title">
                <span class="mr-2 text-xs text-gray-500">
                  {{ group.title ? `${groupIndex + 1}.${taskIndex + 1}` : `${taskIndex + 1}.` }}
                </span>
                {{ task.title }}
                <span
                  v-if="isTaskDelivered(task.id, originalEditableRows)"
                  class="ml-2 inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-800"
                >
                  Subtask Delivered
                </span>
              </div>
            </div>
            
            <!-- User time cells -->
            <div v-for="user in originalUniqueUsers" :key="`${task.id}-${user.id}`" 
              class="w-32 p-2 border-r border-gray-200 bg-white matrix-cell">
              <div v-if="getOriginalTimeDataForTaskUser(task.id, user.id)" class="space-y-1">
                <!-- Time Logs Display (Read-only) -->
                <div class="text-xs text-gray-600 text-center bg-gray-100 px-1 py-1 rounded">
                  Logs: {{ formatHours(getOriginalTimeDataForTaskUser(task.id, user.id)!.timeFromTimeLogsMinutes) }}
                </div>
                
                <!-- Timer Display (Read-only) -->
                <div class="text-xs text-gray-600 text-center bg-gray-100 px-1 py-1 rounded">
                  Timer: {{ formatHours(getOriginalTimeDataForTaskUser(task.id, user.id)!.timeFromTimersMinutes) }}
                </div>
                
                <!-- Total Hours Display -->
                <div class="text-xs font-medium text-gray-900 text-center">
                  {{ formatHours(getOriginalTimeDataForTaskUser(task.id, user.id)!.totalMinutes) }}
                </div>
                
                <!-- Billable Status Display (Read-only) -->
                <div class="flex items-center justify-center">
                  <span class="text-xs px-2 py-1 rounded" 
                    :class="getOriginalTimeDataForTaskUser(task.id, user.id)!.isBillable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'">
                    {{ getOriginalTimeDataForTaskUser(task.id, user.id)!.isBillable ? 'Billable' : 'Non-billable' }}
                  </span>
                </div>
                
                <!-- Amount Display -->
                <div class="text-xs font-medium text-green-600 text-center">
                  ${{ calculateOriginalRowAmount(getOriginalTimeDataForTaskUser(task.id, user.id)!).toFixed(2) }}
                </div>
              </div>
              <div v-else class="text-xs text-gray-400 text-center py-2">
                No data
              </div>
            </div>
            
            <!-- Task total column -->
            <div class="w-24 p-4 border-r border-gray-200 bg-gray-50 text-center matrix-total-column">
              <div class="text-sm font-medium text-gray-900">
                {{ formatHours(getOriginalTaskTotal(task.id)) }}
              </div>
              <div class="text-xs text-green-600 font-medium">
                ${{ getOriginalTaskAmount(task.id).toFixed(2) }}
              </div>
            </div>
            
            <!-- Category total columns (blank for tasks) -->
            <div class="w-32 p-4 border-r border-gray-200 bg-gray-50 text-center">
              <div class="text-xs text-gray-400">-</div>
            </div>
            <div class="w-32 p-4 border-r border-gray-200 bg-gray-50 text-center">
              <div class="text-xs text-gray-400">-</div>
            </div>
            <div class="w-32 p-4 border-r border-gray-200 bg-gray-50 text-center">
              <div class="text-xs text-gray-400">-</div>
            </div>
            <div class="w-32 p-4 border-r border-gray-200 bg-gray-50 text-center">
              <div class="text-xs text-gray-400">-</div>
            </div>
            <!-- Task notes column -->
            <div class="w-96 p-4 border-r border-gray-200 bg-gray-50 matrix-notes-column">
              <OriginalNotesSection :notes="getOriginalTaskNotes(task.id)" />
            </div>
            </div>
          </div>

          <!-- Grand Total Row -->
          <div class="flex border-b border-gray-200 bg-gray-100">
            <div class="w-64 p-4 border-r border-gray-200 font-medium text-gray-700 matrix-task-column">
              Grand Total
            </div>
            <div v-for="user in originalUniqueUsers" :key="`total-${user.id}`" 
              class="w-32 p-4 border-r border-gray-200 text-center">
              <div class="text-sm font-medium text-gray-900">
                {{ formatHours(getOriginalUserTotal(user.id)) }}
              </div>
              <div class="text-xs text-green-600 font-medium">
                ${{ getOriginalUserAmount(user.id).toFixed(2) }}
              </div>
            </div>
            <div class="w-24 p-4 border-r border-gray-200 text-center matrix-total-column">
              <div class="text-sm font-bold text-gray-900">
                {{ formatHours(originalTimeReport.grandTotalMinutes) }}
              </div>
              <div class="text-xs font-bold text-green-600">
                ${{ originalTimeReport.totalAmount.toFixed(2) }}
              </div>
            </div>
            <div class="w-32 p-4 border-r border-gray-200 text-center">
              <div class="text-xs text-gray-500">-</div>
            </div>
            <div class="w-32 p-4 border-r border-gray-200 text-center">
              <div class="text-xs text-gray-500">-</div>
            </div>
            <div class="w-32 p-4 border-r border-gray-200 text-center">
              <div class="text-xs text-gray-500">-</div>
            </div>
            <div class="w-32 p-4 border-r border-gray-200 text-center">
              <div class="text-xs text-gray-500">-</div>
            </div>
            <!-- Grand total notes column (empty) -->
            <div class="w-96 p-4 border-r border-gray-200 bg-gray-100 matrix-notes-column">
              <div class="text-xs text-gray-500 text-center">-</div>
            </div>
          </div>
        </div>
      </div>

      <!-- No Data Message for Original -->
      <div v-if="!isLoading && originalEditableRows.length === 0" 
        class="text-center py-12 bg-white rounded-lg border border-gray-200 shadow-sm">
        <div class="text-gray-500 text-lg">No original time data available for {{ months[selectedMonth - 1] }} {{ selectedYear }}</div>
        <div class="text-gray-400 text-sm mt-2">Select a different month or year to view original time reports</div>
      </div>
    </div>

    <!-- Previous Reports Tab -->
    <div v-if="activeTab === 'previous'">
      <!-- Previous Reports Summary Cards -->
      <div class="grid grid-cols-4 gap-4 mb-6">
        <div class="p-4 bg-blue-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Reports</h3>
          <p class="text-2xl font-bold text-blue-600">{{ previousReports.length }}</p>
        </div>
        <div class="p-4 bg-green-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Hours</h3>
          <p class="text-2xl font-bold text-green-600">{{ formatHours(previousReportsTotalMinutes) }}</p>
        </div>
        <div class="p-4 bg-purple-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Amount</h3>
          <p class="text-2xl font-bold text-purple-600">${{ previousReportsTotalAmount.toFixed(2) }}</p>
        </div>
        <div class="p-4 bg-indigo-50 rounded-lg">
          <h3 class="text-sm font-medium text-gray-600 mb-1">Total Estimates from all Tasks</h3>
          <p class="text-2xl font-bold text-indigo-600">{{ previousReportsTotalEstimates.toFixed(1) }}h</p>
        </div>
      </div>

      <!-- Previous Reports Table -->
      <div class="overflow-x-auto bg-white rounded-lg border border-gray-200 shadow-sm">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Month</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Minutes</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Hours</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Original Estimates (h)</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discount (%)</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="report in previousReports" :key="`${report.year}-${report.month}`" class="hover:bg-gray-50">
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {{ report.year }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {{ months[report.month - 1] }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {{ report.totalMinutesSpent.toLocaleString() }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {{ formatHours(report.totalMinutesSpent) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {{ report.originalEstimates.toFixed(1) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                ${{ report.totalAmount.toFixed(2) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {{ report.discount.toFixed(1) }}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- No Data Message for Previous Reports -->
      <div v-if="!isLoading && previousReports.length === 0" 
        class="text-center py-12 bg-white rounded-lg border border-gray-200 shadow-sm">
        <div class="text-gray-500 text-lg">No previous time reports available</div>
        <div class="text-gray-400 text-sm mt-2">Previous reports will appear here when available</div>
      </div>
    </div>

    <!-- Project Estimates Modal -->
    <div v-if="showProjectEstimatesModal" class="fixed inset-0 z-50 flex items-center justify-center">
      <div class="fixed inset-0 bg-black/50" @click="closeProjectEstimatesModal"></div>
      <div class="relative z-10 w-full max-w-lg rounded-lg bg-white p-6 shadow-lg">
        <div class="flex items-center justify-between border-b pb-3">
          <h3 class="text-lg font-semibold text-gray-800">Project Estimates</h3>
          <button type="button" class="text-gray-500 hover:text-gray-700" @click="closeProjectEstimatesModal">
            ✕
          </button>
        </div>
        <div class="mt-4">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="text-gray-600">
                <th class="py-2">Estimate</th>
                <th class="py-2">Range</th>
                <th class="py-2 text-right">Hours</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in projectEstimateRows" :key="row.key" class="border-t">
                <td class="py-2">{{ row.label }}</td>
                <td class="py-2 text-gray-500">{{ row.range || '-' }}</td>
                <td class="py-2 text-right">{{ row.value.toFixed(1) }}h</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="mt-6 flex justify-end">
          <button type="button" class="btn btn-primary" @click="closeProjectEstimatesModal">Close</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import api from '@/services/request-interceptor';
import NotesSection from '@/components/NotesSection.vue';
import OriginalNotesSection from '@/components/OriginalNotesSection.vue';


interface TimeReportRow {
  taskId: number | null;
  taskTitle: string;
  userId: number | null;
  userName: string | null;
  userEmail: string | null;
  timeFromTimeLogsMinutes: number;
  timeFromTimersMinutes: number;
  totalMinutes: number;
  isBillable: boolean;
  moveToNextMonth?: boolean;
  timeLogNotes: string[];
  childRows?: TimeReportRow[] | null;
  totalSpentTimeOverallFromTasks?: number;
  totalEstimatedTimeOverallFromTasks?: number;
  totalEstimatedTimeOverallFromProject?: number;
  totalInvoicedHoursOverall?: number;
  taskStatus?: string;
}

interface TaskGroup {
  key: string;
  title: string | null;
  taskIds: number[];
  tasks: { id: number; title: string }[];
  totalSpentTimeOverallFromTasks: number;
  totalEstimatedTimeOverallFromTasks: number;
  totalEstimatedTimeOverallFromProject: number;
  totalInvoicedHoursOverall: number;
  taskStatus?: string;
}

interface ProjectEstimates {
  inspirationBoard: number;
  inspirationBoardRange?: string;
  cadAndDesign: number;
  cadAndDesignRange?: string;
  cadAndDesignEdits: number;
  cadAndDesignEditsRange?: string;
  productLinks: number;
  productLinksRange?: string;
  projectManagementAndOrdering: number;
  projectManagementAndOrderingRange?: string;
  elevationsAndDesignSchedule: number;
  elevationsAndDesignScheduleRange?: string;
  elevationEdits: number;
  elevationEditsRange?: string;
  slabShopping: number;
  slabShoppingRange?: string;
  finishDetails: number;
  finishDetailsRange?: string;
  designProjectManagement: number;
  designProjectManagementRange?: string;
  delta: number;
}

interface TimeReport {
  projectId: number;
  discount: number;
  hourlyRate: number;
  totalAmount: number;
  totalEstimates: number;
  totalEstimatesFromProject: number;
  hoursRemaining: number;
  year: number;
  month: number;
  projectEstimates: ProjectEstimates;
  rows: TimeReportRow[];
  grandTotalMinutes: number;
}

interface Project {
  projectName: string;
  createdAt: string;
  managerName?: string;
}

interface PreviousReport {
  year: number;
  month: number;
  totalAmount: number;
  totalMinutesSpent: number;
  discount: number;
  originalEstimates: number;
}

export default {
  components: {
    NotesSection,
    OriginalNotesSection
  },
  setup() {
    const route = useRoute();
    const projectId = route.params.projectId as string;

    const isLoading = ref(true);
    const isSaving = ref(false);
    const project = ref<Project>({ projectName: '', createdAt: '' });
    const normalizeProjectEstimates = (value?: Partial<ProjectEstimates> | null): ProjectEstimates => ({
      inspirationBoard: value?.inspirationBoard ?? 0,
      inspirationBoardRange: value?.inspirationBoardRange ?? '',
      cadAndDesign: value?.cadAndDesign ?? 0,
      cadAndDesignRange: value?.cadAndDesignRange ?? '',
      cadAndDesignEdits: value?.cadAndDesignEdits ?? 0,
      cadAndDesignEditsRange: value?.cadAndDesignEditsRange ?? '',
      productLinks: value?.productLinks ?? 0,
      productLinksRange: value?.productLinksRange ?? '',
      projectManagementAndOrdering: value?.projectManagementAndOrdering ?? 0,
      projectManagementAndOrderingRange: value?.projectManagementAndOrderingRange ?? '',
      elevationsAndDesignSchedule: value?.elevationsAndDesignSchedule ?? 0,
      elevationsAndDesignScheduleRange: value?.elevationsAndDesignScheduleRange ?? '',
      elevationEdits: value?.elevationEdits ?? 0,
      elevationEditsRange: value?.elevationEditsRange ?? '',
      slabShopping: value?.slabShopping ?? 0,
      slabShoppingRange: value?.slabShoppingRange ?? '',
      finishDetails: value?.finishDetails ?? 0,
      finishDetailsRange: value?.finishDetailsRange ?? '',
      designProjectManagement: value?.designProjectManagement ?? 0,
      designProjectManagementRange: value?.designProjectManagementRange ?? '',
      delta: value?.delta ?? 0
    });
    const timeReport = ref<TimeReport>({
      projectId: parseInt(projectId),
      discount: 0,
      hourlyRate: 0,
      totalAmount: 0,
      totalEstimates: 0,
      totalEstimatesFromProject: 0,
      hoursRemaining: 0,
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
      projectEstimates: normalizeProjectEstimates(),
      rows: [],
      grandTotalMinutes: 0
    });

    const selectedYear = ref(new Date().getFullYear());
    const selectedMonth = ref(new Date().getMonth() + 1);
    const activeTab = ref('current');
    const originalTimeReport = ref<TimeReport>({
      projectId: parseInt(projectId),
      discount: 0,
      hourlyRate: 0,
      totalAmount: 0,
      totalEstimates: 0,
      totalEstimatesFromProject: 0,
      hoursRemaining: 0,
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
      projectEstimates: normalizeProjectEstimates(),
      rows: [],
      grandTotalMinutes: 0
    });
    const previousReports = ref<PreviousReport[]>([]);

    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const availableYears = computed(() => {
      const currentYear = new Date().getFullYear();
      const years: number[] = [];
      for (let i = currentYear + 5; i >= currentYear - 10; i--) {
        years.push(i);
      }
      return years;
    });

    const showPeriodDropdown = ref(false);
    const yearListRef = ref<HTMLElement | null>(null);
    const monthListRef = ref<HTMLElement | null>(null);
    const selectedYearRef = ref<any>(null);
    const selectedMonthRef = ref<any>(null);
    const periodStorageKey = `project-invoice-period-${projectId}`;

    const savePeriodToStorage = (year: number, month: number) => {
      try {
        localStorage.setItem(periodStorageKey, JSON.stringify({ year, month }));
      } catch (error) {
        console.warn('Unable to save period to local storage:', error);
      }
    };

    const loadPeriodFromStorage = () => {
      try {
        const raw = localStorage.getItem(periodStorageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (typeof parsed?.year === 'number' && typeof parsed?.month === 'number') {
          return { year: parsed.year, month: parsed.month };
        }
        return null;
      } catch (error) {
        console.warn('Unable to read period from local storage:', error);
        return null;
      }
    };

    const scrollToSelected = () => {
      nextTick(() => {
        if (selectedYearRef.value && yearListRef.value) {
          const container = yearListRef.value;
          const element = selectedYearRef.value;
          const containerHeight = container.clientHeight;
          const elementTop = element.offsetTop;
          const elementHeight = element.clientHeight;
          container.scrollTop = elementTop - (containerHeight / 2) + (elementHeight / 2);
        }
        if (selectedMonthRef.value && monthListRef.value) {
          const container = monthListRef.value;
          const element = selectedMonthRef.value;
          const containerHeight = container.clientHeight;
          const elementTop = element.offsetTop;
          const elementHeight = element.clientHeight;
          container.scrollTop = elementTop - (containerHeight / 2) + (elementHeight / 2);
        }
      });
    };

    const togglePeriodDropdown = () => {
      showPeriodDropdown.value = !showPeriodDropdown.value;
      if (showPeriodDropdown.value) {
        scrollToSelected();
      }
    };

    const closePeriodDropdown = () => {
      showPeriodDropdown.value = false;
    };

    const selectYear = (year: number) => {
      selectedYear.value = year;
      savePeriodToStorage(selectedYear.value, selectedMonth.value);
      loadTimeReport();
    };

    const selectMonth = (month: number) => {
      selectedMonth.value = month;
      savePeriodToStorage(selectedYear.value, selectedMonth.value);
      loadTimeReport();
      closePeriodDropdown();
    };

    const collectEditableRows = (rows: TimeReportRow[]) => {
      const editableRows: TimeReportRow[] = [];
      rows.forEach(row => {
        if (row.childRows && row.childRows.length > 0) {
          row.childRows.forEach(child => {
            if (child.taskId !== null && child.userId !== null) {
              editableRows.push(child);
            }
          });
          return;
        }
        if (row.taskId !== null && row.userId !== null) {
          editableRows.push(row);
        }
      });
      return editableRows;
    };

    const buildTaskGroups = (rows: TimeReportRow[]): TaskGroup[] => {
      const groups: TaskGroup[] = [];
      const ungroupedTasks = new Map<number, { id: number; title: string }>();

      rows.forEach((row, index) => {
        const childRows = row.childRows || [];
        if (childRows.length > 0) {
          const groupTasks = new Map<number, { id: number; title: string }>();
          childRows.forEach(child => {
            if (child.taskId !== null) {
              if (!groupTasks.has(child.taskId)) {
                groupTasks.set(child.taskId, {
                  id: child.taskId,
                  title: child.taskTitle
                });
              }
            }
          });

          groups.push({
            key: `group-${index}-${row.taskTitle}`,
            title: row.taskTitle || 'Category',
            taskIds: Array.from(groupTasks.keys()),
            tasks: Array.from(groupTasks.values()),
            totalSpentTimeOverallFromTasks: row.totalSpentTimeOverallFromTasks ?? 0,
            totalEstimatedTimeOverallFromTasks: row.totalEstimatedTimeOverallFromTasks ?? 0,
            totalEstimatedTimeOverallFromProject: row.totalEstimatedTimeOverallFromProject ?? 0,
            totalInvoicedHoursOverall: row.totalInvoicedHoursOverall ?? 0,
            taskStatus: row.taskStatus
          });
          return;
        }

        if (row.taskId !== null) {
          if (!ungroupedTasks.has(row.taskId)) {
            ungroupedTasks.set(row.taskId, {
              id: row.taskId,
              title: row.taskTitle
            });
          }
        }
      });

      if (ungroupedTasks.size > 0) {
        groups.push({
          key: 'ungrouped',
          title: null,
          taskIds: Array.from(ungroupedTasks.keys()),
          tasks: Array.from(ungroupedTasks.values()),
          totalSpentTimeOverallFromTasks: 0,
          totalEstimatedTimeOverallFromTasks: 0,
          totalEstimatedTimeOverallFromProject: 0,
          totalInvoicedHoursOverall: 0
        });
      }

      return groups;
    };

    const currentEditableRows = computed(() => collectEditableRows(timeReport.value.rows));
    const originalEditableRows = computed(() => collectEditableRows(originalTimeReport.value.rows));

    // Matrix layout computed properties
    const uniqueUsers = computed(() => {
      const users = new Map<number, { id: number; name: string; email: string }>();
      currentEditableRows.value.forEach(row => {
        if (row.userId !== null && !users.has(row.userId)) {
          users.set(row.userId, {
            id: row.userId,
            name: row.userName || 'Unknown',
            email: row.userEmail || ''
          });
        }
      });
      return Array.from(users.values());
    });

    const uniqueTasks = computed(() => {
      const tasks = new Map<number, { id: number; title: string }>();
      currentEditableRows.value.forEach(row => {
        if (row.taskId !== null && !tasks.has(row.taskId)) {
          tasks.set(row.taskId, {
            id: row.taskId,
            title: row.taskTitle
          });
        }
      });
      return Array.from(tasks.values());
    });

    const taskGroups = computed(() => buildTaskGroups(timeReport.value.rows));

    // Original report computed properties
    const originalUniqueUsers = computed(() => {
      const users = new Map<number, { id: number; name: string; email: string }>();
      originalEditableRows.value.forEach(row => {
        if (row.userId !== null && !users.has(row.userId)) {
          users.set(row.userId, {
            id: row.userId,
            name: row.userName || 'Unknown',
            email: row.userEmail || ''
          });
        }
      });
      return Array.from(users.values());
    });

    const originalUniqueTasks = computed(() => {
      const tasks = new Map<number, { id: number; title: string }>();
      originalEditableRows.value.forEach(row => {
        if (row.taskId !== null && !tasks.has(row.taskId)) {
          tasks.set(row.taskId, {
            id: row.taskId,
            title: row.taskTitle
          });
        }
      });
      return Array.from(tasks.values());
    });

    const originalTaskGroups = computed(() => buildTaskGroups(originalTimeReport.value.rows));

    // Previous reports computed properties
    const previousReportsTotalMinutes = computed(() => {
      return previousReports.value.reduce((total, report) => total + report.totalMinutesSpent, 0);
    });

    const previousReportsTotalAmount = computed(() => {
      return previousReports.value.reduce((total, report) => total + report.totalAmount, 0);
    });

    const previousReportsTotalEstimates = computed(() => {
      return previousReports.value.reduce((total, report) => total + report.originalEstimates, 0);
    });

    const showProjectEstimatesModal = ref(false);
    const activeProjectEstimates = computed(() =>
      activeTab.value === 'current' ? timeReport.value.projectEstimates : originalTimeReport.value.projectEstimates
    );
    const projectEstimateRows = computed(() => [
      { key: 'inspirationBoard', label: 'Inspiration Board', value: activeProjectEstimates.value.inspirationBoard, range: activeProjectEstimates.value.inspirationBoardRange },
      { key: 'cadAndDesign', label: 'CAD and Design', value: activeProjectEstimates.value.cadAndDesign, range: activeProjectEstimates.value.cadAndDesignRange },
      { key: 'cadAndDesignEdits', label: 'CAD and Design Edits', value: activeProjectEstimates.value.cadAndDesignEdits, range: activeProjectEstimates.value.cadAndDesignEditsRange },
      { key: 'productLinks', label: 'Product Links', value: activeProjectEstimates.value.productLinks, range: activeProjectEstimates.value.productLinksRange },
      { key: 'projectManagementAndOrdering', label: 'Project Management and Ordering', value: activeProjectEstimates.value.projectManagementAndOrdering, range: activeProjectEstimates.value.projectManagementAndOrderingRange },
      { key: 'elevationsAndDesignSchedule', label: 'Elevations and Design Schedule', value: activeProjectEstimates.value.elevationsAndDesignSchedule, range: activeProjectEstimates.value.elevationsAndDesignScheduleRange },
      { key: 'elevationEdits', label: 'Elevation Edits', value: activeProjectEstimates.value.elevationEdits, range: activeProjectEstimates.value.elevationEditsRange },
      { key: 'slabShopping', label: 'Slab Shopping', value: activeProjectEstimates.value.slabShopping, range: activeProjectEstimates.value.slabShoppingRange },
      { key: 'finishDetails', label: 'Finish Details', value: activeProjectEstimates.value.finishDetails, range: activeProjectEstimates.value.finishDetailsRange },
      { key: 'designProjectManagement', label: 'Design Project Management', value: activeProjectEstimates.value.designProjectManagement, range: activeProjectEstimates.value.designProjectManagementRange },
      { key: 'delta', label: 'Delta', value: activeProjectEstimates.value.delta, range: '' }
    ]);

    const openProjectEstimatesModal = () => {
      showProjectEstimatesModal.value = true;
    };

    const closeProjectEstimatesModal = () => {
      showProjectEstimatesModal.value = false;
    };

    const fetchProject = async () => {
      try {
        const response = await api.get(`/api/v1/projects/${projectId}`);
        project.value = {
          projectName: response.data.projectName,
          createdAt: response.data.createdAt,
          managerName: response.data.managerName
        };
      } catch (error) {
        console.error('Error fetching project:', error);
      }
    };

    const loadTimeReport = async () => {
      isLoading.value = true;
      try {
        const response = await api.get(`/api/v1/projects/${projectId}/time-report`, {
          params: {
            year: selectedYear.value,
            month: selectedMonth.value
          }
        });
        
        const responseData = response.data || {};
        timeReport.value = {
          ...responseData,
          year: selectedYear.value,
          month: selectedMonth.value,
          projectEstimates: normalizeProjectEstimates(responseData.projectEstimates)
        };
        
        // Update the selected values to match the response
        selectedYear.value = timeReport.value.year;
        selectedMonth.value = timeReport.value.month;
        savePeriodToStorage(selectedYear.value, selectedMonth.value);
        
        calculateGrandTotal();
        calculateTotalAmount();
      } catch (error) {
        console.error('Error loading time report:', error);
        // Initialize empty report if no data exists
        timeReport.value = {
          projectId: parseInt(projectId),
          discount: 0,
          hourlyRate: 0,
          totalAmount: 0,
          totalEstimates: 0,
          totalEstimatesFromProject: 0,
          hoursRemaining: 0,
          year: selectedYear.value,
          month: selectedMonth.value,
          projectEstimates: normalizeProjectEstimates(),
          rows: [],
          grandTotalMinutes: 0
        };
      } finally {
        isLoading.value = false;
      }
    };

    const loadOriginalTimeReport = async () => {
      try {
        const response = await api.get(`/api/v1/projects/${projectId}/time-report/original`, {
          params: {
            year: selectedYear.value,
            month: selectedMonth.value
          }
        });
        
        const responseData = response.data || {};
        originalTimeReport.value = {
          ...responseData,
          year: selectedYear.value,
          month: selectedMonth.value,
          projectEstimates: normalizeProjectEstimates(responseData.projectEstimates)
        };
      } catch (error) {
        console.error('Error loading original time report:', error);
        // Initialize empty report if no data exists
        originalTimeReport.value = {
          projectId: parseInt(projectId),
          discount: 0,
          hourlyRate: 0,
          totalAmount: 0,
          totalEstimates: 0,
          totalEstimatesFromProject: 0,
          hoursRemaining: 0,
          year: selectedYear.value,
          month: selectedMonth.value,
          projectEstimates: normalizeProjectEstimates(),
          rows: [],
          grandTotalMinutes: 0
        };
      }
    };

    const loadPreviousReports = async () => {
      try {
        const response = await api.get(`/api/v1/projects/${projectId}/time-reports/previous`, {
          params: {
            year: selectedYear.value,
            month: selectedMonth.value
          }
        });
        
        previousReports.value = response.data || [];
      } catch (error) {
        console.error('Error loading previous reports:', error);
        previousReports.value = [];
      }
    };

    const updateRowTotal = (index: number) => {
      const row = currentEditableRows.value[index];
      if (!row) return;
      row.totalMinutes = row.timeFromTimeLogsMinutes + row.timeFromTimersMinutes;
      calculateGrandTotal();
      calculateTotalAmount();
    };

    // Matrix layout methods
    const getTimeDataForTaskUser = (taskId: number, userId: number) => {
      return currentEditableRows.value.find(row => 
        row.taskId === taskId && row.userId === userId
      );
    };

    const updateTimeData = (taskId: number, userId: number) => {
      const row = getTimeDataForTaskUser(taskId, userId);
      if (row) {
        row.totalMinutes = row.timeFromTimeLogsMinutes + row.timeFromTimersMinutes;
        calculateGrandTotal();
        calculateTotalAmount();
      }
    };

    const getTaskTotal = (taskId: number) => {
      return currentEditableRows.value
        .filter(row => row.taskId === taskId)
        .reduce((total, row) => total + row.totalMinutes, 0);
    };

    const getTaskAmount = (taskId: number) => {
      return currentEditableRows.value
        .filter(row => row.taskId === taskId && row.isBillable)
        .reduce((total, row) => total + calculateRowAmount(row), 0);
    };

    const getUserTotal = (userId: number) => {
      return currentEditableRows.value
        .filter(row => row.userId === userId)
        .reduce((total, row) => total + row.totalMinutes, 0);
    };

    const getUserAmount = (userId: number) => {
      return currentEditableRows.value
        .filter(row => row.userId === userId && row.isBillable)
        .reduce((total, row) => total + calculateRowAmount(row), 0);
    };

    const getTaskNotes = (taskId: number) => {
      const notes: string[] = [];
      currentEditableRows.value
        .filter(row => row.taskId === taskId)
        .forEach(row => {
          if (row.timeLogNotes && row.timeLogNotes.length > 0) {
            notes.push(...row.timeLogNotes);
          }
        });
      return notes;
    };

    const getGroupUserTotal = (group: TaskGroup, userId: number) => {
      return currentEditableRows.value
        .filter(row => row.userId === userId && group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + row.totalMinutes, 0);
    };

    const getGroupUserAmount = (group: TaskGroup, userId: number) => {
      return currentEditableRows.value
        .filter(row => row.userId === userId && row.isBillable && group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + calculateRowAmount(row), 0);
    };

    const getGroupCurrentMonthHours = (group: TaskGroup) => {
      const minutes = currentEditableRows.value
        .filter(row => group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + row.totalMinutes, 0);
      return minutes / 60;
    };

    const getGroupInvoicedHoursOverall = (group: TaskGroup) => {
      return group.totalInvoicedHoursOverall + getGroupCurrentMonthHours(group);
    };

    const getGroupTotal = (group: TaskGroup) => {
      return currentEditableRows.value
        .filter(row => group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + row.totalMinutes, 0);
    };

    const getGroupAmount = (group: TaskGroup) => {
      return currentEditableRows.value
        .filter(row => row.isBillable && group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + calculateRowAmount(row), 0);
    };


    // Original report methods
    const getOriginalTimeDataForTaskUser = (taskId: number, userId: number) => {
      return originalEditableRows.value.find(row => 
        row.taskId === taskId && row.userId === userId
      );
    };

    const getOriginalTaskTotal = (taskId: number) => {
      return originalEditableRows.value
        .filter(row => row.taskId === taskId)
        .reduce((total, row) => total + row.totalMinutes, 0);
    };

    const getOriginalTaskAmount = (taskId: number) => {
      return originalEditableRows.value
        .filter(row => row.taskId === taskId && row.isBillable)
        .reduce((total, row) => total + calculateOriginalRowAmount(row), 0);
    };

    const getOriginalUserTotal = (userId: number) => {
      return originalEditableRows.value
        .filter(row => row.userId === userId)
        .reduce((total, row) => total + row.totalMinutes, 0);
    };

    const getOriginalUserAmount = (userId: number) => {
      return originalEditableRows.value
        .filter(row => row.userId === userId && row.isBillable)
        .reduce((total, row) => total + calculateOriginalRowAmount(row), 0);
    };

    const getOriginalTaskNotes = (taskId: number) => {
      const notes: string[] = [];
      originalEditableRows.value
        .filter(row => row.taskId === taskId)
        .forEach(row => {
          if (row.timeLogNotes && row.timeLogNotes.length > 0) {
            notes.push(...row.timeLogNotes);
          }
        });
      return notes;
    };

    const getOriginalGroupUserTotal = (group: TaskGroup, userId: number) => {
      return originalEditableRows.value
        .filter(row => row.userId === userId && group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + row.totalMinutes, 0);
    };

    const getOriginalGroupUserAmount = (group: TaskGroup, userId: number) => {
      return originalEditableRows.value
        .filter(row => row.userId === userId && row.isBillable && group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + calculateOriginalRowAmount(row), 0);
    };

    const getOriginalGroupCurrentMonthHours = (group: TaskGroup) => {
      const minutes = originalEditableRows.value
        .filter(row => group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + row.totalMinutes, 0);
      return minutes / 60;
    };

    const getOriginalGroupInvoicedHoursOverall = (group: TaskGroup) => {
      return group.totalInvoicedHoursOverall + getOriginalGroupCurrentMonthHours(group);
    };

    const isTaskDelivered = (taskId: number, rows: TimeReportRow[]) => {
      return rows.some(row => row.taskId === taskId && row.taskStatus?.toLowerCase() === 'delivered');
    };

    const getOriginalGroupTotal = (group: TaskGroup) => {
      return originalEditableRows.value
        .filter(row => group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + row.totalMinutes, 0);
    };

    const getOriginalGroupAmount = (group: TaskGroup) => {
      return originalEditableRows.value
        .filter(row => row.isBillable && group.taskIds.includes(row.taskId ?? -1))
        .reduce((total, row) => total + calculateOriginalRowAmount(row), 0);
    };


    const calculateOriginalRowAmount = (row: TimeReportRow) => {
      if (!row.isBillable) return 0;
      const hours = row.totalMinutes / 60;
      const subtotal = hours * originalTimeReport.value.hourlyRate;
      const discountAmount = (subtotal * originalTimeReport.value.discount) / 100;
      return subtotal - discountAmount;
    };

    const calculateGrandTotal = () => {
      timeReport.value.grandTotalMinutes = currentEditableRows.value.reduce((total, row) => {
        return total + row.totalMinutes;
      }, 0);
    };

    const calculateTotalAmount = () => {
      const billableMinutes = currentEditableRows.value
        .filter(row => row.isBillable)
        .reduce((total, row) => total + row.totalMinutes, 0);
      
      const billableHours = billableMinutes / 60;
      const subtotal = billableHours * timeReport.value.hourlyRate;
      const discountAmount = (subtotal * timeReport.value.discount) / 100;
      timeReport.value.totalAmount = subtotal - discountAmount;
    };

    const calculateRowAmount = (row: TimeReportRow) => {
      if (!row.isBillable) return 0;
      const hours = row.totalMinutes / 60;
      const subtotal = hours * timeReport.value.hourlyRate;
      const discountAmount = (subtotal * timeReport.value.discount) / 100;
      return subtotal - discountAmount;
    };

    const saveTimeReport = async () => {
      isSaving.value = true;
      try {
        const rowsMissingTaskId = currentEditableRows.value.filter(row => row.taskId === null);
        if (rowsMissingTaskId.length > 0) {
          alert('Cannot save: one or more task rows are missing a task.');
          return;
        }

        const payload = {
          projectId: timeReport.value.projectId,
          year: timeReport.value.year,
          month: timeReport.value.month,
          discount: timeReport.value.discount,
          hourlyRate: timeReport.value.hourlyRate,
          totalAmount: timeReport.value.totalAmount,
          totalEstimates: timeReport.value.totalEstimates,
          rows: currentEditableRows.value
            .filter(row => row.taskId !== null)
            .map(row => ({
              ...row,
              moveToNextMonth: row.moveToNextMonth ?? false
            })), // Only child/main task rows with taskId (no categories)
          grandTotalMinutes: timeReport.value.grandTotalMinutes
        };

        const response = await api.post(`/api/v1/projects/${projectId}/time-report`, payload);

        if (response.status === 200) {
          alert('Time report saved successfully!');
        } else {
          throw new Error(response.data?.message || 'Failed to save time report');
        }
      } catch (error) {
        console.error('Error saving time report:', error);
        let errorMessage = 'Please try again.';
        if (error instanceof Error) {
          errorMessage = error.message || errorMessage;
        }
        alert(`Failed to save time report: ${errorMessage}`);
      } finally {
        isSaving.value = false;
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

    const formatHours = (minutes: number): string => {
      if (!minutes) return '0h 0m';
      
      // Round minutes to nearest whole number
      const roundedMinutes = Math.round(minutes);
      
      // Calculate hours and remaining minutes
      let hours = Math.floor(roundedMinutes / 60);
      let mins = roundedMinutes % 60;
      
      // If minutes round to 60, convert to additional hour
      if (mins === 60) {
        hours += 1;
        mins = 0;
      }
      
      return `${hours}h ${mins.toString().padStart(2, '0')}m`;
    };

    const formatHoursMinutes = (minutes: number): string => {
      if (!minutes) return '0:00';
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}:${mins.toString().padStart(2, '0')}`;
    };

    const parseHoursMinutes = (input: string): number => {
      if (!input || input.trim() === '') return 0;
      
      // Handle formats like "2:30", "2:5", "2", ":30", "30"
      const parts = input.trim().split(':');
      
      if (parts.length === 1) {
        // Just a number - treat as minutes if < 24, otherwise as hours
        const num = parseInt(parts[0]);
        if (isNaN(num)) return 0;
        return num < 24 ? num : num * 60;
      }
      
      if (parts.length === 2) {
        const hours = parseInt(parts[0]) || 0;
        const minutes = parseInt(parts[1]) || 0;
        return hours * 60 + minutes;
      }
      
      return 0;
    };

    const updateTimeLogsFromHoursMinutes = (taskId: number, userId: number, inputValue: string) => {
      const row = getTimeDataForTaskUser(taskId, userId);
      if (row) {
        row.timeFromTimeLogsMinutes = parseHoursMinutes(inputValue);
        updateTimeData(taskId, userId);
      }
    };

    const updateTimersFromHoursMinutes = (taskId: number, userId: number, inputValue: string) => {
      const row = getTimeDataForTaskUser(taskId, userId);
      if (row) {
        row.timeFromTimersMinutes = parseHoursMinutes(inputValue);
        updateTimeData(taskId, userId);
      }
    };

    // Watch for changes in hourly rate and discount to recalculate total amount
    watch([() => timeReport.value.hourlyRate, () => timeReport.value.discount], () => {
      calculateTotalAmount();
    });

    // Watch for tab changes to load reports when needed
    watch(activeTab, (newTab) => {
      if (newTab === 'original' && originalTimeReport.value.rows.length === 0) {
        loadOriginalTimeReport();
      } else if (newTab === 'previous' && previousReports.value.length === 0) {
        loadPreviousReports();
      }
    });

    onMounted(async () => {
      const storedPeriod = loadPeriodFromStorage();
      if (storedPeriod) {
        selectedYear.value = storedPeriod.year;
        selectedMonth.value = storedPeriod.month;
      } else {
        savePeriodToStorage(selectedYear.value, selectedMonth.value);
      }
      await fetchProject();
      await loadTimeReport();
      await loadOriginalTimeReport();
    });

    return {
      currentEditableRows,
      originalEditableRows,
      taskGroups,
      isLoading,
      isSaving,
      project,
      timeReport,
      originalTimeReport,
      previousReports,
      selectedYear,
      selectedMonth,
      activeTab,
      months,
      availableYears,
      showPeriodDropdown,
      togglePeriodDropdown,
      closePeriodDropdown,
      selectYear,
      selectMonth,
      yearListRef,
      monthListRef,
      selectedYearRef,
      selectedMonthRef,
      uniqueUsers,
      uniqueTasks,
      originalUniqueUsers,
      originalUniqueTasks,
      originalTaskGroups,
      previousReportsTotalMinutes,
      previousReportsTotalAmount,
      previousReportsTotalEstimates,
      showProjectEstimatesModal,
      projectEstimateRows,
      openProjectEstimatesModal,
      closeProjectEstimatesModal,
      loadTimeReport,
      loadOriginalTimeReport,
      loadPreviousReports,
      updateRowTotal,
      calculateRowAmount,
      saveTimeReport,
      formatDate,
      formatHours,
      getTimeDataForTaskUser,
      updateTimeData,
      getTaskTotal,
      getTaskAmount,
      getUserTotal,
      getUserAmount,
      getTaskNotes,
      getGroupUserTotal,
      getGroupUserAmount,
      getGroupTotal,
      getGroupAmount,
      getGroupInvoicedHoursOverall,
      isTaskDelivered,
      getOriginalTimeDataForTaskUser,
      getOriginalTaskTotal,
      getOriginalTaskAmount,
      getOriginalUserTotal,
      getOriginalUserAmount,
      getOriginalTaskNotes,
      getOriginalGroupUserTotal,
      getOriginalGroupUserAmount,
      getOriginalGroupTotal,
      getOriginalGroupAmount,
      getOriginalGroupInvoicedHoursOverall,
      calculateOriginalRowAmount,
      formatHoursMinutes,
      parseHoursMinutes,
      updateTimeLogsFromHoursMinutes,
      updateTimersFromHoursMinutes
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

tr {
  transition: background-color 0.2s ease;
}

input[type="number"] {
  max-width: 100px;
}

input[type="checkbox"] {
  cursor: pointer;
}

/* Matrix Grid Styling */
.matrix-grid {
  min-width: 800px;
}

.matrix-cell {
  min-height: 120px;
  transition: background-color 0.2s ease;
}

.matrix-cell:hover {
  background-color: #f9fafb;
}

.matrix-header {
  position: sticky;
  top: 0;
  z-index: 10;
}

.matrix-task-column {
  position: sticky;
  left: 0;
  z-index: 5;
  background-color: white;
  border-right: 2px solid #e5e7eb;
}

.matrix-total-column {
  background-color: #f3f4f6;
  border-left: 2px solid #e5e7eb;
}

.matrix-notes-column {
  background-color: #f8fafc;
  border-left: 2px solid #e5e7eb;
  min-height: 120px;
}


/* Responsive table */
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
  
  .matrix-grid {
    min-width: 600px;
  }
  
  .w-64 {
    width: 12rem;
  }
  
  .w-32 {
    width: 8rem;
  }
  
  .w-24 {
    width: 6rem;
  }
}
</style>
