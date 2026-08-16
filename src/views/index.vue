<template>
    <div>
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <!-- Project Feedbacks Table -->
            <div class="panel">
                <div class="flex items-center justify-between mb-5">
                    <h5 class="font-semibold text-lg dark:text-white-light">Project Feedbacks</h5>
                    <div class="flex items-center gap-2">
                        <button @click="fetchProjectFeedbacks" class="btn btn-primary gap-2">
                            Refresh
                        </button>
                        <input v-model="feedbackSearch" type="text" class="form-input" placeholder="Search..." />
                    </div>
                </div>
                <div class="mb-5">
                    <div class="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Project</th>
                                    <th>Email</th>
                                    <th>Status</th>
                                    <th>Notes</th>
                                    <th>Created At</th>
                                    <th class="text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                <template v-if="projectFeedbacks.length > 0">
                                    <tr v-for="feedback in projectFeedbacks" :key="feedback.id">
                                        <td class="whitespace-nowrap">{{ feedback.projectName }}</td>
                                        <td>{{ feedback.email }}</td>
                                        <td>
                                            <span class="badge" :class="getStatusClass(feedback.status)">
                                                {{ feedback.status }}
                                            </span>
                                        </td>
                                        <td>{{ feedback.notes }}</td>
                                        <td>{{ formatDate(feedback.createdAt) }}</td>
                                        <td class="text-center">
                                            <div class="flex items-center justify-center gap-4">
                                                <button type="button" class="hover:text-info">
                                                    <icon-edit class="w-4.5 h-4.5" />
                                                </button>
                                                <button type="button" class="hover:text-danger" @click="deleteFeedback(feedback.id)">
                                                    <icon-trash-lines class="w-4.5 h-4.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                </template>
                                <tr v-else>
                                    <td colspan="6" class="text-center py-4">No feedback data available</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <!-- Pagination -->
                <div class="flex justify-between items-center mt-4">
                    <div class="text-sm text-gray-500">
                        Showing {{ (feedbackCurrentPage - 1) * feedbackPageSize + 1 }} to 
                        {{ Math.min(feedbackCurrentPage * feedbackPageSize, feedbackTotalItems) }} of 
                        {{ feedbackTotalItems }} entries
                    </div>
                    <div class="flex gap-2">
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="feedbackCurrentPage === 1"
                            @click="changeFeedbackPage(feedbackCurrentPage - 1)"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="feedbackCurrentPage * feedbackPageSize >= feedbackTotalItems"
                            @click="changeFeedbackPage(feedbackCurrentPage + 1)"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>

            <!-- Latest Updated Projects Table -->
            <div class="panel">
                <div class="flex items-center justify-between mb-5">
                    <h5 class="font-semibold text-lg dark:text-white-light">Latest Updated Projects</h5>
                    <div class="flex items-center gap-2">
                        <button @click="fetchLatestProjects" class="btn btn-primary gap-2">
                            Refresh
                        </button>
                        <input v-model="projectSearch" type="text" class="form-input" placeholder="Search..." />
                    </div>
                </div>
                <div class="mb-5">
                    <div class="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Project</th>
                                    <th>Client</th>
                                    <th>Updated At</th>
                                </tr>
                            </thead>
                            <tbody>
                                <template v-if="latestProjects.length > 0">
                                    <tr v-for="project in latestProjects" :key="project.id">
                                        <td class="whitespace-nowrap">{{ project.projectName }}</td>
                                        <td>{{ project.clientName }} ({{ project.clientEmail }})</td>
                                      
                                        <td>{{ formatDate(project.updatedAt) }}</td>
                                        
                                    </tr>
                                </template>
                                <tr v-else>
                                    <td colspan="6" class="text-center py-4">No project data available</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <!-- Pagination -->
                <div class="flex justify-between items-center mt-4">
                    <div class="text-sm text-gray-500">
                        Showing {{ (projectCurrentPage - 1) * projectPageSize + 1 }} to 
                        {{ Math.min(projectCurrentPage * projectPageSize, projectTotalItems) }} of 
                        {{ projectTotalItems }} entries
                    </div>
                    <div class="flex gap-2">
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="projectCurrentPage === 1"
                            @click="changeProjectPage(projectCurrentPage - 1)"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="projectCurrentPage * projectPageSize >= projectTotalItems"
                            @click="changeProjectPage(projectCurrentPage + 1)"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, watch } from 'vue';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';
import IconTrashLines from '@/components/icon/icon-trash-lines.vue';
import IconEdit from '@/components/icon/icon-edit.vue';

useMeta({ title: 'Dashboard Tables' });

// Project Feedbacks Data
const projectFeedbacks = ref<any[]>([]);
const feedbackSearch = ref('');
const feedbackTotalItems = ref(0);
const feedbackCurrentPage = ref(1);
const feedbackPageSize = ref(10);

// Latest Projects Data
const latestProjects = ref<any[]>([]);
const projectSearch = ref('');
const projectTotalItems = ref(0);
const projectCurrentPage = ref(1);
const projectPageSize = ref(10);

// Fetch project feedbacks from API
const fetchProjectFeedbacks = async () => {
    try {
        const response = await api.get(
            `/api/v1/dashboard/project-feedbacks?pageNumber=${feedbackCurrentPage.value - 1}&pageSize=${feedbackPageSize.value}&search=${feedbackSearch.value}`
        );
        projectFeedbacks.value = response.data;
        feedbackTotalItems.value = response.data.length; // Adjust based on your API response structure
    } catch (error) {
        console.error('Error fetching project feedbacks:', error);
    }
};

// Fetch latest projects from API
const fetchLatestProjects = async () => {
    try {
        const response = await api.get(
            `/api/v1/dashboard/latest-updated-projects?pageNumber=${projectCurrentPage.value - 1}&pageSize=${projectPageSize.value}&search=${projectSearch.value}`
        );
        latestProjects.value = response.data;
        projectTotalItems.value = response.data.length; // Adjust based on your API response structure
    } catch (error) {
        console.error('Error fetching latest projects:', error);
    }
};

// Format date for display
const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
};

// Get CSS class based on status
const getStatusClass = (status: string) => {
    switch (status?.toLowerCase()) {
        case 'complete':
            return 'badge-outline-success';
        case 'pending':
            return 'badge-outline-secondary';
        case 'in progress':
            return 'badge-outline-info';
        case 'canceled':
            return 'badge-outline-danger';
        default:
            return 'badge-outline-primary';
    }
};

// Delete feedback
const deleteFeedback = async (id: string) => {
    if (confirm('Are you sure you want to delete this feedback?')) {
        try {
            await api.delete(`/api/v1/dashboard/project-feedbacks/${id}`);
            projectFeedbacks.value = projectFeedbacks.value.filter(feedback => feedback.id !== id);
            fetchProjectFeedbacks();
        } catch (error) {
            console.error('Error deleting feedback:', error);
        }
    }
};

// Delete project
const deleteProject = async (id: string) => {
    if (confirm('Are you sure you want to delete this project?')) {
        try {
            await api.delete(`/api/v1/dashboard/latest-updated-projects/${id}`);
            latestProjects.value = latestProjects.value.filter(project => project.id !== id);
            fetchLatestProjects();
        } catch (error) {
            console.error('Error deleting project:', error);
        }
    }
};

// Pagination controls
const changeFeedbackPage = (page: number) => {
    if (page < 1 || page > Math.ceil(feedbackTotalItems.value / feedbackPageSize.value)) return;
    feedbackCurrentPage.value = page;
    fetchProjectFeedbacks();
};

const changeProjectPage = (page: number) => {
    if (page < 1 || page > Math.ceil(projectTotalItems.value / projectPageSize.value)) return;
    projectCurrentPage.value = page;
    fetchLatestProjects();
};

// Watch for search changes
watch(feedbackSearch, () => {
    feedbackCurrentPage.value = 1;
    fetchProjectFeedbacks();
});

watch(projectSearch, () => {
    projectCurrentPage.value = 1;
    fetchLatestProjects();
});

// Fetch data when component mounts
onMounted(() => {
    fetchProjectFeedbacks();
    fetchLatestProjects();
});
</script>

<style scoped>
.table-responsive {
    @apply overflow-x-auto;
}
table {
    @apply w-full border border-gray-200 dark:border-gray-700;
}
thead {
    @apply bg-gray-50 dark:bg-gray-800;
}
th {
    @apply px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300;
}
td {
    @apply px-4 py-3 border-t border-gray-200 dark:border-gray-700;
}
.badge {
    @apply px-2 py-1 rounded text-xs;
}
.badge-outline-success {
    @apply border border-success text-success;
}
.badge-outline-secondary {
    @apply border border-secondary text-secondary;
}
.badge-outline-info {
    @apply border border-info text-info;
}
.badge-outline-danger {
    @apply border border-danger text-danger;
}
.badge-outline-primary {
    @apply border border-primary text-primary;
}
</style>