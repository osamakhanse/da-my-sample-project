<template>
    <div>
        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="datatable role-table">
                <div class="mb-4.5 px-5 flex md:items-center md:flex-row flex-col gap-5">
                    <div class="flex items-center gap-2">
                        <router-link to="/apps/permission/add" class="btn btn-primary gap-2">
                            <icon-plus />
                            Add New Role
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
                                <th>Role ID</th>
                                <th>Role Name</th>
                                <th class="text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-for="data in items" :key="data.id">
                                <tr>
                                    <td class="whitespace-nowrap">
                                        <router-link :to="`/apps/permission/add/${data.id}`" class="text-primary underline font-semibold hover:no-underline">
                                            #{{ data.id }}
                                        </router-link>
                                    </td>
                                    <td class="whitespace-nowrap">{{ data.name }}</td>
                                    <td class="p-3 border-b border-[#ebedf2] dark:border-[#191e3a] text-center text-white-dark">
                                        <div class="flex items-center justify-center gap-4">
                                            <router-link :to="`/apps/permission/add/${data.id}`" class="hover:text-info">
                                                <icon-edit class="w-4.5 h-4.5" />
                                            </router-link>
                                            <button type="button" class="hover:text-danger" @click="deleteRow(data.id)">
                                                <icon-trash-lines />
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
import api from '@/services/request-interceptor';

import IconTrashLines from '@/components/icon/icon-trash-lines.vue';
import IconPlus from '@/components/icon/icon-plus.vue';
import IconEdit from '@/components/icon/icon-edit.vue';

useMeta({ title: 'Roles List' });

const router = useRouter();
const search = ref('');
const totalItems = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);

interface RoleItem {
    id: number;
    name: string;
    permissions: {
        id: number;
        name: string;
        feature: string;
    }[];
}

const items = ref<RoleItem[]>([]);

const fetchData = async (pageNumber: number, pageSize: number) => {
    try {
        const response = await api.get(`/api/v1/roles?pageNumber=${pageNumber}&pageSize=${pageSize}`);
        const data = response.data;
        items.value = data;
        totalItems.value = data.length; // Adjust this if your API returns total count differently
    } catch (error) {
        console.error('Error fetching roles:', error);
    }
};

onMounted(() => {
    fetchData(currentPage.value - 1, pageSize.value);
});

const changePage = (page: number) => {
    if (page < 1 || page > Math.ceil(totalItems.value / pageSize.value)) return;
    currentPage.value = page;
    fetchData(currentPage.value - 1, pageSize.value);
};

const deleteRow = async (roleId: number) => {
    if (confirm('Are you sure you want to delete this role?')) {
        try {
            await api.delete(`/api/v1/roles/${roleId}`);
            
            // Remove the deleted role from the frontend list
            items.value = items.value.filter((role: RoleItem) => role.id !== roleId);
            
            // Show success message
            alert('Role deleted successfully.');
            fetchData(currentPage.value - 1, pageSize.value);
        } catch (error) {
            console.error('Error deleting role:', error);
            alert('Failed to delete the role. Please try again.');
        }
    }
};

// Watch for changes in the search input and fetch data
watch(search, () => {
    fetchData(currentPage.value - 1, pageSize.value);
});
</script>