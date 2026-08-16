<template>
    <div>
        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="datatable invoice-table">
                <div class="mb-4.5 px-5 flex md:items-center md:flex-row flex-col gap-5">
                    <div class="flex items-center gap-2">
                        <router-link to="/apps/invoice/add" class="btn btn-primary gap-2">
                            <icon-plus />
                            Add New
                        </router-link>
                    </div>
                    <div class="ltr:ml-auto rtl:mr-auto">
                        <input v-model="search" type="text" class="form-input" placeholder="Search..." />
                    </div>
                </div>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>Project Number</th>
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
                                            <router-link :to="`/apps/invoice/add/${data.id}`" class="hover:text-info">
                                                <icon-edit class="w-4.5 h-4.5" />
                                            </router-link>
                                            <button type="button" class="hover:text-primary opacity-50 cursor-not-allowed" disabled>
                                                <icon-eye />
                                            </button>
                                            <button type="button" class="hover:text-warning" @click="duplicateRow(data.id)">
                                                <icon-copy class="w-4.5 h-4.5" />
                                            </button>
                                            <!-- Dropdown menu - only show for users with edit or create project access -->
                                            <div v-if="canEditProjects() || canCreateProjects()" class="dropdown">
                                                <Popper
                                                    :placement="store.rtlClass === 'rtl' ? 'bottom-start' : 'bottom-end'"
                                                    offsetDistance="0"
                                                    class="align-middle"
                                                >
                                                    <button type="button" class="hover:text-danger">
                                                        <icon-horizontal-dots class="w-4.5 h-4.5 rotate-90" />
                                                    </button>
                                                    <template #content="{ close }">
                                                        <ul @click="close()">
                                                            <li>
                                                                <a href="javascript:;" @click="deleteRow(data.id)">Delete Project</a>
                                                            </li>
                                                            <li>
                                                                <a href="javascript:;" @click="endTask(data.id)">Close Project</a>
                                                            </li>
                                                        </ul>
                                                    </template>
                                                </Popper>
                                            </div>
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
import IconCopy from '@/components/icon/icon-copy.vue';
import IconHorizontalDots from '@/components/icon/icon-horizontal-dots.vue';
import { useAppStore } from '@/stores/index';
import { canEditProjects, canCreateProjects } from '@/utils/permissions';

useMeta({ title: 'Invoice List' });

const router = useRouter();
const search = ref('');
const totalItems = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);
const store = useAppStore();

interface InvoiceItem {
    id: string;
    invoice: string;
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
        
        const params: Record<string, any> = {
            pageNumber: Number(pageNumber),
            pageSize: Number(pageSize),
        };
        
        
        if (searchTerm && searchTerm.trim()) {
            params.searchTerm = searchTerm.trim();
        }
        
        const response = await api.get('/api/v1/projects', { params });
        const data = response.data;
        items.value = data.projects 
            .map((project: any) => ({
                id: project.id,
                invoice: project.id,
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

const duplicateRow = async (projectId: string) => {
    const result = await Swal.fire({
        title: 'Duplicate this project?',
        text: 'A copy of this project will be created.',
        showCancelButton: true,
        confirmButtonText: 'Duplicate',
        cancelButtonText: 'Cancel',
        width: 380,
        confirmButtonColor: '#4f46e5',
    });

    if (!result.isConfirmed) {
        return;
    }

    try {
        const response = await api.post(`/api/v1/projects/${projectId}/duplicate`);
        const { messageCode, description } = response.data;
        
        if (messageCode && messageCode.startsWith('JN-')) {
            await Swal.fire({
                title: 'Duplicated',
                text: 'Project duplicated successfully.',
                icon: 'success',
                width: 360,
            });
            fetchData(currentPage.value - 1, pageSize.value, search.value);
        } else {
            await Swal.fire({
                title: 'Duplicate failed',
                text: description || 'Could not duplicate this project.',
                icon: 'error',
                width: 360,
            });
        }
    } catch (error) {
        console.error('Error duplicating project:', error);
        await Swal.fire({
            title: 'Error',
            text: 'Failed to duplicate the project. Please try again.',
            icon: 'error',
            width: 360,
        });
    }
};

const deleteRow = async (projectId: string) => {
    const result = await Swal.fire({
        title: 'Delete this project?',
        text: 'This cannot be undone.',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Delete',
        cancelButtonText: 'Cancel',
        width: 380,
    });

    if (!result.isConfirmed) {
        return;
    }

    try {
        await api.delete(`/api/v1/projects/${projectId}`);
        items.value = items.value.filter((d: InvoiceItem) => d.id !== projectId);
        await Swal.fire({
            title: 'Deleted',
            text: 'Project deleted successfully.',
            icon: 'success',
            width: 360,
        });
        fetchData(currentPage.value - 1, pageSize.value, search.value);
    } catch (error) {
        console.error('Error deleting project:', error);
        await Swal.fire({
            title: 'Error',
            text: 'Failed to delete the project. Please try again.',
            icon: 'error',
            width: 360,
        });
    }
};

const endTask = async (projectId: string) => {
    const result = await Swal.fire({
        title: 'Close this project?',
        text: 'It will move to Closed Projects and can be restored.',
        showCancelButton: true,
        confirmButtonText: 'Close project',
        cancelButtonText: 'Cancel',
        width: 400,
        confirmButtonColor: '#4f46e5',
    });

    if (!result.isConfirmed) {
        return;
    }

    try {
        const response = await api.put(`/api/v1/projects/${projectId}/close`);
        const { messageCode, description } = response.data;
        
        if (messageCode && messageCode.startsWith('JN-')) {
            await Swal.fire({
                title: 'Project closed',
                text: 'Project has been moved to Closed Projects.',
                icon: 'success',
                width: 360,
                showConfirmButton: false,
                timer: 1500,
                timerProgressBar: true,
            });
            fetchData(currentPage.value - 1, pageSize.value, search.value);
        } else {
            await Swal.fire({
                title: 'Close failed',
                text: description || 'Failed to close the project.',
                icon: 'error',
                width: 360,
            });
        }
    } catch (error) {
        console.error('Error ending task:', error);
        await Swal.fire({
            title: 'Error',
            text: 'Failed to close the project. Please try again.',
            icon: 'error',
            width: 360,
        });
    }
};

watch(search, (newValue) => {
    
    currentPage.value = 1;
    fetchData(currentPage.value - 1, pageSize.value, newValue);
});

watch([currentPage, pageSize], () => {
    fetchData(currentPage.value - 1, pageSize.value, search.value);
});
</script>