```vue
<template>
    <div class="task-board-container relative" :aria-busy="loading">
        <!-- Loading Overlay (blocks all interactions while fetching) -->
        <div v-if="loading" class="loading-overlay">
            <div class="loading-panel">
                <div class="spinner" aria-hidden="true"></div>
                <p class="loading-text">Loading tasks…</p>
            </div>
        </div>

        <!-- Filters and Controls -->
        <div class="board-controls mb-5 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div class="flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center space-x-4">
                    <!-- Search filter -->
                    <div class="filter-group">
                        <label class="filter-label">Search:</label>
                        <input
                            v-model="filters.title"
                            type="text"
                            class="filter-input"
                            placeholder="Task title"
                            :disabled="isUIBlocked"
                            @input="debouncedFetchTasks"
                        />
                    </div>

                    <!-- Status filter -->
                    <div class="filter-group">
                        <label class="filter-label">Status:</label>
                        <select
                            v-model="filters.status"
                            class="filter-select"
                            :disabled="isUIBlocked"
                            @change="fetchTasks"
                        >
                            <option value="">All Statuses</option>
                            <option v-for="status in taskColumns" :key="status.id" :value="status.id">
                                {{ status.title }}
                            </option>
                        </select>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-4">
                    <!-- Date range filters -->
                    <div class="filter-group">
                        <label class="filter-label">Start Date:</label>
                        <input
                            v-model="filters.startDate"
                            type="date"
                            class="filter-input"
                            :disabled="isUIBlocked"
                            @change="fetchTasks"
                        />
                    </div>

                    <div class="filter-group">
                        <label class="filter-label">Due Date:</label>
                        <input
                            v-model="filters.dueDate"
                            type="date"
                            class="filter-input"
                            :disabled="isUIBlocked"
                            @change="fetchTasks"
                        />
                    </div>

                    <!-- User assignment filters - VueMultiselect -->
                    <div class="filter-group">
                        <label class="filter-label">Reported By:</label>
                        <VueMultiselect
                            v-model="filters.reportedBy"
                            :options="users"
                            :custom-label="userLabel"
                            placeholder="Select user"
                            :searchable="true"
                            :internal-search="true"
                            :allow-empty="true"
                            :disabled="isUIBlocked"
                            @select="fetchTasks"
                            :close-on-select="true"
                            :show-labels="false"
                            label="name"
                            track-by="id"
                        >
                            <template v-slot:noResult>
                                <div class="text-gray-500 p-2 text-sm">No users found</div>
                            </template>
                        </VueMultiselect>
                    </div>

                    <div class="filter-group">
                        <label class="filter-label">Assigned To:</label>
                        <VueMultiselect
                            v-model="filters.assignedTo"
                            :options="users"
                            :custom-label="userLabel"
                            placeholder="Select user"
                            :searchable="true"
                            :internal-search="true"
                            :allow-empty="true"
                            :disabled="isUIBlocked"
                            @select="fetchTasks"
                            :close-on-select="true"
                            :show-labels="false"
                            label="name"
                            track-by="id"
                        >
                            <template v-slot:noResult>
                                <div class="text-gray-500 p-2 text-sm">No users found</div>
                            </template>
                        </VueMultiselect>
                    </div>

                    <!-- Project filter - VueMultiselect -->
                    <div class="filter-group">
                        <label class="filter-label">Project:</label>
                        <VueMultiselect
                            v-model="filters.project"
                            :options="projects"
                            :custom-label="projectLabel"
                            placeholder="Select project"
                            :searchable="true"
                            :internal-search="true"
                            :allow-empty="true"
                            :disabled="isUIBlocked"
                            @select="fetchTasks"
                            :close-on-select="true"
                            :show-labels="false"
                            label="projectName"
                            track-by="id"
                        >
                            <template v-slot:noResult>
                                <div class="text-gray-500 p-2 text-sm">No projects found</div>
                            </template>
                        </VueMultiselect>
                    </div>

                    <!-- Clear Filters Button -->
                    <button
                        class="btn btn-outline-primary btn-sm"
                        :class="{ 'opacity-50 cursor-not-allowed': isUIBlocked }"
                        :disabled="isUIBlocked"
                        @click="clearFilters"
                    >
                        Clear Filters
                    </button>
                </div>
            </div>
        </div>

        <!-- Task Board -->
        <div class="board-wrapper">
            <div class="board-columns-container">
                <!-- Main Task Board Columns -->
                <div
                    class="board-column"
                    v-for="column in taskColumns"
                    :key="column.id"
                    :data-column-id="column.id"
                    :style="`border-top: 4px solid ${columnColors[column.id]}`"
                >
                    <div class="column-header">
                        <h3 class="column-title">
                            {{ column.title }}
                            <span class="badge">{{ getTasksByColumn(column.id).length }}</span>
                        </h3>
                    </div>

                    <draggable
                        class="column-content"
                        group="tasks"
                        ghost-class="sortable-ghost"
                        drag-class="sortable-drag"
                        :animation="200"
                        @end="onDragEnd"
                        :disabled="isUIBlocked"
                    >
                        <div
                            class="task-card"
                            :data-id="task.id"
                            v-for="task in getTasksByColumn(column.id)"
                            :key="task.id"
                            :style="`border-left: 3px solid ${priorityColors[task.priority]}`"
                            :class="{
                                'time-exceeded': isTimeExceeded(task),
                                'time-started': task.isTimerActive,
                                'task-moving': isTaskMoving(task.id)
                            }"
                        >
                            <div class="task-card-header">
                                <span class="task-id">ID-{{ task.id }}</span>
                                <span class="task-priority" :style="`background-color: ${priorityColors[task.priority]}`">
                                    {{ task.priority }}
                                </span>
                            </div>

                            <div class="task-card-body">
                                <h4 class="task-title">{{ task.title }}</h4>

                                <div class="project-badge" v-if="task.projectName">
                                    <span class="project-name">{{ task.projectName }}</span>
                                </div>

                                <div class="task-meta">
                                    <div class="meta-item">
                                        <icon-user class="meta-icon" />
                                        <span>{{ task.assignedToUserName }}</span>
                                    </div>
                                </div>
                                
                                <!-- Total Time Display -->
                                <div class="time-display">
                                    <div class="time-value">
                                        {{ formatTimeSpent(task) }}
                                    </div>
                                    <div class="time-label">
                                        / {{ task.estimatedTime }}h
                                    </div>
                                </div>
                                
                                <!-- Active Timer Component -->
                                <div class="active-timer-component" :class="{ 'timer-active': task.isTimerActive }">
                                    <div class="active-timer-info">
                                        <span class="active-timer-label">My Time:</span>
                                        <span class="active-timer-value" :class="{ 'timer-pulsing': task.isTimerActive }">{{ formatActiveTimerTime(task) }}</span>
                                    </div>
                                    <button
                                        @click.stop="toggleTimer(task)"
                                        class="active-timer-btn"
                                        :class="{ 'timer-running': task.isTimerActive, 'opacity-50 cursor-not-allowed': isUIBlocked }"
                                        :disabled="isUIBlocked"
                                        :title="task.isTimerActive ? 'Stop timer' : 'Start timer'"
                                    >
                                        <icon-clock />
                                    </button>
                                </div>

                                <div class="progress-bar-container">
                                    <div
                                        class="progress-bar"
                                        :style="`width: ${calculateProgress(task)}%; background-color: ${
                                            isTimeExceeded(task) ? '#EF4444' : priorityColors[task.priority]
                                        }`"
                                    ></div>
                                </div>
                            </div>

                            <div class="task-card-footer">
                                <div class="task-date">
                                    <icon-calendar class="mr-1" />
                                    {{ formatDate(task.dueDate) }}
                                </div>

                                <div class="task-actions">
                                    <button
                                        class="action-btn notes-btn"
                                        :class="{ 'opacity-50 cursor-not-allowed': isUIBlocked }"
                                        :disabled="isUIBlocked"
                                        @click.stop="openTimerHistoryModal(task)"
                                        title="View Notes"
                                    >
                                        <icon-notes />
                                    </button>

                                    <button
                                        class="action-btn edit-btn"
                                        :class="{ 'opacity-50 cursor-not-allowed': isUIBlocked }"
                                        :disabled="isUIBlocked"
                                        @click.stop="editTask(task)"
                                        title="Edit task"
                                    >
                                        <icon-edit />
                                    </button>

                                    <button
                                        class="action-btn delete-btn"
                                        :class="{ 'opacity-50 cursor-not-allowed': isUIBlocked }"
                                        :disabled="isUIBlocked"
                                        @click.stop="deleteConfirmModal(task)"
                                        title="Delete task"
                                    >
                                        <icon-trash-lines />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </draggable>
                </div>

                <!-- Overdue Tasks Column -->
                <div class="board-column overdue-column" style="border-top: 4px solid #EF4444">
                    <div class="column-header">
                        <h3 class="column-title">
                            Overdue Tasks
                            <span class="badge">{{ overdueTasks.length }}</span>
                        </h3>
                    </div>

                    <div class="column-content">
                        <div
                            class="task-card overdue-task"
                            v-for="task in overdueTasks"
                            :key="task.id"
                            :style="`border-left: 3px solid ${priorityColors[task.priority]}`"
                        >
                            <div class="task-card-header">
                                <span class="task-id">ID-{{ task.id }}</span>
                                <span class="task-priority" :style="`background-color: ${priorityColors[task.priority]}`">
                                    {{ task.priority }}
                                </span>
                            </div>

                            <div class="task-card-body">
                                <h4 class="task-title">{{ task.title }}</h4>

                                <div class="project-badge" v-if="task.projectName">
                                    <span class="project-name">{{ task.projectName }}</span>
                                </div>

                                <div class="task-meta">
                                    <div class="meta-item">
                                        <icon-user class="meta-icon" />
                                        <span>{{ task.assignedToUserName }}</span>
                                    </div>
                                </div>
                                
                                <!-- Total Time Display -->
                                <div class="time-display">
                                    <div class="time-value">
                                        {{ formatTimeSpent(task) }}
                                    </div>
                                    <div class="time-label">
                                        / {{ task.estimatedTime }}h
                                    </div>
                                </div>
                                
                                <!-- Active Timer Component -->
                                <div class="active-timer-component" :class="{ 'timer-active': task.isTimerActive }">
                                    <div class="active-timer-info">
                                        <span class="active-timer-label">My Time:</span>
                                        <span class="active-timer-value" :class="{ 'timer-pulsing': task.isTimerActive }">{{ formatActiveTimerTime(task) }}</span>
                                    </div>
                                    <button
                                        @click.stop="toggleTimer(task)"
                                        class="active-timer-btn"
                                        :class="{ 'timer-running': task.isTimerActive, 'opacity-50 cursor-not-allowed': isUIBlocked }"
                                        :disabled="isUIBlocked"
                                        :title="task.isTimerActive ? 'Stop timer' : 'Start timer'"
                                    >
                                        <icon-clock />
                                    </button>
                                </div>

                                <div class="progress-bar-container">
                                    <div
                                        class="progress-bar"
                                        :style="`width: ${calculateProgress(task)}%; background-color: ${
                                            isTimeExceeded(task) ? '#EF4444' : priorityColors[task.priority]
                                        }`"
                                    ></div>
                                </div>
                            </div>

                            <div class="task-card-footer">
                                <div class="task-date overdue-date">
                                    <icon-calendar class="mr-1" />
                                    {{ formatDate(task.dueDate) }} (Overdue)
                                </div>

                                <div class="task-actions">
                                    <button
                                        class="action-btn notes-btn"
                                        :class="{ 'opacity-50 cursor-not-allowed': isUIBlocked }"
                                        :disabled="isUIBlocked"
                                        @click.stop="openTimerHistoryModal(task)"
                                        title="View Notes"
                                    >
                                        <icon-notes />
                                    </button>

                                    <button
                                        class="action-btn edit-btn"
                                        :class="{ 'opacity-50 cursor-not-allowed': isUIBlocked }"
                                        :disabled="isUIBlocked"
                                        @click.stop="editTask(task)"
                                        title="Edit task"
                                    >
                                        <icon-edit />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div v-if="overdueTasks.length === 0" class="no-overdue-tasks">
                            <div class="text-center p-4 text-gray-500">No overdue tasks found</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Task Modal -->
        <TransitionRoot appear :show="isAddTaskModal" as="template">
            <Dialog as="div" @close="isAddTaskModal = false" class="relative z-[51]">
                <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0" enter-to="opacity-100" leave="duration-200 ease-in" leave-from="opacity-100" leave-to="opacity-0">
                    <DialogOverlay class="fixed inset-0 bg-[black]/60" />
                </TransitionChild>

                <div class="fixed inset-0 overflow-y-auto">
                    <div class="flex min-h-full items-center justify-center px-4 py-8">
                        <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0 scale-95" enter-to="opacity-100 scale-100" leave="duration-200 ease-in" leave-from="opacity-100 scale-100" leave-to="opacity-0 scale-95">
                            <DialogPanel class="panel border-0 p-0 rounded-lg overflow-hidden w-full max-w-2xl text-black dark:text-white-dark">
                                <button
                                    type="button"
                                    class="absolute top-4 ltr:right-4 rtl:left-4 text-gray-400 hover:text-gray-800 dark:hover:text-gray-600 outline-none"
                                    @click="isAddTaskModal = false"
                                >
                                    <icon-x />
                                </button>
                                <div class="text-lg font-medium bg-[#fbfbfb] dark:bg-[#121c2c] ltr:pl-5 rtl:pr-5 py-3 ltr:pr-[50px] rtl:pl-[50px]">
                                    {{ paramsTask.id ? 'Edit Task' : 'Create New Task' }}
                                </div>
                                <div class="p-5">
                                    <form @submit.prevent="saveTask">
                                        <div class="grid gap-5">
                                            <div class="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label for="taskTitle">Task Title*</label>
                                                    <input id="taskTitle" v-model="paramsTask.title" type="text" class="form-input" placeholder="Enter task title" required />
                                                </div>
                                                <div>
                                                    <label for="taskPriority">Priority*</label>
                                                    <select id="taskPriority" v-model="paramsTask.priority" class="form-select" required>
                                                        <option value="Low">Low</option>
                                                        <option value="Medium">Medium</option>
                                                        <option value="High">High</option>
                                                        <option value="Critical">Critical</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div>
                                                <label for="taskDescription">Description</label>
                                                <textarea id="taskDescription" v-model="paramsTask.description" class="form-textarea min-h-[100px]" placeholder="Enter task description"></textarea>
                                            </div>

                                            <div class="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label for="startDate">Start Date</label>
                                                    <input id="startDate" v-model="paramsTask.startDate" type="date" class="form-input" />
                                                </div>
                                                <div>
                                                    <label for="dueDate">Due Date</label>
                                                    <input id="dueDate" v-model="paramsTask.dueDate" type="date" class="form-input" />
                                                </div>
                                            </div>

                                            <div>
                                                <label for="estimatedTime">Estimated Hours*</label>
                                                <input id="estimatedTime" v-model.number="paramsTask.estimatedTime" type="number" class="form-input" placeholder="Estimated hours" min="0" step="0.5" required />
                                            </div>

                                            <div>
                                                <label for="taskColumn">Status*</label>
                                                <select id="taskColumn" v-model="paramsTask.status" class="form-select" required>
                                                    <option value="">Select status</option>
                                                    <option v-for="column in taskColumns" :key="column.id" :value="column.id">
                                                        {{ column.title }}
                                                    </option>
                                                </select>
                                            </div>
                                        </div>

                                        <div class="flex justify-end items-center mt-8">
                                            <button type="button" class="btn btn-outline-danger" @click="isAddTaskModal = false">
                                                Cancel
                                            </button>
                                            <button type="submit" class="btn btn-primary ltr:ml-4 rtl:mr-4">
                                                {{ paramsTask.id ? 'Update Task' : 'Create Task' }}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </TransitionRoot>

        <!-- Delete Confirmation Modal -->
        <TransitionRoot appear :show="isDeleteModal" as="template">
            <Dialog as="div" @close="isDeleteModal = false" class="relative z-[51]">
                <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0" enter-to="opacity-100" leave="duration-200 ease-in" leave-from="opacity-100" leave-to="opacity-0">
                    <DialogOverlay class="fixed inset-0 bg-[black]/60" />
                </TransitionChild>

                <div class="fixed inset-0 overflow-y-auto">
                    <div class="flex min-h-full items-center justify-center px-4 py-8">
                        <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0 scale-95" enter-to="opacity-100 scale-100" leave="duration-200 ease-in" leave-from="opacity-100 scale-100" leave-to="opacity-0 scale-95">
                            <DialogPanel class="panel border-0 p-0 rounded-lg overflow-hidden w-full max-w-lg text-black dark:text-white-dark">
                                <button
                                    type="button"
                                    class="absolute top-4 ltr:right-4 rtl:left-4 text-gray-400 hover:text-gray-800 dark:hover:text-gray-600 outline-none"
                                    @click="isDeleteModal = false"
                                >
                                    <icon-x />
                                </button>
                                <div class="text-lg font-medium bg-[#fbfbfb] dark:bg-[#121c2c] ltr:pl-5 rtl:pr-5 py-3 ltr:pr-[50px] rtl:pl-[50px]">
                                    Delete Task
                                </div>
                                <div class="p-5 text-center">
                                    <div class="text-white bg-danger ring-4 ring-danger/30 p-4 rounded-full w-fit mx-auto">
                                        <icon-trash-lines />
                                    </div>
                                    <div class="text-base sm:w-3/4 mx-auto mt-5">
                                        Are you sure you want to delete task <strong>"{{ selectedTask?.title }}"</strong>?
                                    </div>

                                    <div class="flex justify-center items-center mt-8">
                                        <button type="button" class="btn btn-outline-danger" @click="isDeleteModal = false">
                                            Cancel
                                        </button>
                                        <button type="button" class="btn btn-primary ltr:ml-4 rtl:mr-4" @click="deleteTask()">
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </TransitionRoot>

        <!-- Timer History Modal -->
        <div v-if="showTimerHistoryModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" @click.self="closeTimerHistoryModal">
            <div class="bg-white dark:bg-[#0e1726] rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                <!-- Modal Header -->
                <div class="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
                    <h3 class="text-xl font-semibold text-gray-800 dark:text-white-light">
                        Timer History - {{ selectedTaskForHistory?.title }}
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

                    <!-- Timer History List -->
                    <div v-else-if="timerHistory.length > 0" class="space-y-4">
                        <div
                            v-for="timer in timerHistory"
                            :key="timer.id"
                            class="p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md transition-shadow"
                        >
                            <div class="flex justify-between items-start mb-3">
                                <div class="flex-1">
                                    <div class="flex items-center gap-3 mb-2">
                                        <span class="font-mono text-lg font-semibold text-primary">
                                            {{ formatTimeFromMinutes(timer.spentTime || 0) }}
                                        </span>
                                        <span class="text-xs text-gray-500 dark:text-gray-400">
                                            {{ formatTimerDate(timer.startTime) }} - {{ timer.endTime ? formatTimerDate(timer.endTime) : 'Running' }}
                                        </span>
                                    </div>
                                    <div v-if="timer.createdByName" class="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                        Created by: {{ timer.createdByName }}
                                    </div>
                                    <div v-if="timer.updatedByName && timer.updatedByName !== timer.createdByName" class="text-xs text-gray-500 dark:text-gray-400">
                                        Updated by: {{ timer.updatedByName }}
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Notes Section with Inline Editing -->
                            <div class="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Notes:
                                </label>
                                <div v-if="editingTimerNotes[timer.id] !== undefined" class="space-y-2">
                                    <textarea
                                        v-model="editingTimerNotes[timer.id]"
                                        class="form-textarea w-full"
                                        rows="3"
                                        placeholder="Write your notes here..."
                                    ></textarea>
                                    <div class="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            class="btn btn-outline-secondary btn-sm"
                                            @click="cancelEditTimerNotes(timer.id)"
                                            :disabled="savingTimerNotes[timer.id]"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            class="btn btn-primary btn-sm"
                                            @click="saveTimerNotes(timer.id)"
                                            :disabled="savingTimerNotes[timer.id]"
                                        >
                                            <span v-if="savingTimerNotes[timer.id]" class="animate-spin mr-2">⏳</span>
                                            <span>Save</span>
                                        </button>
                                    </div>
                                </div>
                                <div v-else>
                                    <p v-if="timer.notes && timer.notes.trim()" class="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{{ timer.notes }}</p>
                                    <p v-else class="text-sm text-gray-400 dark:text-gray-500 italic">No notes</p>
                                    <div class="flex gap-2 mt-2">
                                        <button
                                            type="button"
                                            class="btn btn-outline-primary btn-sm"
                                            @click="startEditTimerNotes(timer.id, timer.notes || '')"
                                            :title="timer.notes && timer.notes.trim() ? 'Edit Note' : 'Add Note'"
                                        >
                                            <svg v-if="timer.notes && timer.notes.trim()" class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            <svg v-else class="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                                            </svg>
                                            {{ timer.notes && timer.notes.trim() ? 'Edit Note' : 'Add Note' }}
                                        </button>
                                        <button
                                            v-if="timer.notes && timer.notes.trim()"
                                            type="button"
                                            class="btn btn-outline-danger btn-sm"
                                            @click="confirmDeleteTimerNotes(timer.id)"
                                            title="Delete Note"
                                            :disabled="savingTimerNotes[timer.id]"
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

                    <!-- Empty State -->
                    <div v-else class="text-center py-10 text-gray-500 dark:text-gray-400">
                        No timer history found.
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { TransitionRoot, TransitionChild, Dialog, DialogPanel, DialogOverlay } from '@headlessui/vue';
import { VueDraggableNext as draggable } from 'vue-draggable-next';
import VueMultiselect from 'vue-multiselect';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';
import { useRouter } from 'vue-router';
import { debounce } from 'lodash';

// Components
import IconPlus from '@/components/icon/icon-plus.vue';
import IconCalendar from '@/components/icon/icon-calendar.vue';
import IconEdit from '@/components/icon/icon-edit.vue';
import IconTrashLines from '@/components/icon/icon-trash-lines.vue';
import IconX from '@/components/icon/icon-x.vue';
import IconUser from '@/components/icon/icon-user.vue';
import IconClock from '@/components/icon/icon-clock.vue';
import IconNotes from '@/components/icon/icon-notes.vue';

// Types
interface Task {
    id: number;
    taskNumber: string;
    title: string;
    description: string;
    taskType: string;
    status: string;
    priority: string;
    label: string;
    startDate: string | null;
    dueDate: string | null;
    assignedToId: number;
    assignedToUserName: string | null;
    reportedById: number;
    reportedByUserName: string | null;
    estimatedTime: number;
    actualEstimatedTime: number;
    projectId: number;
    projectName: string;
    isTimerActive: boolean;
    assignedManagerId: number;
    assignedManagerName: string | null;
    assignedManagerEmail: string | null;
    spentTime: number; // total spent time by all users (in minutes)
    isBillable: boolean;
    activeTimerTime: number; // spent time for current user when timer is active (in minutes)
}

interface TaskColumn {
    id: string;
    title: string;
}

interface User {
    id: number;
    name: string;
}

interface Project {
    id: number;
    projectName: string;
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

// Meta
useMeta({ title: 'Task Board' });
const router = useRouter();

// State
const taskColumns = ref<TaskColumn[]>([
    { id: 'To do', title: 'To do' },
    { id: 'In Progress', title: 'In Progress' },
    { id: 'Review', title: 'Review' },
    { id: 'Completed', title: 'Completed' },
]);

const columnColors: Record<string, string> = {
    'To do': '#8B5CF6',
    'In Progress': '#3B82F6',
    'Review': '#F59E0B',
    'Completed': '#10B981',
};

const priorityColors: Record<string, string> = {
    Low: '#6B7280',
    Medium: '#3B82F6',
    High: '#EF4444',
    Critical: '#8B5CF6',
};

const tasks = ref<Task[]>([]);
const overdueTasks = ref<Task[]>([]);
const loading = ref(false);
const users = ref<User[]>([]);
const projects = ref<Project[]>([]);
const activeTimers = ref<Record<number, { startTime: Date; intervalId: number }>>({});
const isDragging = ref(false);
const movingTasks = ref<number[]>([]);

const STORAGE_KEY = 'taskBoardFilters';

// Abort/cancellation and race control for fetchTasks
let currentController: AbortController | null = null;
let requestSeq = 0;

// Filters - Initialize from localStorage if available
const initialFilters = JSON.parse(
    localStorage.getItem(STORAGE_KEY) ||
        JSON.stringify({
            title: '',
            status: '',
            reportedBy: null,
            assignedTo: null,
            startDate: '',
            dueDate: '',
            project: null,
        }),
);

const filters = ref<{
    title: string;
    status: string;
    reportedBy: User | null;
    assignedTo: User | null;
    startDate: string;
    dueDate: string;
    project: Project | null;
}>({
    title: initialFilters.title,
    status: initialFilters.status,
    reportedBy: initialFilters.reportedBy,
    assignedTo: initialFilters.assignedTo,
    startDate: initialFilters.startDate,
    dueDate: initialFilters.dueDate,
    project: initialFilters.project,
});

// Persist filters to localStorage
watch(
    filters,
    newFilters => {
        const filtersToStore = {
            ...newFilters,
            reportedBy: newFilters.reportedBy
                ? {
                      id: newFilters.reportedBy.id,
                      name: newFilters.reportedBy.name,
                  }
                : null,
            assignedTo: newFilters.assignedTo
                ? {
                      id: newFilters.assignedTo.id,
                      name: newFilters.assignedTo.name,
                  }
                : null,
            project: newFilters.project
                ? {
                      id: newFilters.project.id,
                      projectName: newFilters.project.projectName,
                  }
                : null,
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(filtersToStore));
    },
    { deep: true },
);

// Task helpers
const getTasksByColumn = (columnId: string): Task[] => {
    return tasks.value.filter(task => task.status === columnId && !isTaskMoving(task.id));
};

const isTaskMoving = (taskId: number) => movingTasks.value.includes(taskId);

const isUIBlocked = computed(() => loading.value || isDragging.value);

// Fetching
const fetchTasks = async () => {
    // Cancel any in-flight request
    if (currentController) {
        currentController.abort();
    }
    currentController = new AbortController();
    const mySeq = ++requestSeq;

    loading.value = true;

    try {
        const params: Record<string, any> = {
            title: filters.value.title,
            status: filters.value.status,
            startDate: filters.value.startDate,
            dueDate: filters.value.dueDate,
        };

        if (filters.value.reportedBy) {
            params.reportedBy =
                typeof filters.value.reportedBy === 'object' ? filters.value.reportedBy.id : filters.value.reportedBy;
        }
        if (filters.value.assignedTo) {
            params.assignedTo =
                typeof filters.value.assignedTo === 'object' ? filters.value.assignedTo.id : filters.value.assignedTo;
        }
        if (filters.value.project) {
            params.projectId =
                typeof filters.value.project === 'object' ? filters.value.project.id : filters.value.project;
        }

        // Overdue must ignore title/status/date filters (client: selecting
        // "today" must not shrink overdue). Keep assignee/reporter/project so
        // default Assigned To scoping and those flows stay unchanged.
        const overdueParams: Record<string, any> = { isDeadline: true };
        if (params.reportedBy != null) overdueParams.reportedBy = params.reportedBy;
        if (params.assignedTo != null) overdueParams.assignedTo = params.assignedTo;
        if (params.projectId != null) overdueParams.projectId = params.projectId;

        const [regularTasksResponse, overdueTasksResponse] = await Promise.all([
            api.get('/api/v1/tasks', { params, signal: currentController.signal }),
            api.get('/api/v1/tasks', { params: overdueParams, signal: currentController.signal }),
        ]);

        // Ignore stale responses (arriving out of order)
        if (mySeq !== requestSeq) return;

        // Apply fresh data to screen (hard replace + sync timers)
        resetTasksFromResponses(regularTasksResponse.data || [], overdueTasksResponse.data || []);
    } catch (error: any) {
        // Swallow abort/cancel quietly
        const code = error?.code || error?.name;
        if (code !== 'ERR_CANCELED' && code !== 'CanceledError' && code !== 'AbortError') {
            showMessage('Failed to fetch tasks', 'error');
            console.error('Error fetching tasks:', error);
        }
    } finally {
        // Only clear loading for the latest request
        if (mySeq === requestSeq) {
            loading.value = false;
            currentController = null;
        }
    }
};

const resetTasksFromResponses = (regular: any[], overdue: any[]) => {
    // Track which tasks have active timers (from server)
    const nextActiveTimerIds = new Set<number>();

    // Replace regular tasks array
    tasks.value = regular.map((task: any) => {
        const mapped: Task = {
            ...task,
            isTimerActive: !!task.isTimerActive,
            spentTime: task.spentTime || 0,
            activeTimerTime: task.activeTimerTime || 0,
            projectId: task.projectId,
            projectName: task.projectName,
        };
        if (mapped.isTimerActive) nextActiveTimerIds.add(mapped.id);
        return mapped;
    });

    // Replace overdue tasks (never run timers here)
    overdueTasks.value = overdue.map((task: any) => {
        const mapped: Task = {
            ...task,
            isTimerActive: false,
            spentTime: task.spentTime || 0,
            activeTimerTime: task.activeTimerTime || 0,
            projectId: task.projectId,
            projectName: task.projectName,
        };
        return mapped;
    });

    // Stop intervals for tasks that are no longer active
    Object.keys(activeTimers.value).forEach(idStr => {
        const id = Number(idStr);
        if (!nextActiveTimerIds.has(id)) {
            clearInterval(activeTimers.value[id].intervalId);
            delete activeTimers.value[id];
        }
    });

    // Start intervals for tasks that are active but don't have a local interval yet
    tasks.value.forEach(t => {
        if (t.isTimerActive && !activeTimers.value[t.id]) {
            const startTime = new Date();
            const intervalId = window.setInterval(() => {
                updateTaskTime(t.id);
            }, 1000);
            activeTimers.value[t.id] = { startTime, intervalId };
        }
    });
};

const clearFilters = () => {
    filters.value = {
        title: '',
        status: '',
        reportedBy: null,
        assignedTo: null,
        startDate: '',
        dueDate: '',
        project: null,
    };
    localStorage.removeItem(STORAGE_KEY);
    fetchTasks();
};

const debouncedFetchTasks = debounce(fetchTasks, 500);

// Data fetching for users and projects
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
        projects.value = response.data;
    } catch (error) {
        console.error('Error fetching projects:', error);
    }
};

// Drag & Drop
const onDragEnd = async (event: any) => {
    if (isDragging.value || loading.value) return;
    isDragging.value = true;

    try {
        if (!event || !event.item || !event.to) {
            console.error('Invalid drag event:', event);
            return;
        }

        const taskId = event.item.dataset?.id;
        const targetColumn = event.to.closest('[data-column-id]');
        const newColumnId = targetColumn?.dataset?.columnId;

        if (!taskId || !newColumnId) {
            console.error('Missing required IDs:', { taskId, newColumnId });
            return;
        }

        const taskIdNum = parseInt(taskId, 10);
        const taskIndex = tasks.value.findIndex(t => t.id === taskIdNum);
        if (taskIndex === -1) return;

        movingTasks.value.push(taskIdNum);

        const originalTask = { ...tasks.value[taskIndex] };

        // Optimistic UI
        tasks.value[taskIndex] = {
            ...originalTask,
            status: newColumnId,
        };

        try {
            await api.put(`/api/v1/tasks/${taskId}`, {
                status: newColumnId,
            });
            showMessage(`Task moved successfully`);
        } catch (error) {
            tasks.value[taskIndex] = originalTask;
            showMessage('Failed to update task status', 'error');
            console.error('Drag error:', error);
        }
    } finally {
        movingTasks.value = movingTasks.value.filter(id => id !== parseInt(event.item.dataset?.id, 10));
        isDragging.value = false;
    }
};

// Timers
const toggleTimer = async (task: Task) => {
    try {
        if (task.isTimerActive) {
            await api.put(`/api/v1/tasks/${task.id}/end-timer`);
            showMessage('Timer stopped successfully');

            if (activeTimers.value[task.id]) {
                clearInterval(activeTimers.value[task.id].intervalId);
                delete activeTimers.value[task.id];
            }
        } else {
            await api.put(`/api/v1/tasks/${task.id}/start-timer`);
            showMessage('Timer started successfully');

            const startTime = new Date();
            const intervalId = window.setInterval(() => {
                updateTaskTime(task.id);
            }, 1000);

            activeTimers.value[task.id] = { startTime, intervalId };
        }

        task.isTimerActive = !task.isTimerActive;

        // Refresh tasks to get authoritative timing from server
        await fetchTasks();
    } catch (error) {
        showMessage('Failed to toggle timer', 'error');
        console.error('Error toggling timer:', error);
    }
};

const updateTaskTime = (taskId: number) => {
    const idx = tasks.value.findIndex(t => t.id === taskId);
    if (idx === -1 || !activeTimers.value[taskId]) return;

    // Force reactivity to update time display
    tasks.value = [...tasks.value];
};

// Display helpers
const formatTimeSpent = (task: Task) => {
    // Use total spentTime (by all users) for main display - NO real-time increment
    const totalMinutes = task.spentTime || 0;

    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);

    return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
};

const formatActiveTimerTime = (task: Task) => {
    // Format activeTimerTime with real-time increment when timer is active
    let totalMinutes = task.activeTimerTime || 0;

    if (task.isTimerActive && activeTimers.value[task.id]) {
        const timerInfo = activeTimers.value[task.id];
        const secondsElapsed = Math.floor((new Date().getTime() - timerInfo.startTime.getTime()) / 1000);
        totalMinutes += secondsElapsed / 60;
    }

    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);

    return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
};

const calculateProgress = (task: Task) => {
    if (!task.estimatedTime) return 0;

    // Use total spent time (by all users) for progress calculation - NO real-time increment
    const totalMinutes = task.spentTime || 0;

    const estimatedMinutes = task.estimatedTime * 60;
    const progress = Math.round((totalMinutes / estimatedMinutes) * 100);
    return Math.min(Math.max(progress, 0), 100);
};

const isTimeExceeded = (task: Task) => {
    if (!task.estimatedTime) return false;
    const estimatedMinutes = task.estimatedTime * 60;
    return (task.spentTime || 0) > estimatedMinutes;
};

const truncateDescription = (text: string = '', length: number = 60) => {
    if (!text) return 'No description';
    return text.length > length ? text.substring(0, length) + '...' : text;
};

const formatDate = (dateString: string | null) => {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
};

// Format time from minutes to HH:MM
const formatTimeFromMinutes = (minutes: number): string => {
    const wholeMinutes = Math.floor(minutes);
    const hours = Math.floor(wholeMinutes / 60);
    const mins = wholeMinutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

// Format date for timer history display
const formatTimerDate = (dateString?: string): string => {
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

// Modal actions
const addEditTask = (columnId: string | null = null, task: Task | null = null) => {
    paramsTask.value = {
        id: null,
        title: '',
        description: '',
        priority: 'Medium',
        startDate: '',
        dueDate: '',
        estimatedTime: 0,
        status: columnId || '',
    };

    if (task) {
        paramsTask.value = {
            id: task.id,
            title: task.title,
            description: task.description || '',
            priority: task.priority,
            startDate: task.startDate || '',
            dueDate: task.dueDate || '',
            estimatedTime: task.estimatedTime,
            status: task.status,
        };
    }

    isAddTaskModal.value = true;
};

const editTask = (task: Task) => {
    router.push({
        name: 'task-management-add',
        params: {
            taskId: task.id.toString(),
        },
    });
};

const paramsTask = ref({
    id: null as number | null,
    title: '',
    description: '',
    priority: 'Medium',
    startDate: '',
    dueDate: '',
    estimatedTime: 0,
    status: '',
});

const selectedTask = ref<Task | null>(null);
const isAddTaskModal = ref(false);
const isDeleteModal = ref(false);

// Timer History Modal State
const showTimerHistoryModal = ref(false);
const selectedTaskForHistory = ref<Task | null>(null);
const timerHistory = ref<TimerHistory[]>([]);
const timerHistoryLoading = ref(false);
const editingTimerNotes = ref<Record<number, string>>({});
const savingTimerNotes = ref<Record<number, boolean>>({});

const saveTask = async () => {
    try {
        if (!paramsTask.value.title || !paramsTask.value.status) {
            showMessage('Please fill all required fields.', 'error');
            return;
        }

        if (paramsTask.value.id) {
            await api.put(`/api/v1/tasks/${paramsTask.value.id}`, paramsTask.value);
            showMessage('Task updated successfully.');
        } else {
            await api.post('/api/v1/tasks', paramsTask.value);
            showMessage('Task created successfully.');
        }

        fetchTasks();
        isAddTaskModal.value = false;
    } catch (error) {
        showMessage('Failed to save task', 'error');
        console.error('Error saving task:', error);
    }
};

const deleteConfirmModal = (task: Task) => {
    selectedTask.value = task;
    isDeleteModal.value = true;
};

const deleteTask = async () => {
    if (!selectedTask.value) return;

    try {
        await api.delete(`/api/v1/tasks/${selectedTask.value.id}`);
        showMessage('Task deleted successfully.');

        if (activeTimers.value[selectedTask.value.id]) {
            clearInterval(activeTimers.value[selectedTask.value.id].intervalId);
            delete activeTimers.value[selectedTask.value.id];
        }

        fetchTasks();
    } catch (error) {
        showMessage('Failed to delete task', 'error');
        console.error('Error deleting task:', error);
    } finally {
        isDeleteModal.value = false;
    }
};

// Utilities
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

// Auth helper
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

// Timer History Functions
// Open Timer History Modal
const openTimerHistoryModal = async (task: Task) => {
    selectedTaskForHistory.value = task;
    showTimerHistoryModal.value = true;
    timerHistory.value = [];
    editingTimerNotes.value = {};
    savingTimerNotes.value = {};
    await fetchTimerHistory(task.id);
};

// Close Timer History Modal
const closeTimerHistoryModal = () => {
    showTimerHistoryModal.value = false;
    selectedTaskForHistory.value = null;
    timerHistory.value = [];
    editingTimerNotes.value = {};
    savingTimerNotes.value = {};
};

// Fetch Timer History (GET /api/v1/tasks/{taskId}/timers)
const fetchTimerHistory = async (taskId: number) => {
    timerHistoryLoading.value = true;
    try {
        const response = await api.get<TimerHistory[]>(`/api/v1/tasks/${taskId}/timers`);
        
        // Sort by ID in descending order (newest first)
        const sortedHistory = (response.data || []).sort((a, b) => b.id - a.id);
        timerHistory.value = sortedHistory;
    } catch (error) {
        console.error('Error fetching timer history:', error);
        showMessage('Failed to fetch timer history', 'error');
    } finally {
        timerHistoryLoading.value = false;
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
    } catch (error) {
        console.error('Error deleting timer notes:', error);
        showMessage('Failed to delete note', 'error');
    } finally {
        savingTimerNotes.value[timerId] = false;
    }
};

// Labels
const userLabel = (user: User) => (user ? user.name : '');
const projectLabel = (project: Project) => (project ? project.projectName : '');

// Lifecycle
onMounted(async () => {
    await Promise.all([fetchUsers(), fetchProjects()]);

    const loggedInUserId = getUserIdFromToken();

    // Rehydrate user/project references from stored IDs
    if (filters.value.reportedBy) {
        filters.value.reportedBy = users.value.find(u => u.id === (filters.value.reportedBy as User).id) || null;
    }

    if (!filters.value.assignedTo && loggedInUserId) {
        const currentUser = users.value.find(u => u.id === loggedInUserId);
        if (currentUser) {
            filters.value.assignedTo = currentUser;
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    ...filters.value,
                    assignedTo: { id: currentUser.id, name: currentUser.name },
                }),
            );
        }
    } else if (filters.value.assignedTo) {
        filters.value.assignedTo = users.value.find(u => u.id === (filters.value.assignedTo as User).id) || null;
    }

    if (filters.value.project) {
        filters.value.project = projects.value.find(p => p.id === (filters.value.project as Project).id) || null;
    }

    fetchTasks();
});

onUnmounted(() => {
    // Clear all intervals when component is destroyed
    Object.values(activeTimers.value).forEach(timer => {
        clearInterval(timer.intervalId);
    });
    if (currentController) currentController.abort();
});
</script>

<style scoped>
.task-board-container {
    @apply p-4;
}

.board-controls {
    @apply shadow-sm;
}

.filter-group {
    @apply flex items-center;
}

.filter-label {
    @apply mr-2 text-sm font-medium text-gray-700 dark:text-gray-300;
}

.filter-input {
    @apply border border-gray-300 dark:border-gray-600 rounded-md px-3 py-1.5 text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300;
}

.filter-select {
    @apply border border-gray-300 dark:border-gray-600 rounded-md px-3 py-1.5 text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300;
}

.board-wrapper {
    @apply overflow-x-auto pb-4;
}

.board-columns-container {
    @apply flex gap-4 min-w-max;
}

.board-column {
    @apply w-72 bg-white dark:bg-gray-800 rounded-lg shadow-sm flex flex-col;
    min-height: 70vh;
}

.overdue-column {
    @apply w-80;
    min-height: 70vh;
}

.column-header {
    @apply p-3 border-b border-gray-200 dark:border-gray-700;
}

.column-title {
    @apply text-sm font-semibold flex items-center justify-between;
}

.badge {
    @apply bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-xs font-medium px-2.5 py-0.5 rounded-full;
}

.column-content {
    @apply p-2 flex-1 overflow-y-auto;
    min-height: 100px;
}

.task-card {
    @apply mb-3 bg-white dark:bg-gray-700 rounded shadow-sm p-3 cursor-move;
    transition: all 0.2s ease;
}

.task-card:hover {
    @apply shadow-md;
}

.overdue-task {
    @apply bg-red-50 dark:bg-red-900/10;
    border-left: 3px solid #ef4444 !important;
}

.overdue-task .task-title {
    @apply font-semibold;
}

.overdue-date {
    @apply text-red-500 dark:text-red-400;
}

.task-card-header {
    @apply flex justify-between items-center mb-2;
}

.task-id {
    @apply text-xs text-gray-500 dark:text-gray-400;
}

.task-priority {
    @apply text-xs text-white px-2 py-0.5 rounded-full;
}

.task-title {
    @apply text-sm font-medium mb-1 text-gray-800 dark:text-gray-200;
}

.task-description {
    @apply text-xs text-gray-600 dark:text-gray-400 mb-3;
}

.task-meta {
    @apply flex justify-between items-center text-xs mb-3;
}

.meta-item {
    @apply flex items-center text-gray-600 dark:text-gray-400;
}

.meta-icon {
    @apply w-3 h-3 mr-1;
}

.progress-bar-container {
    @apply w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1.5 mb-3;
}

.progress-bar {
    @apply h-1.5 rounded-full;
}

.task-card-footer {
    @apply flex justify-between items-center text-xs;
}

.task-date {
    @apply flex items-center text-gray-500 dark:text-gray-400;
}

.task-actions {
    @apply flex items-center space-x-2;
}

.action-btn {
    @apply p-1 rounded text-gray-500 hover:text-gray-700 dark:hover:text-gray-300;
}

.edit-btn {
    @apply hover:text-blue-500;
}

.delete-btn {
    @apply hover:text-red-500;
}

.notes-btn {
    @apply hover:text-green-500;
}

.add-task-btn {
    @apply w-full py-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 flex items-center justify-center;
}

.sortable-ghost {
    opacity: 0.5;
    background: #c8ebfb;
    @apply border border-blue-300;
}

.sortable-drag {
    opacity: 1 !important;
    @apply shadow-lg transform rotate-1;
}

/* Timer visuals */
.timer-btn {
    @apply p-1 rounded text-gray-500 hover:text-gray-700 dark:hover:text-gray-300;
}

.timer-btn.timer-running {
    @apply text-red-500 animate-pulse;
}

.timer-btn:hover {
    @apply text-blue-500;
}

.time-exceeded {
    @apply bg-red-50 dark:bg-red-900/20;
    border-left: 3px solid #ef4444 !important;
}

.time-started {
    @apply bg-green-50 dark:bg-green-900/20;
    border-left: 3px solid #10b981 !important;
}

.time-exceeded.time-started {
    @apply bg-yellow-50 dark:bg-yellow-900/20;
    border-left: 3px solid #f59e0b !important;
}

.no-overdue-tasks {
    @apply text-center p-4 text-gray-500;
}

/* Scrollbar styling */
.column-content::-webkit-scrollbar {
    width: 6px;
}

.column-content::-webkit-scrollbar-track {
    @apply bg-gray-100 dark:bg-gray-700;
}

.column-content::-webkit-scrollbar-thumb {
    @apply bg-gray-300 dark:bg-gray-600 rounded-full;
}

.column-content::-webkit-scrollbar-thumb:hover {
    @apply bg-gray-400 dark:bg-gray-500;
}

.project-badge {
    @apply mb-3;
}

.project-name {
    @apply inline-block bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 text-xs font-medium px-2 py-1 rounded;
}

.time-display {
    @apply flex items-center justify-center mb-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-md;
}

.time-value {
    @apply text-lg font-bold text-blue-600 dark:text-blue-400;
}

.time-label {
    @apply text-xs text-gray-900 dark:text-gray-400 ml-4;
}

.active-timer-component {
    @apply flex items-center justify-between mt-2 p-2 bg-gray-50 dark:bg-gray-700 rounded-md;
}

.active-timer-component.timer-active {
    @apply bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800;
}

.active-timer-info {
    @apply flex items-center space-x-2;
}

.active-timer-label {
    @apply text-xs text-gray-600 dark:text-gray-400 font-medium;
}

.active-timer-value {
    @apply text-xs font-bold text-green-600 dark:text-green-400;
}

.active-timer-value.timer-pulsing {
    @apply text-lg font-bold text-green-500 dark:text-green-400;
    animation: pulse 1.5s infinite;
}

.active-timer-btn {
    @apply p-1 rounded text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors;
}

.active-timer-btn.timer-running {
    @apply text-red-500 animate-pulse;
}

.active-timer-btn:hover {
    @apply text-blue-500;
}

@keyframes pulse {
    0% {
        transform: scale(1);
    }
    50% {
        transform: scale(1.2);
    }
    100% {
        transform: scale(1);
    }
}

/* While a task is being optimistically moved */
.task-moving {
    opacity: 0.5;
    pointer-events: none;
    transform: scale(0.95);
    transition: all 0.2s ease;
}

/* Duplicate styles from original to avoid missing anything */
.sortable-ghost {
    opacity: 0.5;
    background: #c8ebfb;
    @apply border border-blue-300;
}

.sortable-drag {
    opacity: 1 !important;
    @apply shadow-lg;
    transform: rotate(1deg) scale(1.02);
}

/* VueMultiselect specific styles */
:deep(.multiselect) {
    min-width: 180px;
    max-width: 200px;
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

/* Loading overlay */
.loading-overlay {
    position: absolute;
    inset: 0;
    background: rgba(17, 24, 39, 0.35); /* gray-900/35 */
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 60;
    backdrop-filter: blur(2px);
}

.loading-panel {
    @apply bg-white dark:bg-gray-800 rounded-xl shadow-lg px-6 py-4;
    display: flex;
    align-items: center;
    gap: 12px;
}

.spinner {
    width: 22px;
    height: 22px;
    border: 3px solid rgba(0, 0, 0, 0.1);
    border-top-color: currentColor;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
}

.loading-text {
    @apply text-sm font-medium text-gray-700 dark:text-gray-200;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}
</style>
```
