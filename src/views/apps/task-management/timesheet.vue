<template>
    <div>
        <div class="panel">
            <div class="flex justify-between flex-wrap gap-4 mb-5 items-center">
                <h5 class="font-semibold text-lg dark:text-white-light">Timesheet</h5>
                <div class="flex flex-wrap items-center gap-4">
                    <!-- View mode: label outside, control block aligned with other controls -->
                    <div class="flex items-center gap-2">
                        <span class="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">View</span>
                        <div
                            class="flex items-center gap-4 px-4 h-10 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 whitespace-nowrap"
                        >
                            <label class="inline-flex items-center gap-2 cursor-pointer select-none">
                                <input
                                    type="radio"
                                    v-model="viewMode"
                                    value="weekly"
                                    class="form-radio text-primary"
                                    @change="onViewModeChange"
                                />
                                <span class="text-sm text-gray-700 dark:text-gray-300">Weekly</span>
                            </label>
                            <label class="inline-flex items-center gap-2 cursor-pointer select-none">
                                <input
                                    type="radio"
                                    v-model="viewMode"
                                    value="daily"
                                    class="form-radio text-primary"
                                    @change="onViewModeChange"
                                />
                                <span class="text-sm text-gray-700 dark:text-gray-300">Daily</span>
                            </label>
                        </div>
                    </div>
                    <!-- Select week: label outside, vertically aligned with 'View' -->
                    <div class="flex items-center gap-2">
                        <span class="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">Select Week:</span>
                        <select
                            v-model="selectedWeek"
                            class="form-select w-auto min-w-[200px]"
                            @change="onWeekSelectChange"
                        >
                            <template v-for="(option, index) in weekOptions" :key="index">
                                <optgroup v-if="option.type === 'year'" :label="`${option.year}`"></optgroup>
                                <option v-else-if="option.type !== 'loadMore'" :value="option.value">
                                    {{ option.label }}
                                </option>
                                <option v-else-if="option.type === 'loadMore'" value="__LOAD_MORE__" class="load-more-option">
                                    ⬇ Load More Weeks...
                                </option>
                            </template>
                        </select>
                    </div>
                    <button
                        type="button"
                        class="btn btn-primary"
                        @click="openAddTimerModal"
                    >
                        Add New Timer
                    </button>
                </div>
            </div>

            <!-- Loading State -->
            <div v-if="loading" class="flex justify-center items-center py-10">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>

            <!-- Tasks List -->
            <div v-else>
                <!-- Weekly view: single table -->
                <div v-if="viewMode === 'weekly'" class="table-responsive">
                    <table class="table-hover">
                        <thead>
                            <tr>
                                <th class="whitespace-nowrap">Task Number</th>
                                <th class="whitespace-nowrap">Title</th>
                                <th class="whitespace-nowrap hidden md:table-cell">Project</th>
                                <th class="whitespace-nowrap">Status</th>
                                <th class="whitespace-nowrap hidden lg:table-cell">Priority</th>
                                <th class="whitespace-nowrap">Total Time</th>
                                <th class="whitespace-nowrap">Session</th>
                                <th class="whitespace-nowrap hidden sm:table-cell">Timer</th>
                                <th class="whitespace-nowrap">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="task in tasksForTable" :key="task.id" class="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td class="whitespace-nowrap">{{ task.taskNumber || 'N/A' }}</td>
                                <td>
                                    <div class="font-semibold">{{ task.title }}</div>
                                    <div class="text-xs text-gray-500 dark:text-gray-400 md:hidden">{{ task.projectName || 'N/A' }}</div>
                                    <div class="text-xs text-gray-500 dark:text-gray-400">{{ task.summary || '' }}</div>
                                </td>
                                <td class="hidden md:table-cell">{{ task.projectName || 'N/A' }}</td>
                                <td>
                                    <span class="status-badge" :class="getStatusClass(task.status)">{{ task.status }}</span>
                                </td>
                                <td class="hidden lg:table-cell">
                                    <span class="priority-badge" :class="getPriorityClass(task.priority)">{{ task.priority }}</span>
                                </td>
                                <td class="whitespace-nowrap">
                                    <div class="font-mono text-base md:text-lg font-semibold text-primary">{{ formatTimeSpent(task) }}</div>
                                </td>
                                <td class="whitespace-nowrap min-w-[70px]">
                                    <div v-if="task.isTimerActive || (task.activeTimerTime && task.activeTimerTime > 0)" class="font-mono text-sm md:text-base font-semibold text-success">{{ formatActiveTimerTime(task) }}</div>
                                    <span v-else class="text-xs text-gray-500">—</span>
                                </td>
                                <td class="hidden sm:table-cell min-w-[80px]">
                                    <div v-if="task.isTimerActive" class="flex items-center gap-2">
                                        <div class="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                                        <span class="text-xs text-red-500">Running</span>
                                    </div>
                                    <span v-else class="text-xs text-gray-500">Stopped</span>
                                </td>
                                <td class="whitespace-nowrap">
                                    <div class="flex gap-2 items-center">
                                        <button type="button" class="btn btn-sm min-w-[60px]" :class="task.isTimerActive ? 'btn-danger' : 'btn-primary'" :disabled="loading || timerLoading[task.id]" @click="toggleTimer(task)">
                                            <span v-if="timerLoading[task.id]" class="animate-spin">⏳</span>
                                            <span v-else>{{ task.isTimerActive ? 'Stop' : 'Start' }}</span>
                                        </button>
                                        <button v-if="task.isTimerActive" type="button" class="btn btn-sm btn-outline-warning" @click="openActiveTimerNotesModal(task)" :title="task.activeTimerNotes && task.activeTimerNotes.trim() ? 'Edit Note for Active Timer' : 'Add Note for Active Timer'">
                                            {{ task.activeTimerNotes && task.activeTimerNotes.trim() ? 'Edit Note' : 'Add Note' }}
                                        </button>
                                        <button type="button" class="btn btn-sm btn-outline-info" @click="openTimeLogModal(task)" title="View Time Logs">Log Time</button>
                                        <button v-if="tasksWithTimerHistory.has(task.id)" type="button" class="btn btn-sm btn-outline-success" @click="openTimerHistoryModal(task)" title="View Time History">View Time History</button>
                                    </div>
                                </td>
                            </tr>
                            <tr v-if="tasksForTable.length === 0">
                                <td colspan="9" class="text-center py-10 text-gray-500">No tasks found</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Daily view: one section per day (day header + tasks table + total) -->
                <div v-else class="space-y-6">
                    <template v-for="day in dailyViewDays" :key="day.date">
                        <div class="daily-day-section">
                            <div class="mb-2 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700/60 text-sm font-semibold text-gray-800 dark:text-gray-200">
                                {{ day.dayHeader }}
                            </div>
                            <div class="table-responsive">
                                <table class="table-hover">
                                    <thead>
                                        <tr>
                                            <th class="whitespace-nowrap">Task Number</th>
                                            <th class="whitespace-nowrap">Title</th>
                                            <th class="whitespace-nowrap hidden md:table-cell">Project</th>
                                            <th class="whitespace-nowrap">Status</th>
                                            <th class="whitespace-nowrap hidden lg:table-cell">Priority</th>
                                            <th class="whitespace-nowrap">Total Time</th>
                                            <th class="whitespace-nowrap">Session</th>
                                            <th class="whitespace-nowrap hidden sm:table-cell">Timer</th>
                                            <th class="whitespace-nowrap">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-for="task in day.tasks" :key="`${day.date}-${task.id}`" class="hover:bg-gray-50 dark:hover:bg-gray-700">
                                            <td class="whitespace-nowrap">{{ task.taskNumber || 'N/A' }}</td>
                                            <td>
                                                <div class="font-semibold">{{ task.title }}</div>
                                                <div class="text-xs text-gray-500 dark:text-gray-400 md:hidden">{{ task.projectName || 'N/A' }}</div>
                                                <div class="text-xs text-gray-500 dark:text-gray-400">{{ task.summary || '' }}</div>
                                            </td>
                                            <td class="hidden md:table-cell">{{ task.projectName || 'N/A' }}</td>
                                            <td>
                                                <span class="status-badge" :class="getStatusClass(task.status)">{{ task.status }}</span>
                                            </td>
                                            <td class="hidden lg:table-cell">
                                                <span class="priority-badge" :class="getPriorityClass(task.priority)">{{ task.priority }}</span>
                                            </td>
                                            <td class="whitespace-nowrap">
                                                <div class="font-mono text-base md:text-lg font-semibold text-primary">{{ formatTimeSpent(task) }}</div>
                                            </td>
                                            <td class="whitespace-nowrap min-w-[70px]">
                                                <div v-if="task.isTimerActive || (task.activeTimerTime && task.activeTimerTime > 0)" class="font-mono text-sm md:text-base font-semibold text-success">{{ formatActiveTimerTime(task) }}</div>
                                                <span v-else class="text-xs text-gray-500">—</span>
                                            </td>
                                            <td class="hidden sm:table-cell min-w-[80px]">
                                                <div v-if="task.isTimerActive" class="flex items-center gap-2">
                                                    <div class="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                                                    <span class="text-xs text-red-500">Running</span>
                                                </div>
                                                <span v-else class="text-xs text-gray-500">Stopped</span>
                                            </td>
                                            <td class="whitespace-nowrap">
                                                <div class="flex gap-2 items-center">
                                                    <button type="button" class="btn btn-sm min-w-[60px]" :class="task.isTimerActive ? 'btn-danger' : 'btn-primary'" :disabled="loading || timerLoading[task.id]" @click="toggleTimer(task)">
                                                        <span v-if="timerLoading[task.id]" class="animate-spin">⏳</span>
                                                        <span v-else>{{ task.isTimerActive ? 'Stop' : 'Start' }}</span>
                                                    </button>
                                                    <button v-if="task.isTimerActive" type="button" class="btn btn-sm btn-outline-warning" @click="openActiveTimerNotesModal(task)" :title="task.activeTimerNotes && task.activeTimerNotes.trim() ? 'Edit Note for Active Timer' : 'Add Note for Active Timer'">
                                                        {{ task.activeTimerNotes && task.activeTimerNotes.trim() ? 'Edit Note' : 'Add Note' }}
                                                    </button>
                                                    <button type="button" class="btn btn-sm btn-outline-info" @click="openTimeLogModal(task)" title="View Time Logs">Log Time</button>
                                                    <button v-if="tasksWithTimerHistory.has(task.id)" type="button" class="btn btn-sm btn-outline-success" @click="openTimerHistoryModal(task)" title="View Time History">View Time History</button>
                                                </div>
                                            </td>
                                        </tr>
                                        <tr v-if="day.tasks.length === 0">
                                            <td colspan="9" class="text-center py-6 text-gray-500">No tasks this day</td>
                                        </tr>
                                        <tr v-if="day.tasks.length > 0" class="bg-gray-50 dark:bg-gray-800/50 font-semibold">
                                            <td colspan="5" class="text-right py-2 pr-2 text-gray-700 dark:text-gray-300">Total</td>
                                            <td class="whitespace-nowrap font-mono text-primary py-2">{{ formatDayTotal(day.tasks) }}</td>
                                            <td colspan="3"></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </template>
                </div>
            </div>
        </div>

        <!-- Add New Timer Modal -->
        <div v-if="showTaskModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 overflow-y-auto">
            <div class="min-h-full flex items-start justify-center py-8 px-4" @click.self="closeAddTimerModal">
                <div class="w-full max-w-5xl bg-white dark:bg-[#0e1726] rounded-lg shadow-xl" @click.stop>
                    <AddNewTimer
                        @close="closeAddTimerModal"
                        @updated="handleTimerUpdated"
                    />
                </div>
            </div>
        </div>

        <!-- Time Logs Modal -->
        <div v-if="showTimeLogModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" @click.self="closeTimeLogModal">
            <div class="bg-white dark:bg-[#0e1726] rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                <!-- Modal Header -->
                <div class="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
                    <h3 class="text-xl font-semibold text-gray-800 dark:text-white-light">
                        Time Logs - {{ selectedTaskForLogs?.title }}
                    </h3>
                    <button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" @click="closeTimeLogModal">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <!-- Modal Body -->
                <div class="flex-1 overflow-y-auto p-6">
                    <!-- Add New Log Button -->
                    <div class="mb-4">
                        <button type="button" class="btn btn-primary btn-sm" @click="showAddTimeLogForm">
                            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                            </svg>
                            Add Time Log
                        </button>
                    </div>

                    <!-- Add/Edit Form -->
                    <div v-if="showAddEditForm" class="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                        <h4 class="text-lg font-semibold mb-4 text-gray-800 dark:text-white-light">
                            {{ editingTimeLog ? 'Edit Time Log' : 'Add Time Log' }}
                        </h4>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hours</label>
                                <input
                                    v-model.number="timeLogForm.hours"
                                    type="number"
                                    class="form-input"
                                    min="0"
                                    placeholder="0"
                                    @change="updateTotalMinutes"
                                />
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Minutes</label>
                                <input
                                    v-model.number="timeLogForm.minutes"
                                    type="number"
                                    class="form-input"
                                    min="0"
                                    max="59"
                                    placeholder="0"
                                    @change="updateTotalMinutes"
                                />
                            </div>
                        </div>
                        <div class="mt-4">
                            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Total Time (Minutes)</label>
                            <input
                                :value="timeLogForm.totalMinutes"
                                type="text"
                                class="form-input bg-gray-100 dark:bg-gray-700"
                                readonly
                            />
                        </div>
                        <div class="mt-4">
                            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description <span class="text-red-500">*</span></label>
                            <textarea
                                v-model="timeLogForm.description"
                                class="form-textarea"
                                rows="3"
                                placeholder="Enter description..."
                            ></textarea>
                        </div>
                        <div class="flex justify-end gap-2 mt-4">
                            <button type="button" class="btn btn-outline-secondary btn-sm" @click="cancelTimeLogForm">
                                Cancel
                            </button>
                            <button
                                type="button"
                                class="btn btn-primary btn-sm"
                                @click="saveTimeLog"
                                :disabled="!timeLogForm.totalMinutes || !timeLogForm.description.trim() || timeLogLoading"
                            >
                                <span v-if="timeLogLoading" class="animate-spin">⏳</span>
                                <span v-else>{{ editingTimeLog ? 'Update' : 'Save' }}</span>
                            </button>
                        </div>
                    </div>

                    <!-- Loading State -->
                    <div v-if="timeLogsLoading" class="flex justify-center items-center py-10">
                        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>

                    <!-- Time Logs List -->
                    <div v-else-if="timeLogs.length > 0" class="space-y-3">
                        <div
                            v-for="log in timeLogs"
                            :key="log.id"
                            class="p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md transition-shadow"
                        >
                            <div class="flex justify-between items-start">
                                <div class="flex-1">
                                    <div class="flex items-center gap-3 mb-2">
                                        <span class="font-mono text-lg font-semibold text-primary">
                                            {{ formatTimeFromMinutes(log.loggedTime) }}
                                        </span>
                                        <span class="text-xs text-gray-500 dark:text-gray-400">
                                            {{ formatDate(log.createdAt) }}
                                        </span>
                                    </div>
                                    <p class="text-sm text-gray-700 dark:text-gray-300">{{ log.description }}</p>
                                    <div v-if="log.createdByName" class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        Logged by: {{ log.createdByName }}
                                    </div>
                                </div>
                                <div class="flex gap-2 ml-4">
                                    <button
                                        type="button"
                                        class="btn btn-outline-primary btn-sm"
                                        @click="editTimeLog(log)"
                                        title="Edit"
                                    >
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                    </button>
                                    <button
                                        type="button"
                                        class="btn btn-outline-danger btn-sm"
                                        @click="confirmDeleteTimeLog(log)"
                                        title="Delete"
                                    >
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Empty State -->
                    <div v-else class="text-center py-10 text-gray-500 dark:text-gray-400">
                        No time logs found. Click "Add Time Log" to create one.
                    </div>

                    <!-- Pagination -->
                    <div v-if="totalTimeLogItems > timeLogPageSize" class="flex justify-between items-center mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div class="text-sm text-gray-500 dark:text-gray-400">
                            Showing {{ (timeLogCurrentPage - 1) * timeLogPageSize + 1 }} to {{ Math.min(timeLogCurrentPage * timeLogPageSize, totalTimeLogItems) }} of {{ totalTimeLogItems }} entries
                        </div>
                        <div class="flex gap-2">
                            <button
                                type="button"
                                class="btn btn-outline-primary btn-sm"
                                :disabled="timeLogCurrentPage === 0"
                                @click="changeTimeLogPage(timeLogCurrentPage - 1)"
                            >
                                Previous
                            </button>
                            <button
                                type="button"
                                class="btn btn-outline-primary btn-sm"
                                :disabled="timeLogCurrentPage * timeLogPageSize >= totalTimeLogItems"
                                @click="changeTimeLogPage(timeLogCurrentPage + 1)"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Active Timer Notes Modal -->
        <div v-if="showActiveTimerNotesModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" @click.self="closeActiveTimerNotesModal">
            <div class="bg-white dark:bg-[#0e1726] rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
                <!-- Modal Header -->
                <div class="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
                    <h3 class="text-xl font-semibold text-gray-800 dark:text-white-light">
                        Active Timer Notes - {{ selectedTaskForNotes?.title }}
                    </h3>
                    <button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" @click="closeActiveTimerNotesModal">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <!-- Modal Body -->
                <div class="flex-1 overflow-y-auto p-6">
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Notes for Current Timer Session
                        </label>
                        <textarea
                            v-model="activeTimerNotesForm"
                            class="form-textarea w-full"
                            rows="6"
                            placeholder="Write your notes here..."
                        ></textarea>
                    </div>
                    <div class="flex justify-end gap-2">
                        <button type="button" class="btn btn-outline-secondary" @click="closeActiveTimerNotesModal">
                            Cancel
                        </button>
                        <button
                            type="button"
                            class="btn btn-primary"
                            @click="saveActiveTimerNotes"
                            :disabled="activeTimerNotesLoading"
                        >
                            <span v-if="activeTimerNotesLoading" class="animate-spin mr-2">⏳</span>
                            <span>Save Note</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Timer History Modal -->
        <div v-if="showTimerHistoryModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" @click.self="closeTimerHistoryModal">
            <div class="bg-white dark:bg-[#0e1726] rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                <!-- Modal Header -->
                <div class="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
                    <h3 class="text-xl font-semibold text-gray-800 dark:text-white-light">
                        Time History - {{ selectedTaskForHistory?.title }}
                    </h3>
                    <button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" @click="closeTimerHistoryModal">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <!-- Modal Body -->
                <div class="flex-1 overflow-y-auto p-6">
                    <!-- Loading State -->
                    <div v-if="timerHistoryLoading" class="flex justify-center items-center py-10">
                        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>

                    <!-- Time History List -->
                    <div v-else-if="notesHistoryEntries.length > 0" class="space-y-4">
                        <div
                            v-for="entry in notesHistoryEntries"
                            :key="entry.id"
                            class="p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md transition-shadow"
                        >
                            <div v-if="entry.source === 'timer'">
                                <div class="flex justify-between items-start mb-3 gap-3">
                                    <div class="flex-1">
                                        <div class="flex items-center gap-3 mb-2">
                                            <span class="font-mono text-lg font-semibold text-primary">
                                                {{ formatTimeFromMinutes(entry.timer.spentTime || 0) }}
                                            </span>
                                            <span class="text-xs text-gray-500 dark:text-gray-400">
                                                {{ formatDate(entry.timer.startTime) }} - {{ entry.timer.endTime ? formatDate(entry.timer.endTime) : 'Running' }}
                                            </span>
                                        </div>
                                        <div v-if="entry.timer.createdByName" class="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                            Created by: {{ entry.timer.createdByName }}
                                        </div>
                                        <div v-if="entry.timer.updatedByName && entry.timer.updatedByName !== entry.timer.createdByName" class="text-xs text-gray-500 dark:text-gray-400">
                                            Updated by: {{ entry.timer.updatedByName }}
                                        </div>
                                    </div>
                                    <div class="flex gap-2">
                                        <span class="badge bg-primary/10 text-primary border border-primary/20">Timer</span>
                                        <button
                                            type="button"
                                            class="btn btn-outline-danger btn-sm"
                                            @click="confirmDeleteTimerEntry(entry.timer.id)"
                                            :disabled="savingTimerNotes[entry.timer.id]"
                                            title="Delete Timer"
                                        >
                                            <svg class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                            Delete Timer
                                        </button>
                                    </div>
                                </div>

                                <div class="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Notes:
                                    </label>
                                    <div v-if="editingTimerNotes[entry.timer.id] !== undefined" class="space-y-2">
                                        <textarea
                                            v-model="editingTimerNotes[entry.timer.id]"
                                            class="form-textarea w-full"
                                            rows="3"
                                            placeholder="Write your notes here..."
                                        ></textarea>
                                        <div class="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                class="btn btn-outline-secondary btn-sm"
                                                @click="cancelEditTimerNotes(entry.timer.id)"
                                                :disabled="savingTimerNotes[entry.timer.id]"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                class="btn btn-primary btn-sm"
                                                @click="saveTimerNotes(entry.timer.id)"
                                                :disabled="savingTimerNotes[entry.timer.id]"
                                            >
                                                <span v-if="savingTimerNotes[entry.timer.id]" class="animate-spin mr-2">⏳</span>
                                                <span>Save</span>
                                            </button>
                                        </div>
                                    </div>
                                    <div v-else>
                                        <p v-if="entry.timer.notes && entry.timer.notes.trim()" class="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{{ entry.timer.notes }}</p>
                                        <p v-else class="text-sm text-gray-400 dark:text-gray-500 italic">No notes</p>
                                        <div class="flex gap-2 mt-2">
                                            <button
                                                type="button"
                                                class="btn btn-outline-primary btn-sm"
                                                @click="startEditTimerNotes(entry.timer.id, entry.timer.notes || '')"
                                                :title="entry.timer.notes && entry.timer.notes.trim() ? 'Edit Note' : 'Add Note'"
                                            >
                                                <svg v-if="entry.timer.notes && entry.timer.notes.trim()" class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                                <svg v-else class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                                                </svg>
                                                {{ entry.timer.notes && entry.timer.notes.trim() ? 'Edit Note' : 'Add Note' }}
                                            </button>
                                            <button
                                                v-if="entry.timer.notes && entry.timer.notes.trim()"
                                                type="button"
                                                class="btn btn-outline-danger btn-sm"
                                                @click="confirmDeleteTimerNotes(entry.timer.id)"
                                                title="Delete Note"
                                                :disabled="savingTimerNotes[entry.timer.id]"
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

                            <div v-else class="space-y-3">
                                <div class="flex justify-between items-start gap-3">
                                    <div class="flex-1">
                                        <div class="flex items-center gap-3 mb-2">
                                            <span class="font-mono text-lg font-semibold text-primary">
                                                {{ formatTimeFromMinutes(entry.timeLog.loggedTime) }}
                                            </span>
                                            <span class="text-xs text-gray-500 dark:text-gray-400">
                                                {{ formatDate(entry.timeLog.createdAt) }}
                                            </span>
                                        </div>
                                        <div v-if="entry.timeLog.createdByName" class="text-xs text-gray-500 dark:text-gray-400">
                                            Logged by: {{ entry.timeLog.createdByName }}
                                        </div>
                                    </div>
                                    <div class="flex gap-2">
                                        <span class="badge bg-info/10 text-info border border-info/20">Time Log</span>
                                        <button
                                            type="button"
                                            class="btn btn-outline-primary btn-sm"
                                            @click="startEditHistoryTimeLog(entry.timeLog)"
                                            title="Edit Time Log"
                                        >
                                            <svg class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            class="btn btn-outline-danger btn-sm"
                                            @click="confirmDeleteHistoryTimeLog(entry.timeLog)"
                                            :disabled="historyTimeLogLoading"
                                            title="Delete Time Log"
                                        >
                                            <svg class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                                <div class="pt-3 border-t border-gray-200 dark:border-gray-700">
                                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Notes:
                                    </label>
                                    <div v-if="editingHistoryTimeLog?.id === entry.timeLog.id" class="space-y-4">
                                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hours</label>
                                                <input
                                                    v-model.number="historyTimeLogForm.hours"
                                                    type="number"
                                                    class="form-input"
                                                    min="0"
                                                    placeholder="0"
                                                    @change="updateHistoryTimeLogTotalMinutes"
                                                />
                                            </div>
                                            <div>
                                                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Minutes</label>
                                                <input
                                                    v-model.number="historyTimeLogForm.minutes"
                                                    type="number"
                                                    class="form-input"
                                                    min="0"
                                                    max="59"
                                                    placeholder="0"
                                                    @change="updateHistoryTimeLogTotalMinutes"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Total Time (Minutes)</label>
                                            <input
                                                :value="historyTimeLogForm.totalMinutes"
                                                type="text"
                                                class="form-input bg-gray-100 dark:bg-gray-700"
                                                readonly
                                            />
                                        </div>
                                        <div>
                                            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description <span class="text-red-500">*</span></label>
                                            <textarea
                                                v-model="historyTimeLogForm.description"
                                                class="form-textarea"
                                                rows="3"
                                                placeholder="Enter description..."
                                            ></textarea>
                                        </div>
                                        <div class="flex justify-end gap-2">
                                            <button type="button" class="btn btn-outline-secondary btn-sm" @click="cancelEditHistoryTimeLog">
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                class="btn btn-primary btn-sm"
                                                @click="saveHistoryTimeLog"
                                                :disabled="!historyTimeLogForm.totalMinutes || !historyTimeLogForm.description.trim() || historyTimeLogLoading"
                                            >
                                                <span v-if="historyTimeLogLoading" class="animate-spin">⏳</span>
                                                <span v-else>Update</span>
                                            </button>
                                        </div>
                                    </div>
                                    <div v-else>
                                        <p v-if="entry.timeLog.description && entry.timeLog.description.trim()" class="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{{ entry.timeLog.description }}</p>
                                        <p v-else class="text-sm text-gray-400 dark:text-gray-500 italic">No notes</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Empty State -->
                    <div v-else class="text-center py-10 text-gray-500 dark:text-gray-400">
                        No time history found.
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';
import Swal from 'sweetalert2';
import AddNewTimer from './AddNewTimer.vue';

useMeta({ title: 'Timesheet' });

// Interfaces
interface Task {
    id: number;
    taskNumber?: string;
    title: string;
    summary?: string;
    projectName?: string;
    status: string;
    priority: string;
    spentTime: number; 
    activeTimerTime?: number; 
    isTimerActive: boolean;
    activeTimerId?: number;
    activeTimerNotes?: string;
}

interface DailyTaskApiItem {
    date: string;
    projectId: number;
    projectName: string;
    managerId: number;
    managerName: string;
    id: number;
    title: string;
    taskNumber: string;
    assignedToId: number;
    assignedToName: string;
    startDate: string;
    dueDate: string;
    estimatedTime: number;
    actualEstimatedTime: number;
    status: string;
    priority: string;
    spentTimeToday: number;
    isTimerActive: boolean;
    activeTimerTime: number;
    activeTimerId: number;
    activeTimerNotes: string;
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

interface TimeLogsResponse {
    totalItems: number;
    timeLogs: TimeLog[];
}

interface TimeLogForm {
    hours: number;
    minutes: number;
    totalMinutes: number;
    description: string;
}

interface TimerHistory {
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
    spentTime: number | null;
    notes: string | null;
}

type NotesHistoryEntry =
    | { id: string; source: 'timer'; sortTimestamp: number; sortId: number; timer: TimerHistory }
    | { id: string; source: 'timeLog'; sortTimestamp: number; sortId: number; timeLog: TimeLog };

const createEmptyTimeLogForm = (): TimeLogForm => ({
    hours: 0,
    minutes: 0,
    totalMinutes: 0,
    description: '',
});

const showTaskModal = ref(false);

// Store active timer info: { startTime: Date, intervalId: number }
const activeTimers = ref<Record<number, { startTime: Date; intervalId: number }>>({});
const timerUpdateTrigger = ref(0);

// Reactive state
const tasks = ref<Task[]>([]);
const loading = ref(false);
const timerLoading = ref<Record<number, boolean>>({});
const currentPage = ref(1);
const pageSize = ref(10);
const totalItems = ref(0);

// Weekly View State
const selectedWeek = ref('');
const weekStartDate = ref('');
const weekEndDate = ref('');
const weeksToLoad = ref(52); // Start with 52 weeks (1 year), load more on demand

// View mode: 'daily' (default) or 'weekly'
const viewMode = ref<'weekly' | 'daily'>('daily');
// Daily view: cache from GET /api/v1/projects/daily-tasks (flat list in API order)
const dailyTasksCache = ref<DailyTaskApiItem[]>([]);

// Time Logs Modal State
const showTimeLogModal = ref(false);
const selectedTaskForLogs = ref<Task | null>(null);
const timeLogs = ref<TimeLog[]>([]);
const totalTimeLogItems = ref(0);
const timeLogsLoading = ref(false);
const timeLogLoading = ref(false);
const showAddEditForm = ref(false);
const editingTimeLog = ref<TimeLog | null>(null);
const timeLogCurrentPage = ref(0);
const timeLogPageSize = ref(10);
const timeLogForm = ref<TimeLogForm>(createEmptyTimeLogForm());

// Active Timer Notes Modal State
const showActiveTimerNotesModal = ref(false);
const selectedTaskForNotes = ref<Task | null>(null);
const activeTimerNotesForm = ref('');
const activeTimerNotesLoading = ref(false);

// Timer History Modal State
const showTimerHistoryModal = ref(false);
const selectedTaskForHistory = ref<Task | null>(null);
const timerHistory = ref<TimerHistory[]>([]);
const timeLogNotesHistory = ref<TimeLog[]>([]);
const timerHistoryLoading = ref(false);
const editingHistoryTimeLog = ref<TimeLog | null>(null);
const historyTimeLogForm = ref<TimeLogForm>(createEmptyTimeLogForm());
const historyTimeLogLoading = ref(false);
const editingTimerNotes = ref<Record<number, string>>({});
const savingTimerNotes = ref<Record<number, boolean>>({});
const tasksWithTimerHistory = ref<Set<number>>(new Set());

// Normalize API date (e.g. "Mar 7" or "2026-03-07") to YYYY-MM-DD for comparison
const normalizeApiDateToYMD = (apiDateStr: string, yearFromSelectedDay: number): string => {
    if (!apiDateStr) return '';
    const s = apiDateStr.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const months: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
    const parts = s.split(/\s+/);
    if (parts.length >= 2) {
        const month = months[parts[0]];
        const day = parseInt(parts[1], 10);
        if (month !== undefined && !isNaN(day)) {
            const d = new Date(yearFromSelectedDay, month, day);
            return formatDateForAPI(d);
        }
    }
    return '';
};

const mapDailyTaskToTask = (task: DailyTaskApiItem): Task => ({
    id: task.id || 0,
    taskNumber: task.taskNumber || 'N/A',
    title: task.title || '',
    summary: '',
    projectName: task.projectName || 'N/A',
    status: task.status || 'To do',
    priority: task.priority ?? 'medium',
    spentTime: task.spentTimeToday !== undefined ? task.spentTimeToday : 0,
    activeTimerTime: task.activeTimerTime !== undefined ? task.activeTimerTime : 0,
    isTimerActive: !!task.isTimerActive,
    activeTimerId: task.activeTimerId,
    activeTimerNotes: task.activeTimerNotes || '',
});

// Helper: pick daily-tasks for a single day and map to Task while preserving API order
const flattenDailyTasksForDay = (cache: DailyTaskApiItem[], date: string): Task[] => {
    const year = date.length >= 4 ? parseInt(date.slice(0, 4), 10) : new Date().getFullYear();
    return cache
        .filter((task) => normalizeApiDateToYMD(task.date, year) === date)
        .map(mapDailyTaskToTask);
};

// Sync active timer intervals for a task list (used by both weekly and daily fetch)
const syncActiveTimersForTaskList = (taskList: Task[]) => {
    const nextActiveTimerIds = new Set<number>();
    taskList.forEach((task) => {
        if (task.isTimerActive) nextActiveTimerIds.add(task.id);
    });
    Object.keys(activeTimers.value).forEach((idStr) => {
        const id = Number(idStr);
        if (!nextActiveTimerIds.has(id)) {
            clearInterval(activeTimers.value[id].intervalId);
            delete activeTimers.value[id];
        }
    });
    taskList.forEach((task) => {
        if (task.isTimerActive && !activeTimers.value[task.id]) {
            const startTime = new Date();
            const intervalId = window.setInterval(() => updateTaskTime(task.id), 1000);
            activeTimers.value[task.id] = { startTime, intervalId };
        }
    });
};

// Computed: Tasks to display (weekly list or all daily tasks for timer sync)
const displayTaskList = computed(() => {
    if (viewMode.value === 'weekly') return tasks.value;
    return dailyAllTasks.value;
});

// Computed: Get all tasks (sorted by taskNumber to maintain consistent order)
const paginatedTasks = computed(() => {
    const list = displayTaskList.value;
    const sortedTasks = [...list].sort((a, b) => {
        const numA = parseInt(a.taskNumber?.replace(/\D/g, '') || '0', 10);
        const numB = parseInt(b.taskNumber?.replace(/\D/g, '') || '0', 10);
        return numA - numB;
    });
    return sortedTasks;
});

// In Daily view, the table must re-render when the timer ticks so Session/Total Time update live.
// paginatedTasks does not depend on timerUpdateTrigger, so we use this computed for the table
// to force re-renders every second when in daily view (same list, but dependency on trigger).
const tasksForTable = computed(() => {
    if (viewMode.value === 'daily') {
        void timerUpdateTrigger.value;
    }
    return paginatedTasks.value;
});

// Computed: Day options for the selected range in daily view.
// Show the latest date first, and cap the current week at today so future dates do not appear above today's logs.
const dayOptions = computed(() => {
    const start = weekStartDate.value;
    const end = weekEndDate.value;
    if (!start || !end) return [];
    const options: { date: string; label: string }[] = [];
    const startDate = new Date(start + 'T12:00:00');
    const todayStr = formatDateForAPI(new Date());
    const effectiveEnd = end > todayStr ? todayStr : end;
    if (effectiveEnd < start) return [];
    const endDate = new Date(effectiveEnd + 'T12:00:00');
    for (let d = new Date(endDate); d >= startDate; d.setDate(d.getDate() - 1)) {
        const dateStr = formatDateForAPI(d);
        const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        options.push({ date: dateStr, label });
    }
    return options;
});

const getHistoryTimestamp = (dateString?: string | null): number => {
    if (!dateString) return 0;
    const timestamp = new Date(dateString).getTime();
    return Number.isNaN(timestamp) ? 0 : timestamp;
};

const notesHistoryEntries = computed<NotesHistoryEntry[]>(() => {
    const timerEntries: NotesHistoryEntry[] = timerHistory.value.map((timer) => ({
        id: `timer-${timer.id}`,
        source: 'timer',
        sortTimestamp: getHistoryTimestamp(timer.startTime),
        sortId: timer.id,
        timer,
    }));

    const timeLogEntries: NotesHistoryEntry[] = timeLogNotesHistory.value.map((timeLog) => ({
        id: `time-log-${timeLog.id ?? 0}`,
        source: 'timeLog',
        sortTimestamp: getHistoryTimestamp(timeLog.createdAt),
        sortId: timeLog.id ?? 0,
        timeLog,
    }));

    return [...timerEntries, ...timeLogEntries].sort((a, b) => {
        if (b.sortTimestamp !== a.sortTimestamp) return b.sortTimestamp - a.sortTimestamp;
        return b.sortId - a.sortId;
    });
});

// Day header label for daily view (e.g. "Tuesday, Mar 2")
const formatDayHeader = (dateStr: string): string => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
};

// Daily view: for each day in the week, { date, dayHeader, tasks }
const dailyViewDays = computed(() => {
    void timerUpdateTrigger.value;
    const cache = dailyTasksCache.value;
    const days = dayOptions.value;
    if (!days.length) return [];
    return days.map((opt) => {
        const tasks = flattenDailyTasksForDay(cache, opt.date);
        return {
            date: opt.date,
            dayHeader: formatDayHeader(opt.date),
            tasks,
        };
    });
});

// Total minutes for a day's tasks (including live session when timer active)
const getDayTotalMinutes = (taskList: Task[]): number => {
    void timerUpdateTrigger.value;
    let total = 0;
    taskList.forEach((task) => {
        let mins = task.spentTime || 0;
        if (task.isTimerActive) {
            let session = task.activeTimerTime ?? 0;
            if (activeTimers.value[task.id]) {
                const ti = activeTimers.value[task.id];
                session += (Date.now() - ti.startTime.getTime()) / 60000;
            }
            const base = (task.spentTime ?? 0) - (task.activeTimerTime ?? 0);
            mins = Math.max(0, base) + session;
        }
        total += mins;
    });
    return total;
};

// Format minutes as HH:MM for day total display
const formatDayTotal = (taskList: Task[]): string => {
    const totalMinutes = getDayTotalMinutes(taskList);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

// All daily tasks (flat) for timer sync and displayTaskList when in daily view
const dailyAllTasks = computed(() => {
    return dailyViewDays.value.flatMap((d) => d.tasks);
});

// Format date for API (YYYY-MM-DD) - must be defined before weekOptions
const formatDateForAPI = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Format week label for display (e.g., "Jan 6")
const formatWeekLabel = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
    });
};

// Interface for week option
interface WeekOption {
    type?: 'week';
    label: string;
    value: string;
    startDate: string;
    endDate: string;
}

type WeekDropdownOption = WeekOption | { type: 'year'; year: number } | { type: 'loadMore' };

// Computed: Generate week options for dropdown with year groupings
const weekOptions = computed<WeekDropdownOption[]>(() => {
    const options: Array<WeekOption | { type: 'year'; year: number } | { type: 'loadMore' }> = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get Monday of current week
    const currentDay = today.getDay();
    const daysToMonday = currentDay === 0 ? 6 : currentDay - 1;
    const currentMonday = new Date(today);
    currentMonday.setDate(today.getDate() - daysToMonday);

    let currentYear = -1;

    // Generate weeks (current week + previous weeks based on weeksToLoad)
    for (let i = 0; i < weeksToLoad.value; i++) {
        const weekStart = new Date(currentMonday);
        weekStart.setDate(currentMonday.getDate() - i * 7);

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);

        const weekYear = weekStart.getFullYear();
        
        // Add year header when year changes
        if (weekYear !== currentYear) {
            currentYear = weekYear;
            options.push({
                type: 'year',
                year: weekYear,
            });
        }

        const startStr = formatDateForAPI(weekStart);
        const endStr = formatDateForAPI(weekEnd);

        const startLabel = formatWeekLabel(weekStart);
        const endLabel = formatWeekLabel(weekEnd);

        options.push({
            type: 'week',
            label: `${startLabel} - ${endLabel}`,
            value: `${startStr}|${endStr}`,
            startDate: startStr,
            endDate: endStr,
        });
    }

    // Add "Load More" option at the end
    options.push({
        type: 'loadMore',
    });

    return options;
});

// Load more weeks (add 52 more weeks when user needs to go further back)
const loadMoreWeeks = () => {
    weeksToLoad.value += 52; 
};

// Helper: Get user ID from JWT token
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

const getBrowserTimeZone = (): string => {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
        return 'UTC';
    }
};

const openAddTimerModal = () => {
    showTaskModal.value = true;
};

const closeAddTimerModal = () => {
    showTaskModal.value = false;
};

const handleTimerUpdated = async () => {
    if (viewMode.value === 'daily' && weekStartDate.value && weekEndDate.value) {
        await fetchDailyTasksSilent(weekStartDate.value, weekEndDate.value);
    } else if (selectedWeek.value && weekStartDate.value && weekEndDate.value) {
        await fetchWeeklyTasksSilent(weekStartDate.value, weekEndDate.value);
    } else {
        await fetchTasksSilent();
    }
};

// Format total time spent. In Daily view task.spentTime is that day only (spentTimeToday), in minutes.
// When timer is active, add current session so Total updates live. Backend must return spentTimeToday
// as that day's total only (not weekly); if it already includes active timer, we subtract it then add live session.
const formatTimeSpent = (task: Task): string => {
    const _ = timerUpdateTrigger.value;

    let totalMinutes = task.spentTime || 0;
    if (task.isTimerActive) {
        let sessionMinutes = task.activeTimerTime !== undefined ? task.activeTimerTime : 0;
        if (activeTimers.value[task.id]) {
            const timerInfo = activeTimers.value[task.id];
            const secondsElapsed = Math.floor((new Date().getTime() - timerInfo.startTime.getTime()) / 1000);
            sessionMinutes += secondsElapsed / 60;
        }
        // Don't double-count: if backend already added activeTimerTime into spentTimeToday, use base + live session.
        const serverBase = task.activeTimerTime != null ? (task.spentTime || 0) - task.activeTimerTime : (task.spentTime || 0);
        totalMinutes = Math.max(0, serverBase) + sessionMinutes;
    }
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};


const formatActiveTimerTime = (task: Task): string => {
    // Reference timerUpdateTrigger to ensure reactivity - Vue will re-run this when it changes
    const _ = timerUpdateTrigger.value;
    
    // Format activeTimerTime with real-time increment when timer is active
    // Use activeTimerTime from server as baseline (should contain accumulated time)
    let totalMinutes = task.activeTimerTime !== undefined ? task.activeTimerTime : 0;

    // If timer is active and we have a local timer tracking it, add elapsed time
    if (task.isTimerActive && activeTimers.value[task.id]) {
        const timerInfo = activeTimers.value[task.id];
        const secondsElapsed = Math.floor((new Date().getTime() - timerInfo.startTime.getTime()) / 1000);
        // Add elapsed time since we started tracking locally
        // The server's activeTimerTime is the baseline (time accumulated before page load)
        totalMinutes += secondsElapsed / 60;
    } else if (task.isTimerActive) {
        // Timer is active but we don't have local tracking yet - just show server value
        // This handles the edge case when timer is active but interval hasn't started
    }

    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

// Get status badge class
const getStatusClass = (status: string): string => {
    const statusMap: Record<string, string> = {
        'To do': 'status-todo',
        'In Progress': 'status-in-progress',
        'Done': 'status-done',
        'Review': 'status-review',
    };
    return statusMap[status] || 'status-default';
};

// Get priority badge class
const getPriorityClass = (priority: string): string => {
    const priorityLower = priority?.toLowerCase() || '';
    if (priorityLower === 'high') return 'priority-high';
    if (priorityLower === 'medium') return 'priority-medium';
    if (priorityLower === 'low') return 'priority-low';
    return 'priority-default';
};

// Format time from minutes to HH:MM
const formatTimeFromMinutes = (minutes: number): string => {
    const wholeMinutes = Math.floor(minutes);
    const hours = Math.floor(wholeMinutes / 60);
    const mins = wholeMinutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

// Format date for display
const formatDate = (dateString?: string): string => {
    if (!dateString) return 'N/A';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return 'N/A';
    }
};

// Handle week selection change
const onWeekSelectChange = async (event: Event) => {
    const target = event.target as HTMLSelectElement;
    const value = target.value;

    if (value === '__LOAD_MORE__') {
        loadMoreWeeks();
        target.value = selectedWeek.value || '';
        return;
    }

    selectedWeek.value = value;

    if (selectedWeek.value) {
        const [startDate, endDate] = selectedWeek.value.split('|');
        weekStartDate.value = startDate;
        weekEndDate.value = endDate;
        if (viewMode.value === 'weekly') {
            await fetchWeeklyTasks(startDate, endDate);
        } else {
            await fetchDailyTasks(startDate, endDate);
        }
    }
    currentPage.value = 1;
};

// When user switches view mode (Weekly <-> Daily)
const onViewModeChange = async () => {
    if (!weekStartDate.value || !weekEndDate.value) return;
    currentPage.value = 1;
    if (viewMode.value === 'weekly') {
        await fetchWeeklyTasks(weekStartDate.value, weekEndDate.value);
    } else {
        await fetchDailyTasks(weekStartDate.value, weekEndDate.value);
    }
};

// Fetch weekly tasks from API (GET /api/v1/projects/weekly-tasks/comprehensive)
const fetchWeeklyTasksSilent = async (startDate: string, endDate: string) => {
    try {
        // Get current logged-in user ID
        const userId = getUserIdFromToken();
        if (!userId) {
            showMessage('User not authenticated', 'error');
            return;
        }

        // Call weekly tasks API with userIds parameter
        const response = await api.get('/api/v1/projects/weekly-tasks/comprehensive', {
            params: {
                startDate: startDate,
                endDate: endDate,
                userIds: userId, 
            },
        });

        // Flatten nested response: Project -> tasksByWeek -> tasks
        const flattenedTasks: Task[] = [];
        const projects = response.data || [];

        projects.forEach((project: any) => {
            const projectName = project.projectName || 'N/A';
            const tasksByWeek = project.tasksByWeek || [];

            tasksByWeek.forEach((weekData: any) => {
                const weekTasks = weekData.tasks || [];

                weekTasks.forEach((task: any) => {
                    const mapped: Task = {
                        id: task.id || 0,
                        taskNumber: task.taskNumber || 'N/A',
                        title: task.title || '',
                        summary: '',
                        projectName: projectName,
                        status: task.status || 'To do',
                        priority: task.priority || 'medium',
                        spentTime: task.spentTime || 0,
                        activeTimerTime: task.activeTimerTime !== undefined ? task.activeTimerTime : 0,
                        isTimerActive: !!task.isTimerActive,
                        activeTimerId: task.activeTimerId,
                        activeTimerNotes: task.activeTimerNotes || '',
                    };
                    flattenedTasks.push(mapped);
                });
            });
        });

        tasks.value = flattenedTasks;
        totalItems.value = tasks.value.length;
        syncActiveTimersForTaskList(tasks.value);
        checkAllTasksTimerHistory();
    } catch (error) {
        console.error('Error fetching weekly tasks:', error);
        showMessage('Failed to fetch weekly tasks', 'error');
    }
};

// Fetch weekly tasks from API (GET /api/v1/projects/weekly-tasks/comprehensive)
const fetchWeeklyTasks = async (startDate: string, endDate: string) => {
    loading.value = true;

    try {
        // Get current logged-in user ID
        const userId = getUserIdFromToken();
        if (!userId) {
            showMessage('User not authenticated', 'error');
            loading.value = false;
            return;
        }

        // Call weekly tasks API with userIds parameter
        const response = await api.get('/api/v1/projects/weekly-tasks/comprehensive', {
            params: {
                startDate: startDate,
                endDate: endDate,
                userIds: userId, 
            },
        });

        // Flatten nested response: Project -> tasksByWeek -> tasks
        const flattenedTasks: Task[] = [];
        const projects = response.data || [];

        projects.forEach((project: any) => {
            const projectName = project.projectName || 'N/A';
            const tasksByWeek = project.tasksByWeek || [];

            tasksByWeek.forEach((weekData: any) => {
                const weekTasks = weekData.tasks || [];

                weekTasks.forEach((task: any) => {
                    const mapped: Task = {
                        id: task.id || 0,
                        taskNumber: task.taskNumber || 'N/A',
                        title: task.title || '',
                        summary: '',
                        projectName: projectName,
                        status: task.status,
                        priority: task.priority,
                        spentTime: task.spentTime || 0,
                        activeTimerTime: task.activeTimerTime !== undefined ? task.activeTimerTime : 0,
                        isTimerActive: !!task.isTimerActive,
                        activeTimerId: task.activeTimerId,
                        activeTimerNotes: task.activeTimerNotes || '',
                    };
                    flattenedTasks.push(mapped);
                });
            });
        });

        tasks.value = flattenedTasks;
        totalItems.value = tasks.value.length;
        syncActiveTimersForTaskList(tasks.value);
        checkAllTasksTimerHistory();
    } catch (error) {
        console.error('Error fetching weekly tasks:', error);
        showMessage('Failed to fetch weekly tasks', 'error');
    } finally {
        loading.value = false;
    }
};

// Fetch daily tasks from API (GET /api/v1/projects/daily-tasks)
const fetchDailyTasksSilent = async (startDate: string, endDate: string) => {
    try {
        const userId = getUserIdFromToken();
        const timeZone = getBrowserTimeZone();
        if (!userId) {
            showMessage('User not authenticated', 'error');
            return;
        }
        const response = await api.get('/api/v1/projects/daily-tasks', {
            params: { startDate, endDate, userIds: userId, timeZone },
        });
        const data = (response.data || []) as DailyTaskApiItem[];
        dailyTasksCache.value = data;
        const allTasks = data.map(mapDailyTaskToTask);
        syncActiveTimersForTaskList(allTasks);
        checkAllTasksTimerHistory();
    } catch (error) {
        console.error('Error fetching daily tasks:', error);
        showMessage('Failed to fetch daily tasks', 'error');
    }
};

const fetchDailyTasks = async (startDate: string, endDate: string) => {
    loading.value = true;
    try {
        const userId = getUserIdFromToken();
        const timeZone = getBrowserTimeZone();
        if (!userId) {
            showMessage('User not authenticated', 'error');
            loading.value = false;
            return;
        }
        const response = await api.get('/api/v1/projects/daily-tasks', {
            params: { startDate, endDate, userIds: userId, timeZone },
        });
        const data = (response.data || []) as DailyTaskApiItem[];
        dailyTasksCache.value = data;
        const allTasks = data.map(mapDailyTaskToTask);
        syncActiveTimersForTaskList(allTasks);
        checkAllTasksTimerHistory();
    } catch (error) {
        console.error('Error fetching daily tasks:', error);
        showMessage('Failed to fetch daily tasks', 'error');
    } finally {
        loading.value = false;
    }
};

// Fetch tasks from API (Default view - all tasks)
const fetchTasksSilent = async () => {
    try {
        const userId = getUserIdFromToken();
        if (!userId) {
            showMessage('User not authenticated', 'error');
            return;
        }

        // Call API with assignedTo and status filters
        const response = await api.get('/api/v1/tasks', {
            params: {
                assignedTo: userId,
                status: 'To do,In Progress,Review',
            },
        });

        // Track which tasks have active timers (from server)
        const nextActiveTimerIds = new Set<number>();

        // Process tasks
        tasks.value = (response.data || []).map((task: any) => {
            const mapped: Task = {
                ...task,
                isTimerActive: !!task.isTimerActive,
                spentTime: task.spentTime || 0,
                activeTimerTime: task.activeTimerTime || 0,
            };
            
            if (mapped.isTimerActive) {
                nextActiveTimerIds.add(mapped.id);
            }
            
            return mapped;
        });

        totalItems.value = tasks.value.length;

        // Stop intervals for tasks that are no longer active
        Object.keys(activeTimers.value).forEach((idStr) => {
            const id = Number(idStr);
            if (!nextActiveTimerIds.has(id)) {
                clearInterval(activeTimers.value[id].intervalId);
                delete activeTimers.value[id];
            }
        });

        // Start intervals for tasks that are active but don't have a local interval yet
        tasks.value.forEach((task) => {
            if (task.isTimerActive && !activeTimers.value[task.id]) {
                const startTime = new Date();
                const intervalId = window.setInterval(() => {
                    updateTaskTime(task.id);
                }, 1000);
                activeTimers.value[task.id] = { startTime, intervalId };
            }
        });

        // Check timer history for all tasks (background check to show button)
        checkAllTasksTimerHistory();
    } catch (error) {
        console.error('Error fetching tasks:', error);
        showMessage('Failed to fetch tasks', 'error');
    }
};

// Fetch tasks from API (Default view - all tasks)
const fetchTasks = async () => {
    loading.value = true;

    try {
        const userId = getUserIdFromToken();
        if (!userId) {
            showMessage('User not authenticated', 'error');
            loading.value = false;
            return;
        }

        // Call API with assignedTo and status filters
        const response = await api.get('/api/v1/tasks', {
            params: {
                assignedTo: userId,
                status: 'To do,In Progress,Review',
            },
        });

        // Track which tasks have active timers (from server)
        const nextActiveTimerIds = new Set<number>();

        // Process tasks
        tasks.value = (response.data || []).map((task: any) => {
            const mapped: Task = {
                ...task,
                isTimerActive: !!task.isTimerActive,
                spentTime: task.spentTime || 0,
                activeTimerTime: task.activeTimerTime || 0,
            };
            
            if (mapped.isTimerActive) {
                nextActiveTimerIds.add(mapped.id);
            }
            
            return mapped;
        });

        totalItems.value = tasks.value.length;

        // Stop intervals for tasks that are no longer active
        Object.keys(activeTimers.value).forEach((idStr) => {
            const id = Number(idStr);
            if (!nextActiveTimerIds.has(id)) {
                clearInterval(activeTimers.value[id].intervalId);
                delete activeTimers.value[id];
            }
        });

        // Start intervals for tasks that are active but don't have a local interval yet
        tasks.value.forEach((task) => {
            if (task.isTimerActive && !activeTimers.value[task.id]) {
                const startTime = new Date();
                const intervalId = window.setInterval(() => {
                    updateTaskTime(task.id);
                }, 1000);
                activeTimers.value[task.id] = { startTime, intervalId };
            }
        });

        // Check timer history for all tasks (background check to show button)
        checkAllTasksTimerHistory();
    } catch (error) {
        console.error('Error fetching tasks:', error);
        showMessage('Failed to fetch tasks', 'error');
    } finally {
        loading.value = false;
    }
};

// Update task time display (same as taskboard updateTaskTime)
const updateTaskTime = (taskId: number) => {
    const list = displayTaskList.value;
    const idx = list.findIndex((t) => t.id === taskId);
    if (idx === -1 || !activeTimers.value[taskId]) return;

    // Force reactivity by incrementing trigger - this forces Vue to re-render
    // and recalculate formatActiveTimerTime with the new elapsed time
    timerUpdateTrigger.value = Date.now();
};

// Start local timer interval (called when timer becomes active)
const startLocalTimer = (taskId: number) => {
    const task = tasks.value.find((t) => t.id === taskId);
    if (!task || activeTimers.value[taskId]) return;

    const startTime = new Date();
    const intervalId = window.setInterval(() => {
        updateTaskTime(taskId);
    }, 1000);
    activeTimers.value[taskId] = { startTime, intervalId };
};

// Stop local timer interval
const stopLocalTimer = (taskId: number) => {
    if (activeTimers.value[taskId]) {
        clearInterval(activeTimers.value[taskId].intervalId);
        delete activeTimers.value[taskId];
    }
};

// Toggle timer (Start/Stop)
const toggleTimer = async (task: Task) => {
    timerLoading.value[task.id] = true;

    try {
        const wasActive = task.isTimerActive;
        
        if (task.isTimerActive) {
            // Stop timer
            await api.put(`/api/v1/tasks/${task.id}/end-timer`);
            stopLocalTimer(task.id);
        } else {
            // Start timer
            await api.put(`/api/v1/tasks/${task.id}/start-timer`);
            startLocalTimer(task.id);
        }

    
        if (viewMode.value === 'daily' && weekStartDate.value && weekEndDate.value) {
            await fetchDailyTasksSilent(weekStartDate.value, weekEndDate.value);
        } else if (selectedWeek.value && weekStartDate.value && weekEndDate.value) {
            await fetchWeeklyTasksSilent(weekStartDate.value, weekEndDate.value);
        } else {
            await fetchTasksSilent();
        }

        showMessage(`Timer ${wasActive ? 'stopped' : 'started'} successfully`);
    } catch (error) {
        console.error('Error toggling timer:', error);
        showMessage('Failed to toggle timer', 'error');
    } finally {
        timerLoading.value[task.id] = false;
    }
};

// Open time log modal and fetch logs for the selected task
const openTimeLogModal = async (task: Task) => {
    selectedTaskForLogs.value = task;
    showTimeLogModal.value = true;
    showAddEditForm.value = false;
    editingTimeLog.value = null;
    timeLogCurrentPage.value = 0;
    await fetchTimeLogs(0);
};

// Close time log modal
const closeTimeLogModal = () => {
    showTimeLogModal.value = false;
    selectedTaskForLogs.value = null;
    showAddEditForm.value = false;
    editingTimeLog.value = null;
    timeLogs.value = [];
    timeLogForm.value = {
        hours: 0,
        minutes: 0,
        totalMinutes: 0,
        description: '',
    };
};

// Show add time log form
const showAddTimeLogForm = () => {
    editingTimeLog.value = null;
    timeLogForm.value = {
        hours: 0,
        minutes: 0,
        totalMinutes: 0,
        description: '',
    };
    showAddEditForm.value = true;
};

// Cancel time log form
const cancelTimeLogForm = () => {
    showAddEditForm.value = false;
    editingTimeLog.value = null;
    timeLogForm.value = {
        hours: 0,
        minutes: 0,
        totalMinutes: 0,
        description: '',
    };
};

// Update total minutes from hours and minutes
const updateTotalMinutes = () => {
    const hours = Math.max(0, parseInt(timeLogForm.value.hours.toString()) || 0);
    const minutes = Math.max(0, Math.min(59, parseInt(timeLogForm.value.minutes.toString()) || 0));
    timeLogForm.value.hours = hours;
    timeLogForm.value.minutes = minutes;
    timeLogForm.value.totalMinutes = hours * 60 + minutes;
};

const updateHistoryTimeLogTotalMinutes = () => {
    const hours = Math.max(0, parseInt(historyTimeLogForm.value.hours.toString()) || 0);
    const minutes = Math.max(0, Math.min(59, parseInt(historyTimeLogForm.value.minutes.toString()) || 0));
    historyTimeLogForm.value.hours = hours;
    historyTimeLogForm.value.minutes = minutes;
    historyTimeLogForm.value.totalMinutes = hours * 60 + minutes;
};

const startEditHistoryTimeLog = (log: TimeLog) => {
    const hours = Math.floor(log.loggedTime / 60);
    const minutes = log.loggedTime % 60;

    editingHistoryTimeLog.value = log;
    historyTimeLogForm.value = {
        hours,
        minutes,
        totalMinutes: log.loggedTime,
        description: log.description,
    };
};

const cancelEditHistoryTimeLog = () => {
    editingHistoryTimeLog.value = null;
    historyTimeLogForm.value = createEmptyTimeLogForm();
};

const refreshTasksForCurrentViewSilent = async () => {
    if (viewMode.value === 'daily' && weekStartDate.value && weekEndDate.value) {
        await fetchDailyTasksSilent(weekStartDate.value, weekEndDate.value);
    } else if (selectedWeek.value && weekStartDate.value && weekEndDate.value) {
        await fetchWeeklyTasksSilent(weekStartDate.value, weekEndDate.value);
    } else {
        await fetchTasksSilent();
    }
};

const filterCurrentUserTimerHistory = (timers: TimerHistory[]): TimerHistory[] => {
    const userId = getUserIdFromToken();
    if (!userId) return [];
    return timers.filter((timer) => timer.createdById === userId);
};

const filterCurrentUserTimeLogs = (timeLogs: TimeLog[]): TimeLog[] => {
    const userId = getUserIdFromToken();
    if (!userId) return [];
    return timeLogs.filter((timeLog) => timeLog.createdById === userId);
};

// Fetch time logs for a task (GET /api/v1/tasks/{taskId}/time-logs)
const fetchTimeLogs = async (page: number = 0) => {
    if (!selectedTaskForLogs.value) return;

    timeLogsLoading.value = true;
    try {
        const response = await api.get<TimeLogsResponse>(`/api/v1/tasks/${selectedTaskForLogs.value.id}/time-logs`, {
            params: {
                pageNumber: page,
                pageSize: timeLogPageSize.value,
            },
        });

        timeLogs.value = response.data.timeLogs || [];
        totalTimeLogItems.value = response.data.totalItems || 0;
        timeLogCurrentPage.value = page;
    } catch (error) {
        console.error('Error fetching time logs:', error);
        showMessage('Failed to fetch time logs', 'error');
    } finally {
        timeLogsLoading.value = false;
    }
};

// Change time log page
const changeTimeLogPage = async (page: number) => {
    if (page < 0) return;
    await fetchTimeLogs(page);
};

// Edit time log (prepare form with existing data)
const editTimeLog = (log: TimeLog) => {
    const hours = Math.floor(log.loggedTime / 60);
    const minutes = log.loggedTime % 60;

    timeLogForm.value = {
        hours: hours,
        minutes: minutes,
        totalMinutes: log.loggedTime,
        description: log.description,
    };

    editingTimeLog.value = log;
    showAddEditForm.value = true;
};

// Save time log
const saveTimeLog = async () => {
    if (!selectedTaskForLogs.value) {
        showMessage('No task selected', 'error');
        return;
    }

    if (!timeLogForm.value.totalMinutes || !timeLogForm.value.description.trim()) {
        showMessage('Please fill all required fields', 'error');
        return;
    }

    timeLogLoading.value = true;

    try {
        const timeLogData = {
            loggedTime: timeLogForm.value.totalMinutes,
            description: timeLogForm.value.description.trim(),
        };

        if (editingTimeLog.value && editingTimeLog.value.id) {
            // Update existing log (PUT /api/v1/tasks/{taskId}/time-logs/{logId})
            await api.put(`/api/v1/tasks/${selectedTaskForLogs.value.id}/time-logs/${editingTimeLog.value.id}`, timeLogData);
            showMessage('Time log updated successfully');
        } else {
            // Create new log (POST /api/v1/tasks/{taskId}/time-logs)
            await api.post(`/api/v1/tasks/${selectedTaskForLogs.value.id}/time-logs`, timeLogData);
            showMessage('Time log added successfully');
        }

        // IMPORTANT: Re-fetch time logs to show updated list
        await fetchTimeLogs(timeLogCurrentPage.value);

        if (viewMode.value === 'daily' && weekStartDate.value && weekEndDate.value) {
            await fetchDailyTasks(weekStartDate.value, weekEndDate.value);
        } else if (selectedWeek.value && weekStartDate.value && weekEndDate.value) {
            await fetchWeeklyTasks(weekStartDate.value, weekEndDate.value);
        } else {
            await fetchTasks();
        }

        cancelTimeLogForm();
    } catch (error) {
        console.error('Error saving time log:', error);
        showMessage('Failed to save time log', 'error');
    } finally {
        timeLogLoading.value = false;
    }
};

// Confirm delete time log
const confirmDeleteTimeLog = async (log: TimeLog) => {
    if (!log.id) return;

    const result = await Swal.fire({
        title: 'Are you sure?',
        text: 'This time log will be permanently deleted.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!',
    });

    if (result.isConfirmed) {
        await deleteTimeLog(log.id);
    }
};

// Delete time log (DELETE /api/v1/tasks/{taskId}/time-logs/{logId})
const deleteTimeLog = async (logId: number) => {
    if (!selectedTaskForLogs.value) return;

    timeLogLoading.value = true;

    try {
        await api.delete(`/api/v1/tasks/${selectedTaskForLogs.value.id}/time-logs/${logId}`);

        showMessage('Time log deleted successfully');

        // IMPORTANT: Re-fetch time logs to show updated list
        await fetchTimeLogs(timeLogCurrentPage.value);

        if (viewMode.value === 'daily' && weekStartDate.value && weekEndDate.value) {
            await fetchDailyTasks(weekStartDate.value, weekEndDate.value);
        } else if (selectedWeek.value && weekStartDate.value && weekEndDate.value) {
            await fetchWeeklyTasks(weekStartDate.value, weekEndDate.value);
        } else {
            await fetchTasks();
        }
    } catch (error) {
        console.error('Error deleting time log:', error);
        showMessage('Failed to delete time log', 'error');
    } finally {
        timeLogLoading.value = false;
    }
};

// Open Active Timer Notes Modal
const openActiveTimerNotesModal = (task: Task) => {
    selectedTaskForNotes.value = task;
    activeTimerNotesForm.value = task.activeTimerNotes || '';
    showActiveTimerNotesModal.value = true;
};

// Close Active Timer Notes Modal
const closeActiveTimerNotesModal = () => {
    showActiveTimerNotesModal.value = false;
    selectedTaskForNotes.value = null;
    activeTimerNotesForm.value = '';
};

// Update a task's activeTimerNotes in dailyTasksCache (so daily view shows "Edit Note" after save)
const updateDailyCacheActiveTimerNotes = (taskId: number, notes: string) => {
    const task = dailyTasksCache.value.find((item) => item.id === taskId);
    if (task) {
        task.activeTimerNotes = notes;
    }
};

// Save Active Timer Notes (PUT /api/v1/tasks-timer/{timerId}/notes)
const saveActiveTimerNotes = async () => {
    if (!selectedTaskForNotes.value) {
        showMessage('No task selected', 'error');
        return;
    }

    if (!selectedTaskForNotes.value.activeTimerId) {
        showMessage('No active timer found for this task', 'error');
        return;
    }

    activeTimerNotesLoading.value = true;

    try {
        await api.put(`/api/v1/tasks-timer/${selectedTaskForNotes.value.activeTimerId}/notes`, {
            notes: activeTimerNotesForm.value,
        });

        showMessage('Notes saved successfully');

        const taskId = selectedTaskForNotes.value.id;
        const notes = activeTimerNotesForm.value;

        // Update the task in the main tasks list (weekly view)
        const taskIndex = tasks.value.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            tasks.value[taskIndex].activeTimerNotes = notes;
        }

        // Update the task in daily view cache so "Add Note" becomes "Edit Note" in daily view
        updateDailyCacheActiveTimerNotes(taskId, notes);

        // Close the modal
        closeActiveTimerNotesModal();
    } catch (error) {
        console.error('Error saving active timer notes:', error);
        showMessage('Failed to save notes', 'error');
    } finally {
        activeTimerNotesLoading.value = false;
    }
};

// Open Timer History Modal
const openTimerHistoryModal = async (task: Task) => {
    selectedTaskForHistory.value = task;
    showTimerHistoryModal.value = true;
    timerHistory.value = [];
    timeLogNotesHistory.value = [];
    editingHistoryTimeLog.value = null;
    historyTimeLogForm.value = createEmptyTimeLogForm();
    editingTimerNotes.value = {};
    savingTimerNotes.value = {};
    await fetchTimerHistory(task.id);
};

// Close Timer History Modal
const closeTimerHistoryModal = () => {
    showTimerHistoryModal.value = false;
    selectedTaskForHistory.value = null;
    timerHistory.value = [];
    timeLogNotesHistory.value = [];
    editingHistoryTimeLog.value = null;
    historyTimeLogForm.value = createEmptyTimeLogForm();
    editingTimerNotes.value = {};
    savingTimerNotes.value = {};
};

// Check notes history for all tasks (background check to show button)
const checkAllTasksTimerHistory = async () => {
    const listToCheck = displayTaskList.value;
    const nextTasksWithHistory = new Set<number>();
    const checkPromises = listToCheck.map(async (task) => {
        try {
            const [timersResponse, timeLogsResponse] = await Promise.all([
                api.get<TimerHistory[]>(`/api/v1/tasks/${task.id}/timers`),
                api.get<TimeLogsResponse>(`/api/v1/tasks/${task.id}/time-logs`, {
                    params: {
                        pageNumber: 0,
                        pageSize: 1,
                    },
                }),
            ]);
            const hasTimerHistory = filterCurrentUserTimerHistory(timersResponse.data || []).length > 0;
            const hasTimeLogs = filterCurrentUserTimeLogs(timeLogsResponse.data?.timeLogs || []).length > 0;
            if (hasTimerHistory || hasTimeLogs) {
                nextTasksWithHistory.add(task.id);
            }
        } catch (error) {
            // Silently fail - don't show button if check fails
            // This prevents errors from blocking the UI
        }
    });
    
    // Don't await - let it run in background
    Promise.all(checkPromises)
        .then(() => {
            tasksWithTimerHistory.value = nextTasksWithHistory;
        })
        .catch(() => {
            // Ignore errors
        });
};

const fetchAllTimeLogsForNotes = async (taskId: number): Promise<TimeLog[]> => {
    const allTimeLogs: TimeLog[] = [];
    let page = 0;
    let totalItems = 0;

    do {
        const response = await api.get<TimeLogsResponse>(`/api/v1/tasks/${taskId}/time-logs`, {
            params: {
                pageNumber: page,
                pageSize: 100,
            },
        });
        const pageTimeLogs = response.data?.timeLogs || [];
        totalItems = response.data?.totalItems || 0;
        allTimeLogs.push(...pageTimeLogs);
        page += 1;
    } while (allTimeLogs.length < totalItems);

    return allTimeLogs;
};

// Fetch timer history and time logs for notes modal
const fetchTimerHistory = async (taskId: number) => {
    timerHistoryLoading.value = true;
    try {
        const [timersResponse, timeLogs] = await Promise.all([
            api.get<TimerHistory[]>(`/api/v1/tasks/${taskId}/timers`),
            fetchAllTimeLogsForNotes(taskId),
        ]);

        timerHistory.value = filterCurrentUserTimerHistory(timersResponse.data || []);
        timeLogNotesHistory.value = filterCurrentUserTimeLogs(timeLogs);

        if (timerHistory.value.length > 0 || timeLogNotesHistory.value.length > 0) {
            tasksWithTimerHistory.value.add(taskId);
        } else {
            tasksWithTimerHistory.value.delete(taskId);
        }
    } catch (error) {
        console.error('Error fetching notes history:', error);
        showMessage('Failed to fetch notes', 'error');
    } finally {
        timerHistoryLoading.value = false;
    }
};

const saveHistoryTimeLog = async () => {
    if (!selectedTaskForHistory.value || !editingHistoryTimeLog.value?.id) {
        showMessage('No time log selected', 'error');
        return;
    }

    if (!historyTimeLogForm.value.totalMinutes || !historyTimeLogForm.value.description.trim()) {
        showMessage('Please fill all required fields', 'error');
        return;
    }

    historyTimeLogLoading.value = true;

    try {
        await api.put(`/api/v1/tasks/${selectedTaskForHistory.value.id}/time-logs/${editingHistoryTimeLog.value.id}`, {
            loggedTime: historyTimeLogForm.value.totalMinutes,
            description: historyTimeLogForm.value.description.trim(),
        });

        showMessage('Time log updated successfully');
        await refreshTasksForCurrentViewSilent();
        await fetchTimerHistory(selectedTaskForHistory.value.id);
        cancelEditHistoryTimeLog();
    } catch (error) {
        console.error('Error updating history time log:', error);
        showMessage('Failed to update time log', 'error');
    } finally {
        historyTimeLogLoading.value = false;
    }
};

const confirmDeleteHistoryTimeLog = async (log: TimeLog) => {
    if (!log.id) return;

    const result = await Swal.fire({
        title: 'Are you sure?',
        text: 'This time log will be permanently deleted.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!',
    });

    if (result.isConfirmed) {
        await deleteHistoryTimeLog(log.id);
    }
};

const deleteHistoryTimeLog = async (logId: number) => {
    if (!selectedTaskForHistory.value) return;

    historyTimeLogLoading.value = true;

    try {
        await api.delete(`/api/v1/tasks/${selectedTaskForHistory.value.id}/time-logs/${logId}`);

        showMessage('Time log deleted successfully');
        await refreshTasksForCurrentViewSilent();
        await fetchTimerHistory(selectedTaskForHistory.value.id);

        if (editingHistoryTimeLog.value?.id === logId) {
            cancelEditHistoryTimeLog();
        }
    } catch (error) {
        console.error('Error deleting history time log:', error);
        showMessage('Failed to delete time log', 'error');
    } finally {
        historyTimeLogLoading.value = false;
    }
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

        showMessage('Notes saved successfully');

        // Update the timer in the local state
        const timerIndex = timerHistory.value.findIndex(t => t.id === timerId);
        if (timerIndex !== -1) {
            timerHistory.value[timerIndex].notes = editingTimerNotes.value[timerId];
        }

        // If this is the active timer, also update the task's activeTimerNotes
        if (selectedTaskForHistory.value && selectedTaskForHistory.value.activeTimerId === timerId) {
            const notes = editingTimerNotes.value[timerId];
            const taskId = selectedTaskForHistory.value.id;
            selectedTaskForHistory.value.activeTimerNotes = notes;

            const taskIndex = tasks.value.findIndex(t => t.id === taskId);
            if (taskIndex !== -1) {
                tasks.value[taskIndex].activeTimerNotes = notes;
            }
            updateDailyCacheActiveTimerNotes(taskId, notes);
        }

        // Exit edit mode
        delete editingTimerNotes.value[timerId];
    } catch (error) {
        console.error('Error saving timer notes:', error);
        showMessage('Failed to save notes', 'error');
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

        showMessage('Note deleted successfully');

        // Update the timer in the local state - set notes to null
        const timerIndex = timerHistory.value.findIndex(t => t.id === timerId);
        if (timerIndex !== -1) {
            timerHistory.value[timerIndex].notes = null;
        }

        // If this is the active timer, also update the task's activeTimerNotes
        if (selectedTaskForHistory.value && selectedTaskForHistory.value.activeTimerId === timerId) {
            const taskId = selectedTaskForHistory.value.id;
            selectedTaskForHistory.value.activeTimerNotes = '';

            const taskIndex = tasks.value.findIndex(t => t.id === taskId);
            if (taskIndex !== -1) {
                tasks.value[taskIndex].activeTimerNotes = '';
            }
            updateDailyCacheActiveTimerNotes(taskId, '');
        }
    } catch (error) {
        console.error('Error deleting timer notes:', error);
        showMessage('Failed to delete note', 'error');
    } finally {
        savingTimerNotes.value[timerId] = false;
    }
};

const confirmDeleteTimerEntry = async (timerId: number) => {
    const result = await Swal.fire({
        title: 'Are you sure?',
        text: 'This timer entry will be permanently deleted.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!',
    });

    if (result.isConfirmed) {
        await deleteTimerEntry(timerId);
    }
};

const deleteTimerEntry = async (timerId: number) => {
    if (!selectedTaskForHistory.value) return;

    savingTimerNotes.value[timerId] = true;

    try {
        await api.delete(`/api/v1/tasks-timer/${timerId}`);

        if (selectedTaskForHistory.value.activeTimerId === timerId) {
            stopLocalTimer(selectedTaskForHistory.value.id);
            selectedTaskForHistory.value.activeTimerId = undefined;
            selectedTaskForHistory.value.activeTimerNotes = '';
            selectedTaskForHistory.value.isTimerActive = false;
        }

        delete editingTimerNotes.value[timerId];

        showMessage('Timer deleted successfully');
        await refreshTasksForCurrentViewSilent();
        await fetchTimerHistory(selectedTaskForHistory.value.id);
    } catch (error) {
        console.error('Error deleting timer entry:', error);
        showMessage('Failed to delete timer', 'error');
    } finally {
        savingTimerNotes.value[timerId] = false;
    }
};

// Pagination
const changePage = (page: number) => {
    currentPage.value = page;
    // Scroll to top when page changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Show message toast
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

// Cleanup intervals on unmount
onUnmounted(() => {
    Object.values(activeTimers.value).forEach((timer) => {
        clearInterval(timer.intervalId);
    });
});

// Lifecycle: Fetch tasks on mount - default to current week
onMounted(() => {
    // Set default to current week
    // Find first actual week option (skip year headers)
    const firstWeek = weekOptions.value.find((opt) => opt.type === 'week') as WeekOption | undefined;
    if (firstWeek) {
        selectedWeek.value = firstWeek.value;
        weekStartDate.value = firstWeek.startDate;
        weekEndDate.value = firstWeek.endDate;
        if (viewMode.value === 'weekly') {
            fetchWeeklyTasks(firstWeek.startDate, firstWeek.endDate);
        } else {
            fetchDailyTasks(firstWeek.startDate, firstWeek.endDate);
        }
    }
});
</script>

<style scoped>
.table-responsive {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
}

/* Status Badges */
.status-badge {
    display: inline-block;
    padding: 0.375rem 0.75rem;
    border-radius: 0.375rem;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: capitalize;
    white-space: nowrap;
}

.status-todo {
    background-color: #e0e7ff;
    color: #4338ca;
    border: 1px solid #c7d2fe;
}

.dark .status-todo {
    background-color: rgba(99, 102, 241, 0.2);
    color: #a5b4fc;
    border-color: rgba(99, 102, 241, 0.3);
}

.status-in-progress {
    background-color: #dbeafe;
    color: #1e40af;
    border: 1px solid #bfdbfe;
}

.dark .status-in-progress {
    background-color: rgba(59, 130, 246, 0.2);
    color: #93c5fd;
    border-color: rgba(59, 130, 246, 0.3);
}

.status-done {
    background-color: #d1fae5;
    color: #065f46;
    border: 1px solid #a7f3d0;
}

.dark .status-done {
    background-color: rgba(16, 185, 129, 0.2);
    color: #6ee7b7;
    border-color: rgba(16, 185, 129, 0.3);
}

.status-review {
    background-color: #fef3c7;
    color: #92400e;
    border: 1px solid #fde68a;
}

.dark .status-review {
    background-color: rgba(245, 158, 11, 0.2);
    color: #fcd34d;
    border-color: rgba(245, 158, 11, 0.3);
}

.status-default {
    background-color: #f3f4f6;
    color: #374151;
    border: 1px solid #e5e7eb;
}

.dark .status-default {
    background-color: rgba(107, 114, 128, 0.2);
    color: #d1d5db;
    border-color: rgba(107, 114, 128, 0.3);
}

/* Priority Badges */
.priority-badge {
    display: inline-block;
    padding: 0.375rem 0.75rem;
    border-radius: 0.375rem;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: capitalize;
    white-space: nowrap;
}

.priority-high {
    background-color: #fee2e2;
    color: #991b1b;
    border: 1px solid #fecaca;
}

.dark .priority-high {
    background-color: rgba(239, 68, 68, 0.2);
    color: #fca5a5;
    border-color: rgba(239, 68, 68, 0.3);
}

.priority-medium {
    background-color: #fef3c7;
    color: #92400e;
    border: 1px solid #fde68a;
}

.dark .priority-medium {
    background-color: rgba(245, 158, 11, 0.2);
    color: #fcd34d;
    border-color: rgba(245, 158, 11, 0.3);
}

.priority-low {
    background-color: #dbeafe;
    color: #1e40af;
    border: 1px solid #bfdbfe;
}

.dark .priority-low {
    background-color: rgba(59, 130, 246, 0.2);
    color: #93c5fd;
    border-color: rgba(59, 130, 246, 0.3);
}

.priority-default {
    background-color: #f3f4f6;
    color: #374151;
    border: 1px solid #e5e7eb;
}

.dark .priority-default {
    background-color: rgba(107, 114, 128, 0.2);
    color: #d1d5db;
    border-color: rgba(107, 114, 128, 0.3);
}

/* Responsive adjustments */
@media (max-width: 640px) {
    .table-responsive {
        font-size: 0.875rem;
    }
    
    .status-badge,
    .priority-badge {
        padding: 0.25rem 0.5rem;
        font-size: 0.6875rem;
    }
}

@media (max-width: 768px) {
    .table-responsive table {
        min-width: 800px;
    }
}
</style>