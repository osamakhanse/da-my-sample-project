<template>
    <div class="task-board-container">
        <!-- Filters and Controls -->
        <div class="board-controls mb-5 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div class="flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center space-x-4">
                    <div class="filter-group">
                        <label class="filter-label">Filter by User:</label>
                        <select v-model="selectedUser" class="filter-select" @change="filterTasks">
                            <option value="">All Users</option>
                            <option v-for="user in uniqueUsers" :key="user" :value="user">{{ user }}</option>
                        </select>
                    </div>
                    
                    <div class="filter-group">
                        <label class="filter-label">Filter by Status:</label>
                        <select v-model="selectedStatus" class="filter-select" @change="filterTasks">
                            <option value="">All Statuses</option>
                            <option v-for="status in taskColumns" :key="status.id" :value="status.id">{{ status.title }}</option>
                        </select>
                    </div>
                </div>
                
                <button 
                    class="btn btn-primary flex items-center"
                    @click="addEditTask()"
                >
                    <icon-plus class="mr-2" />
                    Create Task
                </button>
            </div>
        </div>

        <!-- Task Board -->
        <div class="board-wrapper">
            <div class="board-columns-container">
                <div 
                    class="board-column" 
                    v-for="column in taskColumns" 
                    :key="column.id"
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
                        @change="(event) => onColumnChange(column.id, event)"
                    >
                        <div 
                            class="task-card" 
                            v-for="task in getTasksByColumn(column.id)" 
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
                                <p class="task-description">{{ truncateDescription(task.description) }}</p>
                                
                                <div class="task-meta">
                                    <div class="meta-item">
                                        <icon-user class="meta-icon" />
                                        <span>{{ task.assignedUser }}</span>
                                    </div>
                                    <div class="meta-item">
                                        <icon-clock class="meta-icon" />
                                        <span>{{ task.spentTime }}/{{ task.estimatedTime }}h</span>
                                    </div>
                                </div>
                                
                                <div class="progress-bar-container">
                                    <div 
                                        class="progress-bar" 
                                        :style="`width: ${calculateProgress(task)}%; background-color: ${priorityColors[task.priority]}`"
                                    ></div>
                                </div>
                            </div>
                            
                            <div class="task-card-footer">
                                <div class="task-date">
                                    <icon-calendar class="mr-1" />
                                    {{ task.date }}
                                </div>
                                
                                <div class="task-actions">
                                    <button 
                                        @click="toggleTimer(task.id)"
                                        class="timer-btn"
                                        :class="{'timer-running': task.timerRunning}"
                                        :title="task.timerRunning ? 'Stop timer' : 'Start timer'"
                                    >
                                        <icon-clock />
                                    </button>
                                    
                                    <button 
                                        class="action-btn edit-btn"
                                        @click="addEditTask(task.columnId, task)"
                                        title="Edit task"
                                    >
                                        <icon-edit />
                                    </button>
                                    
                                    <button 
                                        class="action-btn delete-btn"
                                        @click="deleteConfirmModal(task)"
                                        title="Delete task"
                                    >
                                        <icon-trash-lines />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </draggable>
                    
                    <button 
                        class="add-task-btn"
                        @click="addEditTask(column.id)"
                    >
                        <icon-plus class="mr-1" />
                        Add Task
                    </button>
                </div>
            </div>
        </div>

        <!-- Task Modal -->
        <TransitionRoot appear :show="isAddTaskModal" as="template">
            <Dialog as="div" @close="isAddTaskModal = false" class="relative z-[51]">
                <TransitionChild
                    as="template"
                    enter="duration-300 ease-out"
                    enter-from="opacity-0"
                    enter-to="opacity-100"
                    leave="duration-200 ease-in"
                    leave-from="opacity-100"
                    leave-to="opacity-0"
                >
                    <DialogOverlay class="fixed inset-0 bg-[black]/60" />
                </TransitionChild>

                <div class="fixed inset-0 overflow-y-auto">
                    <div class="flex min-h-full items-center justify-center px-4 py-8">
                        <TransitionChild
                            as="template"
                            enter="duration-300 ease-out"
                            enter-from="opacity-0 scale-95"
                            enter-to="opacity-100 scale-100"
                            leave="duration-200 ease-in"
                            leave-from="opacity-100 scale-100"
                            leave-to="opacity-0 scale-95"
                        >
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
                                                    <input 
                                                        id="taskTitle" 
                                                        v-model="paramsTask.title" 
                                                        type="text" 
                                                        class="form-input" 
                                                        placeholder="Enter task title" 
                                                        required 
                                                    />
                                                </div>
                                                <div>
                                                    <label for="taskPriority">Priority*</label>
                                                    <select 
                                                        id="taskPriority" 
                                                        v-model="paramsTask.priority" 
                                                        class="form-select" 
                                                        required
                                                    >
                                                        <option value="Low">Low</option>
                                                        <option value="Medium">Medium</option>
                                                        <option value="High">High</option>
                                                        <option value="Critical">Critical</option>
                                                    </select>
                                                </div>
                                            </div>
                                            
                                            <div>
                                                <label for="taskDescription">Description</label>
                                                <textarea
                                                    id="taskDescription"
                                                    v-model="paramsTask.description"
                                                    class="form-textarea min-h-[100px]"
                                                    placeholder="Enter task description"
                                                ></textarea>
                                            </div>
                                            
                                            <div class="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label for="assignedUser">Assigned To*</label>
                                                    <select 
                                                        id="assignedUser" 
                                                        v-model="paramsTask.assignedUser" 
                                                        class="form-select" 
                                                        required
                                                    >
                                                        <option value="">Select user</option>
                                                        <option v-for="user in uniqueUsers" :key="user" :value="user">{{ user }}</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label for="supervisedBy">Supervised By</label>
                                                    <input 
                                                        id="supervisedBy" 
                                                        v-model="paramsTask.supervisedBy" 
                                                        type="text" 
                                                        class="form-input" 
                                                        placeholder="Supervised by" 
                                                    />
                                                </div>
                                            </div>
                                            
                                            <div class="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label for="estimatedTime">Estimated Hours*</label>
                                                    <input 
                                                        id="estimatedTime" 
                                                        v-model="paramsTask.estimatedTime" 
                                                        type="number" 
                                                        class="form-input" 
                                                        placeholder="Estimated hours" 
                                                        min="0" 
                                                        step="0.5" 
                                                        required 
                                                    />
                                                </div>
                                                <div>
                                                    <label for="spentTime">Spent Hours</label>
                                                    <input 
                                                        id="spentTime" 
                                                        v-model="paramsTask.spentTime" 
                                                        type="number" 
                                                        class="form-input" 
                                                        placeholder="Spent hours" 
                                                        min="0" 
                                                        step="0.5" 
                                                    />
                                                </div>
                                            </div>
                                            
                                            <div>
                                                <label for="taskColumn">Status*</label>
                                                <select 
                                                    id="taskColumn" 
                                                    v-model="paramsTask.columnId" 
                                                    class="form-select" 
                                                    required
                                                >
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
                <TransitionChild
                    as="template"
                    enter="duration-300 ease-out"
                    enter-from="opacity-0"
                    enter-to="opacity-100"
                    leave="duration-200 ease-in"
                    leave-from="opacity-100"
                    leave-to="opacity-0"
                >
                    <DialogOverlay class="fixed inset-0 bg-[black]/60" />
                </TransitionChild>

                <div class="fixed inset-0 overflow-y-auto">
                    <div class="flex min-h-full items-center justify-center px-4 py-8">
                        <TransitionChild
                            as="template"
                            enter="duration-300 ease-out"
                            enter-from="opacity-0 scale-95"
                            enter-to="opacity-100 scale-100"
                            leave="duration-200 ease-in"
                            leave-from="opacity-100 scale-100"
                            leave-to="opacity-0 scale-95"
                        >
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
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, onUnmounted } from 'vue';
import { TransitionRoot, TransitionChild, Dialog, DialogPanel, DialogOverlay } from '@headlessui/vue';
import { VueDraggableNext as draggable } from 'vue-draggable-next';
import Swal from 'sweetalert2';
import { useAppStore } from '@/stores/index';
import { useMeta } from '@/composables/use-meta';

// Components
import IconPlus from '@/components/icon/icon-plus.vue';
import IconCalendar from '@/components/icon/icon-calendar.vue';
import IconEdit from '@/components/icon/icon-edit.vue';
import IconTrashLines from '@/components/icon/icon-trash-lines.vue';
import IconX from '@/components/icon/icon-x.vue';
import IconUser from '@/components/icon/icon-user.vue';
import IconClock from '@/components/icon/icon-clock.vue';

// Types
interface Task {
    id: number;
    columnId: number;
    title: string;
    description: string;
    priority: string;
    assignedUser: string;
    supervisedBy: string;
    estimatedTime: number;
    spentTime: number;
    timerRunning: boolean;
    date: string;
}

interface TaskColumn {
    id: number;
    title: string;
}

interface DraggableEvent {
    added?: {
        element: Task;
        newIndex: number;
    };
    removed?: {
        element: Task;
        oldIndex: number;
    };
    moved?: {
        element: Task;
        oldIndex: number;
        newIndex: number;
    };
}

// Meta
useMeta({ title: 'Jira-like Task Board' });
const store = useAppStore();

// State
const taskColumns = ref<TaskColumn[]>([
    { id: 1, title: 'Backlog' },
    { id: 2, title: 'In Progress' },
    { id: 3, title: 'In Review' },
    { id: 4, title: 'Completed' }
]);

const columnColors: Record<number, string> = {
    1: '#8B5CF6', // Backlog - purple
    2: '#3B82F6', // In Progress - blue
    3: '#F59E0B', // In Review - amber
    4: '#10B981'  // Completed - emerald
};

const priorityColors: Record<string, string> = {
    'Low': '#6B7280',     // gray
    'Medium': '#3B82F6',  // blue
    'High': '#EF4444',    // red
    'Critical': '#8B5CF6' // purple
};

const tasks = ref<Task[]>([
    {
        id: 1,
        columnId: 1,
        title: 'Implement user authentication',
        description: 'Create login, registration and password reset functionality',
        priority: 'High',
        assignedUser: 'John Doe',
        supervisedBy: 'Jane Smith',
        estimatedTime: 8,
        spentTime: 0,
        timerRunning: false,
        date: '01 Jul, 2023'
    },
    {
        id: 2,
        columnId: 2,
        title: 'Design dashboard UI',
        description: 'Create wireframes and mockups for the admin dashboard',
        priority: 'Medium',
        assignedUser: 'Alice Johnson',
        supervisedBy: 'Jane Smith',
        estimatedTime: 12,
        spentTime: 6.5,
        timerRunning: true,
        date: '28 Jun, 2023'
    },
    {
        id: 3,
        columnId: 3,
        title: 'API documentation',
        description: 'Document all endpoints with examples and error codes',
        priority: 'Low',
        assignedUser: 'Bob Williams',
        supervisedBy: 'Mike Brown',
        estimatedTime: 6,
        spentTime: 5,
        timerRunning: false,
        date: '25 Jun, 2023'
    },
    {
        id: 4,
        columnId: 4,
        title: 'Database schema design',
        description: 'Design and implement the initial database structure',
        priority: 'Critical',
        assignedUser: 'Sarah Davis',
        supervisedBy: 'Jane Smith',
        estimatedTime: 10,
        spentTime: 9,
        timerRunning: false,
        date: '20 Jun, 2023'
    },
    {
        id: 5,
        columnId: 2,
        title: 'Mobile responsive fixes',
        description: 'Fix layout issues on mobile devices',
        priority: 'Medium',
        assignedUser: 'John Doe',
        supervisedBy: 'Mike Brown',
        estimatedTime: 5,
        spentTime: 2.5,
        timerRunning: false,
        date: '30 Jun, 2023'
    },
    {
        id: 6,
        columnId: 1,
        title: 'Setup CI/CD pipeline',
        description: 'Configure automated testing and deployment',
        priority: 'High',
        assignedUser: 'Mike Brown',
        supervisedBy: 'Jane Smith',
        estimatedTime: 8,
        spentTime: 0,
        timerRunning: false,
        date: '03 Jul, 2023'
    }
]);

const paramsTask = ref<Omit<Task, 'id' | 'columnId'> & { id: number | null; columnId: number | null }>({
    id: null,
    columnId: null,
    title: '',
    description: '',
    priority: 'Medium',
    assignedUser: '',
    supervisedBy: '',
    estimatedTime: 0,
    spentTime: 0,
    timerRunning: false,
    date: ''
});

const selectedTask = ref<Task | null>(null);
const isAddTaskModal = ref(false);
const isDeleteModal = ref(false);
const timerIntervals = ref<Record<number, number>>({});
const selectedUser = ref('');
const selectedStatus = ref('');

// Computed
const uniqueUsers = computed(() => {
    const users = new Set<string>();
    tasks.value.forEach(task => {
        users.add(task.assignedUser);
        if (task.supervisedBy) {
            users.add(task.supervisedBy);
        }
    });
    return Array.from(users).sort();
});

const getTasksByColumn = (columnId: number): Task[] => {
    let filteredTasks = tasks.value.filter(task => task.columnId === columnId);
    
    if (selectedUser.value) {
        filteredTasks = filteredTasks.filter(task => 
            task.assignedUser === selectedUser.value || 
            task.supervisedBy === selectedUser.value
        );
    }
    
    return filteredTasks;
};

// Methods
const truncateDescription = (text: string, length: number = 60) => {
    return text.length > length ? text.substring(0, length) + '...' : text;
};

const calculateProgress = (task: Task) => {
    if (task.estimatedTime === 0) return 0;
    const progress = (task.spentTime / task.estimatedTime) * 100;
    return Math.min(Math.round(progress), 100);
};

const addEditTask = (columnId: number | null = null, task: Task | null = null) => {
    paramsTask.value = {
        id: null,
        columnId: columnId,
        title: '',
        description: '',
        priority: 'Medium',
        assignedUser: '',
        supervisedBy: '',
        estimatedTime: 0,
        spentTime: 0,
        timerRunning: false,
        date: ''
    };
    
    if (task) {
        paramsTask.value = { ...task };
    }
    
    isAddTaskModal.value = true;
};

const saveTask = () => {
    if (!paramsTask.value.title || !paramsTask.value.columnId || !paramsTask.value.assignedUser) {
        showMessage('Please fill all required fields.', 'error');
        return;
    }

    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = today.getMonth();
    const yyyy = today.getFullYear();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dateStr = `${dd} ${monthNames[mm]}, ${yyyy}`;

    if (paramsTask.value.id) {
        // Update task
        const index = tasks.value.findIndex(t => t.id === paramsTask.value.id);
        if (index !== -1) {
            tasks.value[index] = {
                ...paramsTask.value as Task,
                date: dateStr
            };
        }
    } else {
        // Add new task
        const maxId = tasks.value.length ? Math.max(...tasks.value.map(t => t.id)) : 0;
        const newTask: Task = {
            ...paramsTask.value as Omit<Task, 'id'>,
            id: maxId + 1,
            columnId: paramsTask.value.columnId as number,
            date: dateStr
        };
        
        tasks.value.push(newTask);
    }

    showMessage(`Task ${paramsTask.value.id ? 'updated' : 'created'} successfully.`);
    isAddTaskModal.value = false;
};

const deleteConfirmModal = (task: Task) => {
    selectedTask.value = task;
    isDeleteModal.value = true;
};

const deleteTask = () => {
    if (!selectedTask.value) return;
    
    tasks.value = tasks.value.filter(t => t.id !== selectedTask.value!.id);
    showMessage('Task deleted successfully.');
    isDeleteModal.value = false;
};

const toggleTimer = (taskId: number) => {
    const taskIndex = tasks.value.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;

    const task = tasks.value[taskIndex];
    task.timerRunning = !task.timerRunning;

    if (task.timerRunning) {
        // Start timer
        const startTime = Date.now();
        
        timerIntervals.value[taskId] = window.setInterval(() => {
            const currentTime = Date.now();
            const elapsedHours = (currentTime - startTime) / (1000 * 60 * 60);
            
            const taskToUpdate = tasks.value.find(t => t.id === taskId);
            if (taskToUpdate) {
                taskToUpdate.spentTime = parseFloat((task.spentTime + elapsedHours).toFixed(2));
            }
        }, 1000);
    } else {
        // Stop timer
        if (timerIntervals.value[taskId]) {
            clearInterval(timerIntervals.value[taskId]);
            delete timerIntervals.value[taskId];
        }
    }
};

const filterTasks = () => {
    // The filtering is handled in the getTasksByColumn computed property
};

const onColumnChange = (newColumnId: number, event?: DraggableEvent) => {
    if (event?.added) {
        const task = event.added.element;
        const taskIndex = tasks.value.findIndex(t => t.id === task.id);
        
        if (taskIndex !== -1) {
            tasks.value[taskIndex].columnId = newColumnId;
            showMessage(`Task moved to ${taskColumns.value.find(c => c.id === newColumnId)?.title}`);
        }
    }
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

// Cleanup
onUnmounted(() => {
    Object.values(timerIntervals.value).forEach(interval => {
        clearInterval(interval);
    });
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
    @apply flex justify-between text-xs mb-2;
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

.timer-btn {
    @apply p-1 rounded text-gray-500 hover:text-green-500;
}

.timer-running {
    @apply text-green-500;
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
</style>