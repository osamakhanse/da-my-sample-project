<template>
  <div class="panel px-0 flex-1 py-4 bg-gray-50">
    <!-- Loading overlay -->
    <div v-if="isLoading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <span
        class="animate-[spin_3s_linear_infinite] border-8 border-r-warning border-l-primary border-t-danger border-b-success rounded-full w-14 h-14 inline-block align-middle m-auto"></span>
    </div>
    <!-- Form Header -->
    <div class="flex items-center justify-between mb-6 bg-white p-4 rounded-lg shadow-sm">
      <div>
        <h1 class="text-2xl font-semibold text-gray-800">
          {{ taskId ? 'Edit Task' : 'Create Task' }}
        </h1>
        <div v-if="taskData.taskNumber" class="text-sm text-gray-500 mt-1">
          {{ taskData.taskNumber }}
        </div>
      </div>
      <div class="flex items-center space-x-2">
        <button
          type="button"
          class="btn btn-outline-secondary"
          @click="handleCancel"
        >
          Cancel
        </button>
        <button
          v-if="!taskId || canEditTask"
          type="button"
          class="btn btn-primary"
          @click="saveTask"
        >
          {{ taskId ? 'Update Task' : 'Create Task' }}
        </button>
      </div>
    </div>

    <!-- Main Content -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left Column (Main Content) -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Task Selection Section -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Task Selection</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Project*</label>
              <VueMultiselect
                v-model="selectedProject"
                :options="projects"
                :custom-label="projectLabel"
                placeholder="Select Project"
                :searchable="true"
                :internal-search="true"
                :allow-empty="false"
                @select="handleProjectChange"
                :class="{'multiselect-invalid': !selectedProject}"
              >
                <template v-slot:noResult>
                  <div class="text-gray-500 p-2 text-sm">
                    No projects found
                  </div>
                </template>
              </VueMultiselect>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Select Task</label>
              <VueMultiselect
                v-model="selectedTask"
                :options="filteredProjectTasks"
                :custom-label="taskLabel"
                placeholder="Create New Task"
                :searchable="true"
                :internal-search="true"
                :allow-empty="false"
                @select="handleTaskChange"
              >
                <template v-slot:noResult>
                  <div class="text-gray-500 p-2 text-sm">
                    No tasks found
                  </div>
                </template>
                <template v-slot:option="{ option }">
                  <div class="flex justify-between items-center">
                    <span>{{ option.taskNumber }} - {{ option.title }} - {{ option.startDate }} - {{ option.dueDate }}</span>
                    <span v-if="option.id === 0" class="text-xs text-gray-500">(New Task)</span>
                  </div>
                </template>
              </VueMultiselect>
            </div>
          </div>
        </div>

        <!-- Task Header -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Task Type</label>
            <select
              v-model="taskData.taskType"
              class="form-select w-full"
            >
              <option value="Normal">Normal Task</option>
              <option value="Project Management">Project Management</option>
            </select>
          </div>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Task Title*</label>
            <input
              v-model="taskData.title"
              type="text"
              class="w-full text-xl font-semibold border border-gray-300 rounded-md px-3 py-2 focus:border-primary focus:ring-primary"
              placeholder="Enter task title"
              required
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              v-model="taskData.description"
              class="w-full border border-gray-300 rounded-md px-3 py-2 focus:border-primary focus:ring-primary min-h-[120px]"
              placeholder="Add detailed description..."
            ></textarea>
          </div>
        </div>

        <!-- Time Tracking Section -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Time Tracking</h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="bg-gray-50 p-3 rounded-md">
              <label class="block text-sm font-medium text-gray-700 mb-1">Estimate (hours)</label>
              <input
                v-model="taskData.estimatedTime"
                type="number"
                class="form-input w-full bg-white"
                min="0"
                step="0.5"
                placeholder="0.0"
              />
            </div>
            <div class="bg-gray-50 p-3 rounded-md">
              <label class="block text-sm font-medium text-gray-700 mb-1">Time Spent</label>
              <input
                :value="formatSpentTime(totalTimeSpent)"
                type="text"
                class="form-input w-full bg-gray-100"
                readonly
              />
            </div>
            <div class="flex items-end">
              <button
                v-if="taskData.isTimerActive"
                class="btn btn-danger w-full py-3"
                @click="toggleTimer"
              >
                <span class="flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6l4 2" />
                  </svg>
                  Stop Timer
                </span>
              </button>
              <button
                v-else
                class="btn btn-outline-primary w-full py-3"
                @click="toggleTimer"
              >
                <span class="flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Start Timer
                </span>
              </button>
            </div>
          </div>
        </div>

        <!-- Time Logs Section -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-semibold text-gray-700">Time Logs</h2>
            <button
              type="button"
              class="btn btn-primary"
              @click="showAddTimeLogModal"
            >
              <span class="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                Add Time Log
              </span>
            </button>
          </div>
          
          <div v-if="taskData.timeLogs && taskData.timeLogs.length" class="space-y-3">
            <div
              v-for="log in taskData.timeLogs"
              :key="log.id"
              class="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div class="flex items-start justify-between">
                <div>
                  <div class="flex items-center">
                    <div class="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-2">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <div class="font-medium">{{ log.createdByName }}</div>
                      <div class="text-sm text-gray-500">{{ formatDate(log.createdAt) }}</div>
                    </div>
                  </div>
                  <div class="mt-2 text-gray-700 pl-10">{{ log.description }}</div>
                </div>
                <div class="text-right">
                  <div class="font-medium text-lg text-gray-800">{{ formatSpentTime(log.loggedTime) }}</div>
                  <div class="flex space-x-2 mt-2 justify-end">
                    <button
                      type="button"
                      class="text-gray-400 hover:text-primary transition-colors"
                      @click="editTimeLog(log)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="text-gray-400 hover:text-danger transition-colors"
                      @click="deleteTimeLog(log.id)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center text-gray-500 py-8 bg-gray-50 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p class="mt-2">No time logs recorded yet</p>
            <button
              type="button"
              class="btn btn-outline-primary mt-3"
              @click="showAddTimeLogModal"
            >
              Add Your First Time Log
            </button>
          </div>
        </div>

        <!-- Task Timers Section -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Task Timers</h2>
          
          <div v-if="taskData.taskTimers && taskData.taskTimers.length" class="space-y-3">
            <div
              v-for="timer in taskData.taskTimers"
              :key="timer.id"
              class="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div class="flex items-start justify-between">
                <div>
                  <div class="flex items-center">
                    <div class="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center mr-2">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <div class="font-medium">{{ timer.createdByName }}</div>
                      <div class="text-sm text-gray-500">
                        {{ formatDate(timer.startTime) }} - 
                        {{ timer.endTime ? formatDate(timer.endTime) : 'Running' }}
                      </div>
                    </div>
                  </div>
                  <div v-if="timer.description" class="mt-2 text-gray-700 pl-10">{{ timer.description }}</div>
                </div>
                <div class="text-right">
                  <div class="font-medium text-lg text-gray-800">
                    {{ timer.spentTime ? formatSpentTime(timer.spentTime) : 'Active' }}
                  </div>
                  <div class="flex space-x-2 mt-2 justify-end">
                    <button
                      type="button"
                      class="text-gray-400 hover:text-danger transition-colors"
                      @click="deleteTaskTimer(timer.id)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center text-gray-500 py-8 bg-gray-50 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p class="mt-2">No timer sessions recorded yet</p>
            <p class="text-sm text-gray-400">Start a timer to track your work time</p>
          </div>
        </div>

        <!-- Comments Section -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Comments</h2>
          
          <!-- New Comment -->
          <div class="mb-6">
            <div class="flex items-start space-x-3">
              <div class="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center mt-1">
                {{ currentUser.name.charAt(0).toUpperCase() }}
              </div>
              <div class="flex-1">
                <textarea
                  v-model="newComment.content"
                  class="form-textarea w-full"
                  placeholder="Add a comment..."
                  rows="3"
                ></textarea>
                <div class="flex justify-end mt-2">
                  <button
                    type="button"
                    class="btn btn-primary"
                    @click="addComment"
                    :disabled="!newComment.content.trim()"
                  >
                    Post Comment
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Comments List -->
          <div v-if="taskData.comments && taskData.comments.length" class="space-y-4">
            <div
              v-for="comment in taskData.comments"
              :key="comment.id"
              class="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div class="flex items-start space-x-3">
                <div class="w-10 h-10 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center mt-1">
                  {{ comment.createdByName.charAt(0).toUpperCase() }}
                </div>
                <div class="flex-1">
                  <div class="flex items-center justify-between">
                    <div>
                      <span class="font-medium">{{ comment.createdByName }}</span>
                      <span class="text-gray-500 text-sm ml-2">{{ formatDate(comment.createdAt) }}</span>
                    </div>
                    <div v-if="comment.createdByEmail === currentUser.email" class="flex space-x-2">
                      <button
                        type="button"
                        class="text-gray-400 hover:text-primary transition-colors"
                        @click="startEditComment(comment)"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        class="text-gray-400 hover:text-danger transition-colors"
                        @click="deleteComment(comment.id)"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  
                  <div v-if="editingComment && editingComment.id === comment.id" class="mt-2">
                    <textarea
                      v-model="editingComment.content"
                      class="form-textarea w-full"
                      rows="3"
                    ></textarea>
                    <div class="flex justify-end space-x-2 mt-2">
                      <button
                        type="button"
                        class="btn btn-outline-secondary"
                        @click="cancelEditComment"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        class="btn btn-primary"
                        @click="updateComment"
                        :disabled="!editingComment.content.trim()"
                      >
                        Update
                      </button>
                    </div>
                  </div>
                  <div v-else class="mt-1 text-gray-700 whitespace-pre-line">
                    {{ comment.content }}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center text-gray-500 py-8 bg-gray-50 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p class="mt-2">No comments yet</p>
            <p class="text-sm text-gray-400">Be the first to comment</p>
          </div>
        </div>
      </div>

      <!-- Right Column (Task Details) -->
      <div class="space-y-6">
        <!-- Task Details Card -->
        <div class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Task Details</h2>
          
          <!-- Status -->
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Status*</label>
            <select v-model="taskData.status" class="form-select w-full" required>
              <option value="">Select Status</option>
              <option value="To do">To do</option>
              <option value="In Progress">In Progress</option>
              <option value="Review">Review</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <!-- Assignee -->
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
            <select
              v-model="taskData.assignedToUserId"
              class="form-select w-full"
              @change="updateAssigneeName"
            >
              <option value="0">Unassigned</option>
              <option
                v-for="user in users"
                :key="user.id"
                :value="user.id"
              >
                {{ user.name }}
              </option>
            </select>
          </div>

          <!-- Reporter -->
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Reporter*</label>
            <select
              v-model="taskData.reportedByUserId"
              class="form-select w-full"
              required
              @change="updateReporterName"
            >
              <option value="">Select Reporter</option>
              <option
                v-for="user in users"
                :key="user.id"
                :value="user.id"
              >
                {{ user.name }}
              </option>
            </select>
          </div>

          <!-- Dates -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                v-model="taskData.startDate"
                type="date"
                class="form-input w-full"
                @change="onTaskStartDateChange"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
              <input
                v-model="taskData.dueDate"
                type="date"
                class="form-input w-full"
              />
            </div>
          </div>

          <!-- Manager (if assigned) -->
          <div v-if="taskData.assignedManagerName" class="mb-4 p-3 bg-gray-50 rounded-md">
            <label class="block text-sm font-medium text-gray-700 mb-1">Manager</label>
            <div class="text-gray-700">
              {{ taskData.assignedManagerName }} ({{ taskData.assignedManagerEmail }})
            </div>
          </div>
        </div>

        <!-- Room Tasks (if any) -->
        <div v-if="taskData.roomTasks && taskData.roomTasks.length" class="bg-white rounded-lg shadow-sm p-5 border border-gray-100">
          <h2 class="text-lg font-semibold mb-4 text-gray-700">Room Tasks</h2>
          <div class="space-y-3">
            <div
              v-for="(roomTask, index) in taskData.roomTasks"
              :key="index"
              class="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors"
            >
              <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div>
                  <label class="block text-xs text-gray-500 mb-1">Room</label>
                  <div class="font-medium">{{ roomTask.roomName }}</div>
                </div>
                <div>
                  <label class="block text-xs text-gray-500 mb-1">Type</label>
                  <div class="text-sm">{{ roomTask.roomType }}</div>
                </div>
                <div>
                  <label class="block text-xs text-gray-500 mb-1">Hours</label>
                <div class="font-medium text-primary">{{ formatRoomHours(roomTask.estimatedHours) }}h</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Time Log Modal -->
    <div v-if="showTimeLogModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-lg shadow-lg w-full max-w-md">
        <div class="p-5">
          <h3 class="text-lg font-semibold mb-4">
            {{ editingTimeLog ? 'Edit Time Log' : 'Add Time Log' }}
          </h3>
          
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Hours</label>
                <input
                  v-model="timeLogForm.hours"
                  type="number"
                  class="form-input w-full"
                  min="0"
                  placeholder="0"
                  @change="updateTotalMinutes"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Minutes</label>
                <input
                  v-model="timeLogForm.minutes"
                  type="number"
                  class="form-input w-full"
                  min="0"
                  max="59"
                  placeholder="0"
                  @change="updateTotalMinutes"
                />
              </div>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Total Time</label>
              <input
                :value="formatSpentTime(timeLogForm.totalMinutes)"
                type="text"
                class="form-input w-full bg-gray-100"
                readonly
              />
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                v-model="timeLogForm.description"
                class="form-textarea w-full"
                rows="3"
                placeholder="What did you work on?"
              ></textarea>
            </div>
          </div>
          
          <div class="flex justify-end space-x-2 mt-6">
            <button
              type="button"
              class="btn btn-outline-secondary"
              @click="closeTimeLogModal"
            >
              Cancel
            </button>
            <button
              type="button"
              class="btn btn-primary"
              @click="saveTimeLog"
              :disabled="!timeLogForm.totalMinutes || !timeLogForm.description"
            >
              {{ editingTimeLog ? 'Update' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import VueMultiselect from 'vue-multiselect';
import api from '@/services/request-interceptor';
import moment from 'moment-timezone';
import { canEditSummaryBoard } from '@/utils/permissions';

interface User {
  id: number;
  name: string;
  email: string;
}

interface Project {
  id: number;
  projectName: string;
}

interface Task {
  id: number;
  taskNumber: string;
  title: string;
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

interface TaskTimer {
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
  spentTime: number;
  description?: string;
}

interface TaskData {
  id?: number;
  taskNumber?: string;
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
  projectName?: string;
  assignedToUserId: number;
  assignedToUserName?: string;
  reportedByUserId: number;
  reportedByUserName?: string;
  parentTaskId?: number | null;
  estimatedTime: number;
  sprint: string;
  storyPoints: number;
  spentTime?: number;
  isTimerActive?: boolean;
  assignedManagerId?: number;
  assignedManagerName?: string;
  assignedManagerEmail?: string;
  roomTasks?: RoomTask[];
  comments?: Comment[];
  timeLogs?: TimeLog[];
  taskTimers?: TaskTimer[];
}

const route = useRoute();
const router = useRouter();
const props = defineProps<{
  taskIdOverride?: number;
  modalMode?: boolean;
  initialProjectId?: number;
  initialStartDate?: string;
  initialDueDate?: string;
}>();
const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'updated', payload: TaskData): void;
}>();
const taskId = ref<number | null>(null);
const canEditTask = computed(() => canEditSummaryBoard());
const selectedProject = ref<Project | null>(null);
const selectedTask = ref<Task | null>(null);
const projectTasks = ref<Task[]>([]);
const currentUser = ref<User>({
  id: 1,
  name: 'User',
  email: ''
});

const initCurrentUser = async () => {
  let userId: number | null = null;
  let tokenEmail = '';
  try {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    const payload = JSON.parse(atob(token.split('.')[1])) as Record<string, unknown>;
    const jti = payload.jti;
    userId = typeof jti === 'number' ? jti : parseInt(String(jti), 10);
    if (Number.isNaN(userId)) userId = null;
    tokenEmail = typeof payload.email === 'string' ? payload.email : '';
  } catch {
    return;
  }
  if (!userId) return;
  try {
    const response = await api.get<{ id: number; name: string; email: string }>(`/api/v1/users/${userId}`);
    const data = response.data;
    currentUser.value = {
      id: data.id,
      name: data.name?.trim() || 'User',
      email: data.email || tokenEmail
    };
  } catch {
    currentUser.value = {
      id: userId,
      name: 'User',
      email: tokenEmail
    };
  }
};

const newComment = ref({
  content: ''
});
const editingComment = ref<Comment | null>(null);

const users = ref<User[]>([]);
const projects = ref<Project[]>([]);
const loadingCount = ref(0);

const isLoading = computed(() => loadingCount.value > 0);

const startLoading = () => {
  loadingCount.value += 1;
};

const endLoading = () => {
  loadingCount.value = Math.max(0, loadingCount.value - 1);
};

const taskData = ref<TaskData>({
  title: '',
  summary: '',
  description: '',
  taskType: 'Normal',
  status: '',
  priority: '',
  label: '',
  startDate: '',
  dueDate: '',
  projectId: 0,
  assignedToUserId: 0,
  reportedByUserId: 0,
  estimatedTime: 0,
  sprint: '',
  storyPoints: 0,
  roomTasks: [],
  comments: [],
  timeLogs: [],
  taskTimers: []
});

// Time Log Modal
const showTimeLogModal = ref(false);
const editingTimeLog = ref<TimeLog | null>(null);
const timeLogForm = ref({
  hours: 0,
  minutes: 0,
  totalMinutes: 0,
  description: ''
});

// Computed
const totalTimeSpent = computed(() => {
  let timeFromLogs = taskData.value.timeLogs?.reduce((total, log) => total + log.loggedTime, 0) || 0;
  let timeFromTimers = taskData.value.taskTimers?.reduce((total, timer) => {
    return total + (timer.spentTime || 0);
  }, 0) || 0;
  return timeFromLogs + timeFromTimers;
});

const filteredProjectTasks = computed(() => {
  // Always include the "Create New Task" option
  return [{ id: 0, taskNumber: '', title: 'Create New Task' }, ...projectTasks.value];
});

// Methods
const projectLabel = (project: Project) => {
  return project ? project.projectName : '';
};

const taskLabel = (task: Task) => {
  if (!task) return '';
  return task.id === 0 ? 'Create New Task' : `${task.taskNumber} - ${task.title}`;
};

const formatDate = (dateString: string | undefined) => {
  if (!dateString) return '';
  
  // Convert UTC to local system timezone automatically
  return moment.utc(dateString)
    .local()
    .format('D MMM YYYY, h:mm A');
};

const formatSpentTime = (minutes?: number) => {
  if (!minutes) return '0h 0m';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
};

const formatRoomHours = (hours?: number) => {
  if (hours === null || hours === undefined || Number.isNaN(hours)) return '0.00';
  return Number(hours).toFixed(2);
};

const toISODateOnly = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const parseDateInput = (dateString: string): Date | null => {
  if (!dateString) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (m) {
    const year = Number(m[1]);
    const monthIndex = Number(m[2]) - 1;
    const day = Number(m[3]);
    const d = new Date(year, monthIndex, day);
    d.setHours(0, 0, 0, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(dateString);
  return Number.isNaN(d.getTime()) ? null : d;
};

const getFridayOfWeek = (startDate: string): string => {
  if (!startDate) return '';
  const d = parseDateInput(startDate);
  if (!d) return '';

  // Week is Monday -> Sunday. Find Monday of this week, then add 4 days to get Friday.
  const day = d.getDay();
  const diffToMonday = (day + 6) % 7;
  const monday = new Date(d);
  monday.setDate(d.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);
  return toISODateOnly(friday);
};

const onTaskStartDateChange = () => {
  if (!taskData.value.startDate) return;
  const friday = getFridayOfWeek(taskData.value.startDate);
  if (friday) {
    taskData.value.dueDate = friday;
  }
};

const updateTotalMinutes = () => {
  // Ensure hours and minutes are numbers and within valid ranges
  const hours = Math.max(0, parseInt(timeLogForm.value.hours.toString()) || 0);
  const minutes = Math.max(0, Math.min(59, parseInt(timeLogForm.value.minutes.toString()) || 0));
  
  timeLogForm.value.hours = hours;
  timeLogForm.value.minutes = minutes;
  timeLogForm.value.totalMinutes = (hours * 60) + minutes;
};

const fetchProjectTasks = async () => {
  if (!selectedProject.value) {
    projectTasks.value = [];
    selectedTask.value = null;
    return;
  }

  startLoading();
  try {
    const response = await api.get('/api/v1/tasks', {
      params: {
        projectId: selectedProject.value.id
      }
    });
    projectTasks.value = response.data;
  } catch (error) {
    showMessage('Failed to fetch project tasks', 'error');
    console.error('Error fetching project tasks:', error);
  } finally {
    endLoading();
  }
};

const refreshTaskDetails = async () => {
  if (taskId.value) {
    await fetchTaskDetails(taskId.value);
  }
};

const handleProjectChange = async () => {
  if (!selectedProject.value) {
    resetTaskForm();
    return;
  }
  
  await fetchProjectTasks();
  
  if (taskId.value) {
    selectedTask.value = null;
    taskId.value = null;
    resetTaskForm();
  }
  
  taskData.value.projectId = selectedProject.value.id;
  taskData.value.projectName = selectedProject.value.projectName;
};

const applyInitialDefaults = async () => {
  if (taskId.value) return;
  const hasDefaults = props.initialProjectId || props.initialStartDate || props.initialDueDate;
  if (!hasDefaults) return;

  if (props.initialProjectId) {
    const targetProject = projects.value.find(p => p.id === props.initialProjectId) || null;
    if (targetProject && (!selectedProject.value || selectedProject.value.id !== targetProject.id)) {
      selectedProject.value = targetProject;
      await handleProjectChange();
    }
  }

  if (!taskData.value.startDate && props.initialStartDate) {
    taskData.value.startDate = props.initialStartDate;
  }
  if (!taskData.value.dueDate && props.initialDueDate) {
    taskData.value.dueDate = props.initialDueDate;
  }
};

const handleTaskChange = async () => {
  if (!selectedTask.value || selectedTask.value.id === 0) {
    resetTaskForm();
    taskData.value.projectId = selectedProject.value?.id || 0;
    taskId.value = null;
    return;
  }

  if (!props.modalMode) {
    router.push(`/apps/task-management/add/${selectedTask.value.id}`);
  }
  await loadSelectedTask();
};

const loadSelectedTask = async () => {
  if (!selectedTask.value || !selectedTask.value.id) return;

  startLoading();
  try {
    const response = await api.get(`/api/v1/tasks/${selectedTask.value.id}`);
    const data = response.data;
    
    taskData.value = {
      id: data.id,
      taskNumber: data.taskNumber,
      title: data.title,
      summary: data.summary,
      description: data.description,
      taskType: data.taskType,
      status: data.status,
      priority: data.priority,
      label: data.label,
      startDate: data.startDate,
      dueDate: data.dueDate,
      projectId: data.projectId,
      projectName: data.projectName,
      assignedToUserId: data.assignedToUserId,
      assignedToUserName: data.assignedToUserName,
      reportedByUserId: data.reportedByUserId,
      reportedByUserName: data.reportedByUserName,
      parentTaskId: data.parentTaskId,
      estimatedTime: data.estimatedTime,
      sprint: data.sprint,
      storyPoints: data.storyPoints,
      spentTime: data.spentTime,
      isTimerActive: data.isTimerActive,
      assignedManagerId: data.assignedManagerId,
      assignedManagerName: data.assignedManagerName,
      assignedManagerEmail: data.assignedManagerEmail,
      roomTasks: data.roomTasks,
      comments: data.comments || [],
      timeLogs: data.timeLogs || [],
      taskTimers: data.taskTimers || []
    };
    
    taskId.value = data.id;
    
    if (!taskData.value.comments) taskData.value.comments = [];
    if (!taskData.value.roomTasks) taskData.value.roomTasks = [];
    if (!taskData.value.timeLogs) taskData.value.timeLogs = [];
    if (!taskData.value.taskTimers) taskData.value.taskTimers = [];
    
  } catch (error) {
    showMessage('Failed to fetch task details', 'error');
    console.error('Error fetching task details:', error);
  } finally {
    endLoading();
  }
};

const resetTaskForm = () => {
  taskData.value = {
    title: '',
    summary: '',
    description: '',
    taskType: 'Normal',
    status: '',
    priority: '',
    label: '',
    startDate: '',
    dueDate: '',
    projectId: selectedProject.value?.id || 0,
    assignedToUserId: 0,
    reportedByUserId: currentUser.value.id,
    estimatedTime: 0,
    sprint: '',
    storyPoints: 0,
    roomTasks: [],
    comments: [],
    timeLogs: [],
    taskTimers: []
  };
};

const toggleTimer = async () => {
  if (!taskId.value) {
    showMessage('Please save the task before starting timer', 'error');
    return;
  }
  
  try {
    if (taskData.value.isTimerActive) {
      // Stop the timer
      const response = await api.put(`/api/v1/tasks/${taskId.value}/end-timer`);
      taskData.value.isTimerActive = false;
      
      // Fetch the latest task data including updated timers and time spent
      await fetchTaskDetails(taskId.value);
      
      showMessage('Timer stopped');
    } else {
      // Start the timer
      const response = await api.put(`/api/v1/tasks/${taskId.value}/start-timer`);
      taskData.value.isTimerActive = true;
      
      // Add new timer to the list
      const newTimer: TaskTimer = {
        id: response.data.timerId,
        taskId: taskId.value,
        startTime: response.data.startTime,
        endTime: null,
        createdById: currentUser.value.id,
        createdByEmail: currentUser.value.email,
        createdByName: currentUser.value.name,
        updatedById: currentUser.value.id,
        updatedByEmail: currentUser.value.email,
        updatedByName: currentUser.value.name,
        spentTime: 0
      };
      
      if (!taskData.value.taskTimers) {
        taskData.value.taskTimers = [];
      }
      taskData.value.taskTimers.push(newTimer);
      
      showMessage('Timer started');
    }
  } catch (error) {
    showMessage('Failed to toggle timer', 'error');
    console.error('Error toggling timer:', error);
  }
};

const updateAssigneeName = () => {
  if (taskData.value.assignedToUserId === 0) {
    taskData.value.assignedToUserName = undefined;
    return;
  }
  const user = users.value.find(u => u.id === taskData.value.assignedToUserId);
  taskData.value.assignedToUserName = user?.name;
};

const updateReporterName = () => {
  const user = users.value.find(u => u.id === taskData.value.reportedByUserId);
  taskData.value.reportedByUserName = user?.name;
};

const fetchProjects = async () => {
  startLoading();
  try {
    const response = await api.get('/api/v1/projects/with-tasks/all');
    projects.value = response.data;
  } catch (error) {
    console.error('Error fetching projects:', error);
  } finally {
    endLoading();
  }
};

const fetchUsers = async () => {
  startLoading();
  try {
    const response = await api.get('/api/v1/users/all');
    users.value = response.data;
  } catch (error) {
    console.error('Error fetching users:', error);
  } finally {
    endLoading();
  }
};

const fetchTaskDetails = async (id: number) => {
  startLoading();
  try {
    const response = await api.get(`/api/v1/tasks/${id}`);
    const data = response.data;
    
    taskData.value = {
      id: data.id,
      taskNumber: data.taskNumber,
      title: data.title,
      summary: data.summary,
      description: data.description,
      taskType: data.taskType,
      status: data.status,
      priority: data.priority,
      label: data.label,
      startDate: data.startDate,
      dueDate: data.dueDate,
      projectId: data.projectId,
      projectName: data.projectName,
      assignedToUserId: data.assignedToUserId,
      assignedToUserName: data.assignedToUserName,
      reportedByUserId: data.reportedByUserId,
      reportedByUserName: data.reportedByUserName,
      parentTaskId: data.parentTaskId,
      estimatedTime: data.estimatedTime,
      sprint: data.sprint,
      storyPoints: data.storyPoints,
      spentTime: data.spentTime,
      isTimerActive: data.isTimerActive,
      assignedManagerId: data.assignedManagerId,
      assignedManagerName: data.assignedManagerName,
      assignedManagerEmail: data.assignedManagerEmail,
      roomTasks: data.roomTasks,
      comments: data.comments || [],
      timeLogs: data.timeLogs || [],
      taskTimers: data.taskTimers || []
    };
    
    // Set selected project and task
    selectedProject.value = projects.value.find(p => p.id === data.projectId) || null;
    await fetchProjectTasks();
    selectedTask.value = projectTasks.value.find(t => t.id === data.id) || null;
    
  } catch (error) {
    showMessage('Failed to fetch task details', 'error');
    console.error('Error fetching task details:', error);
  } finally {
    endLoading();
  }
};

const addComment = async () => {
  if (!newComment.value.content.trim() || !taskId.value) return;
  
  startLoading();
  try {
    const response = await api.post(`/api/v1/tasks/${taskId.value}/comments`, {
      content: newComment.value.content
    });

    taskData.value.comments?.unshift({
      id: response.data.createdId,
      content: newComment.value.content,
      createdAt: new Date().toISOString(),
      createdByEmail: currentUser.value.email,
      createdByName: currentUser.value.name
    });
    
    newComment.value.content = '';
    showMessage('Comment added successfully');
  } catch (error) {
    showMessage('Failed to add comment', 'error');
    console.error('Error adding comment:', error);
  } finally {
    endLoading();
  }
};

const startEditComment = (comment: Comment) => {
  editingComment.value = { ...comment };
};

const cancelEditComment = () => {
  editingComment.value = null;
};

const updateComment = async () => {
  if (!editingComment.value || !editingComment.value.content.trim()) return;
  
  startLoading();
  try {
    await api.put(`/api/v1/comments/${editingComment.value.id}`, {
      content: editingComment.value.content
    });

    if (taskData.value.comments) {
      const index = taskData.value.comments.findIndex(c => c.id === editingComment.value?.id);
      if (index !== -1) {
        taskData.value.comments[index] = { ...editingComment.value };
      }
    }
    
    editingComment.value = null;
    showMessage('Comment updated successfully');
  } catch (error) {
    showMessage('Failed to update comment', 'error');
    console.error('Error updating comment:', error);
  } finally {
    endLoading();
  }
};

const deleteComment = async (commentId: number) => {
  startLoading();
  try {
    await api.delete(`/api/v1/comments/${commentId}`);
    
    if (taskData.value.comments) {
      taskData.value.comments = taskData.value.comments.filter(c => c.id !== commentId);
    }
    
    showMessage('Comment deleted successfully');
  } catch (error) {
    showMessage('Failed to delete comment', 'error');
    console.error('Error deleting comment:', error);
  } finally {
    endLoading();
  }
};

const showAddTimeLogModal = () => {
  timeLogForm.value = {
    hours: 0,
    minutes: 0,
    totalMinutes: 0,
    description: ''
  };
  editingTimeLog.value = null;
  showTimeLogModal.value = true;
};

const editTimeLog = (log: TimeLog) => {
  const hours = Math.floor(log.loggedTime / 60);
  const minutes = log.loggedTime % 60;
  
  timeLogForm.value = {
    hours: hours,
    minutes: minutes,
    totalMinutes: log.loggedTime,
    description: log.description
  };
  editingTimeLog.value = log;
  showTimeLogModal.value = true;
};

const closeTimeLogModal = () => {
  showTimeLogModal.value = false;
  editingTimeLog.value = null;
};

const saveTimeLog = async () => {
  if (!taskId.value) {
    showMessage('Please save the task first', 'error');
    return;
  }

  startLoading();
  try {
    const timeLogData = {
      loggedTime: timeLogForm.value.totalMinutes,
      description: timeLogForm.value.description
    };

    if (editingTimeLog.value && editingTimeLog.value.id) {
      await api.put(`/api/v1/tasks/${taskId.value}/time-logs/${editingTimeLog.value.id}`, timeLogData);
      showMessage('Time log updated successfully');
    } else {
      await api.post(`/api/v1/tasks/${taskId.value}/time-logs`, timeLogData);
      showMessage('Time log added successfully');
    }
    
    await refreshTaskDetails(); // Refresh task data
    closeTimeLogModal();
  } catch (error) {
    showMessage('Failed to save time log', 'error');
    console.error('Error saving time log:', error);
  } finally {
    endLoading();
  }
};

const deleteTimeLog = async (logId: number | undefined) => {
  if (!logId || !taskId.value) return;
  
  startLoading();
  try {
    await api.delete(`/api/v1/tasks/${taskId.value}/time-logs/${logId}`);
    await refreshTaskDetails();
    showMessage('Time log deleted successfully');
  } catch (error) {
    showMessage('Failed to delete time log', 'error');
    console.error('Error deleting time log:', error);
  } finally {
    endLoading();
  }
};

const deleteTaskTimer = async (timerId: number) => {
  if (!taskId.value) return;
  
  startLoading();
  try {
    await api.delete(`/api/v1/tasks-timer/${timerId}`);
    await refreshTaskDetails(); // Refresh task data
    showMessage('Timer session deleted successfully');
  } catch (error) {
    showMessage('Failed to delete timer session', 'error');
    console.error('Error deleting timer session:', error);
  } finally {
    endLoading();
  }
};

const saveTask = async () => {
  if (!taskData.value.title) {
    showMessage('Title is required', 'error');
    return;
  }
  
  if (!taskData.value.status && props.modalMode) {
    taskData.value.status = 'To do';
  }

  if (!taskData.value.status) {
    showMessage('Status is required', 'error');
    return;
  }
  
  if (!taskData.value.reportedByUserId) {
    showMessage('Reporter is required', 'error');
    return;
  }

  if (!selectedProject.value) {
    showMessage('Project is required', 'error');
    return;
  }

  startLoading();
  try {
    if (taskId.value) {
      const { id, taskNumber, ...updateData } = taskData.value;
      await api.put(`/api/v1/tasks/${taskId.value}`, updateData);
      showMessage('Task updated successfully');
      if (props.modalMode) {
        await refreshTaskDetails();
        emit('updated', taskData.value);
        emit('close');
      }
    } else {
      const response = await api.post('/api/v1/tasks', taskData.value);
      taskId.value = response.data.createdId;
      showMessage('Task created successfully');
      if (props.modalMode) {
        emit('updated', taskData.value);
        emit('close');
      } else {
        router.push(`/apps/task-management/add/${taskId.value}`);
      }
    }
  } catch (error) {
    showMessage('Failed to save task', 'error');
    console.error('Error saving task:', error);
  } finally {
    endLoading();
  }
};

const handleCancel = () => {
  if (props.modalMode) {
    emit('close');
    return;
  }
  router.go(-1);
};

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

// Lifecycle
onMounted(async () => {
  await initCurrentUser();
  await fetchProjects();
  await fetchUsers();

  taskData.value.reportedByUserId = currentUser.value.id;
  taskData.value.reportedByUserName = currentUser.value.name;
  
  const initialTaskId = props.taskIdOverride ?? (route.params.taskId ? parseInt(route.params.taskId as string) : null);
  if (initialTaskId) {
    taskId.value = initialTaskId;
    await fetchTaskDetails(taskId.value);
  } else {
    await applyInitialDefaults();
  }
});
</script>

<style scoped>
.form-input, .form-select, .form-textarea {
  @apply border-gray-300 rounded-md shadow-sm focus:border-primary focus:ring-primary transition-colors;
}

.btn {
  @apply px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-center;
}

.btn-primary {
  @apply bg-primary text-white hover:bg-primary/90 shadow-sm;
}

.btn-outline-primary {
  @apply border border-primary text-primary hover:bg-primary hover:text-white shadow-sm;
}

.btn-outline-secondary {
  @apply border border-gray-300 text-gray-700 hover:bg-gray-50 shadow-sm;
}

.btn-danger {
  @apply bg-red-600 text-white hover:bg-red-700 shadow-sm;
}

.btn-outline-danger {
  @apply border border-red-600 text-red-600 hover:bg-red-600 hover:text-white shadow-sm;
}

.panel {
  background-color: #f9fafb;
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>