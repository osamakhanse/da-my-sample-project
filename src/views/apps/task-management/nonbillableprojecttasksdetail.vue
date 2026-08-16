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
            
          </div>
        </div>
        
      </div>
    </div>

    <!-- Task List -->
    <div class="overflow-x-auto bg-white rounded-lg border border-gray-200 shadow-sm">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-for="(task, taskIndex) in tasks" :key="task.id || task.tempId">
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center">
                <input v-model="task.name"
                  class="form-input bg-transparent border-none focus:border focus:bg-white w-full max-w-md" />
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap flex gap-2">
              <button @click="editTask(task)" class="text-green-600 hover:text-green-800 text-sm font-medium">
                Submit Time
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import api from '@/services/request-interceptor';
import { useRouter } from 'vue-router';

interface Task {
  id: number;
  name: string;
  tempId?: string;
}

interface Project {
  projectName: string;
  createdAt: string;
}

export default {
  setup() {
    const router = useRouter();
    const route = useRoute();
    const projectId = route.params.projectId as string;

    const isLoading = ref(true);
    const isSaving = ref(false);
    const showDeleteModal = ref(false);
    const taskToDelete = ref<number | null>(null);
    const project = ref<Project>({ projectName: '', createdAt: '' });
    const tasks = ref<Task[]>([]);

    const fetchProject = async () => {
      try {
        const projectResponse = await api.get(`/api/v1/projects/243`);
        project.value = projectResponse.data;
        await fetchProjectTasks();
      } catch (error) {
        console.error('Error fetching project:', error);
      } finally {
        isLoading.value = false;
      }
    };

    const fetchProjectTasks = async () => {
      try {
        const response = await api.get(`/api/v1/projects/243/tasks`);
        tasks.value = response.data.map((task: any) => ({
          id: task.id,
          name: task.title || task.name,
        }));
      } catch (error) {
        console.error('Error fetching tasks:', error);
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



    const duplicateTask = (taskIndex: number) => {
      const taskToDuplicate = tasks.value[taskIndex];
      const copyCount = tasks.value.filter(t =>
        t.name.startsWith(taskToDuplicate.name + ' (Copy')
      ).length;
      const newTaskName = `${taskToDuplicate.name} (Copy ${copyCount + 1})`;

      const newTask: Task = {
        ...JSON.parse(JSON.stringify(taskToDuplicate)),
        id: null,
        tempId: `temp-${Date.now()}`,
        name: newTaskName
      };

      tasks.value.splice(taskIndex + 1, 0, newTask);
    };

    const editTask = (task: Task) => {
      if (task.id) {
        router.push({
          name: 'nonbillable-task-management-add',
          params: {
            taskId: task.id.toString()
          }
        });
      } else if (task.tempId) {
        console.warn("Cannot edit unsaved task");
      }
    };

    const confirmDeleteTask = (taskIndex: number) => {
      taskToDelete.value = taskIndex;
      showDeleteModal.value = true;
    };

    const deleteTaskConfirmed = () => {
      if (taskToDelete.value !== null) {
        tasks.value.splice(taskToDelete.value, 1);
        taskToDelete.value = null;
        showDeleteModal.value = false;
      }
    };

    const saveTasks = async () => {
      isSaving.value = true;
      try {
        const payload = {
          projectId: parseInt(projectId),
          tasks: tasks.value.map(task => ({
            id: task.id || null,
            title: task.name
          }))
        };

        const response = await api.put('/api/v1/tasks/bulk', payload);

        if (response.status == 200) {
          alert('Tasks saved successfully!');
          await fetchProjectTasks();
        } else {
          throw new Error(response.data?.message || 'Failed to save tasks');
        }
      } catch (error) {
        console.error('Error saving tasks:', error);
        let errorMessage = 'Please try again.';
        if (error instanceof Error) {
          errorMessage = error.message || errorMessage;
        }
        alert(`Failed to save tasks: ${errorMessage}`);
      } finally {
        isSaving.value = false;
      }
    };

    onMounted(async () => {
      await fetchProject();
    });

    return {
      isLoading,
      isSaving,
      showDeleteModal,
      project,
      tasks,
      fetchProject,
      formatDate,
      duplicateTask,
      editTask,
      confirmDeleteTask,
      deleteTaskConfirmed,
      saveTasks
    };
  }
};
</script>

<style scoped>
.form-input.bg-transparent {
  background-color: transparent;
}

.form-input.bg-transparent:focus {
  background-color: white;
  border: 1px solid #e5e7eb;
}

.btn-primary {
  transition: background-color 0.2s ease;
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-secondary {
  transition: background-color 0.2s ease;
}

.table-responsive {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

tr {
  transition: background-color 0.2s ease;
}
</style>