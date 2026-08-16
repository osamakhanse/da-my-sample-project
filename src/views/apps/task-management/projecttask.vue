<template>
    <div>
        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="datatable invoice-table">
                <div class="mb-4.5 px-5 flex md:items-center md:flex-row flex-col gap-5">
                    <div class="ltr:ml-auto rtl:mr-auto">
                        <input v-model="search" type="text" class="form-input" placeholder="Search..." />
                    </div>
                </div>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>Project Number</th>
                                <th>Project Name</th>
                                <th>Client Name</th>
                                <th>Client Email</th>
                                <th>Created By</th>
                                <th>Date Created</th>
                                <th>Updated By</th>
                                <th>Last Updated</th>
                                <th>Status</th>
                                <th class="text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-for="data in items" :key="data.id">
                                <tr>
                                    <td class="whitespace-nowrap">
                                        <router-link :to="`/apps/invoice/add/${data.id}`" class="text-primary underline font-semibold hover:no-underline">
                                            #{{ data.invoice }}
                                        </router-link>
                                    </td>
                                    <td class="whitespace-nowrap">{{ data.projectName }}</td>
                                    <td class="whitespace-nowrap">
                                        <div class="flex items-center font-semibold">
                                            <div class="p-0.5 bg-white-dark/30 rounded-full w-max ltr:mr-2 rtl:ml-2">
                                                <img class="h-8 w-8 rounded-full object-cover" :src="`/assets/images/iconuser.png`" />
                                            </div>
                                            {{ data.name }}
                                        </div>
                                    </td>
                                    <td class="whitespace-nowrap">{{ data.email }}</td>
                                    <td class="whitespace-nowrap">{{ data.createdByEmail }}</td>
                                    <td class="whitespace-nowrap">{{ data.date }}</td>
                                    <td class="whitespace-nowrap">{{ data.updatedByEmail }}</td>
                                    <td class="whitespace-nowrap">{{ data.updatedAt }}</td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge" :class="[data.status.toLowerCase() === 'completed' ? 'badge-outline-success' : 'badge-outline-danger']">
                                            {{ data.status }}
                                        </span>
                                    </td>
                                    <td class="p-3 border-b border-[#ebedf2] dark:border-[#191e3a] text-center text-white-dark">
                                        <div class="flex items-center justify-center gap-4">
                                            <router-link :to="`/apps/task-management/project-tasks-detail/${data.id}`" class="hover:text-info">
                                                <icon-edit class="w-4.5 h-4.5" />
                                            </router-link>
                                            <!-- <router-link :to="`/apps/task-management/project-tasks-detail-migration/${data.id}`" class="hover:text-info">
                                                <icon-plus class="w-4.5 h-4.5" />
                                            </router-link> -->
                                            <button type="button" class="hover:text-danger" @click="confirmDelete(data.id)">
                                                <icon-trash-lines class="w-4.5 h-4.5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </tbody>
                    </table>
                </div>

                <!-- Pagination -->
                <div class="flex justify-between items-center mt-4 px-5">
                    <div class="text-sm text-gray-500">
                        Showing {{ (currentPage - 1) * pageSize + 1 }} to {{ Math.min(currentPage * pageSize, totalItems) }} of {{ totalItems }} entries
                    </div>
                    <div class="flex gap-2">
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="currentPage === 1"
                            @click="changePage(currentPage - 1)"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="currentPage * pageSize >= totalItems"
                            @click="changePage(currentPage + 1)"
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
import { useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';

import IconTrashLines from '@/components/icon/icon-trash-lines.vue';
import IconPlus from '@/components/icon/icon-plus.vue';
import IconEdit from '@/components/icon/icon-edit.vue';
import IconEye from '@/components/icon/icon-eye.vue';

useMeta({ title: 'Invoice List' });

const router = useRouter();
const search = ref('');
const totalItems = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);

interface InvoiceItem {
    id: string;
    invoice: string;
    projectName: string;
    name: string;
    email: string;
    date: string;
    createdByEmail: string;
    updatedByEmail: string;
    updatedAt: string;
    status: string;
}

const items = ref<InvoiceItem[]>([]);

const fetchData = async (pageNumber: number, pageSize: number, searchTerm: string = '') => {
    try {
        const params = {
            pageNumber,
            pageSize,
            searchTerm
        };
        
        const response = await api.get('/api/v1/projects/with-tasks', { params });
        const data = response.data;
                            items.value = data.projects
        
            .map((project: any) => ({
                id: project.id,
                invoice: project.id,
                projectName: project.projectName,
                name: project.clientName,
                email: project.clientEmail,
                date: new Date(project.createdAt).toLocaleString(),
                createdByEmail: project.createdByEmail || 'test@gmail.com',
                updatedByEmail: project.updatedByEmail || 'test@gmail.com',
                updatedAt: project.updatedAt ? new Date(project.updatedAt).toLocaleString() : '',
                status: project.status,
            }));
        totalItems.value = data.totalItems;
    } catch (error) {
        console.error('Error fetching data:', error);
    }
};

onMounted(() => {
    fetchData(currentPage.value - 1, pageSize.value);
});

const changePage = (page: number) => {
    if (page < 1 || page > Math.ceil(totalItems.value / pageSize.value)) return;
    currentPage.value = page;
    fetchData(currentPage.value - 1, pageSize.value, search.value);
};

const confirmDelete = (projectId: string) => {
    Swal.fire({
        title: 'Are you sure?',
        text: "This will permanently delete the project along with all its tasks, rooms, and timer logs. This action cannot be undone!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                await api.delete(`/api/v1/projects/${projectId}/tasks`);
                Swal.fire(
                    'Deleted!',
                    'The project and all its associated data have been deleted.',
                    'success'
                );
                fetchData(currentPage.value - 1, pageSize.value, search.value);
            } catch (error) {
                console.error('Error deleting project:', error);
                Swal.fire(
                    'Error!',
                    'There was an error deleting the project.',
                    'error'
                );
            }
        }
    });
};

watch(search, (newValue) => {
    currentPage.value = 1; // Reset to first page when searching
    fetchData(currentPage.value - 1, pageSize.value, newValue);
});

watch([currentPage, pageSize], () => {
    fetchData(currentPage.value - 1, pageSize.value, search.value);
});
</script>