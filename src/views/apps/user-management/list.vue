<template>
    <div>
        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="datatable user-table">
                <div class="mb-4.5 px-5 flex md:items-center md:flex-row flex-col gap-5">
                    <div class="flex items-center gap-2">
                        <router-link to="/apps/user-management/add" class="btn btn-primary gap-2">
                            <icon-plus />
                            Add New User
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
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Working Hours</th>
                                <th>Skills</th>
                                <th>Created At</th>
                                <th>Updated At</th>
                                <th class="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-for="user in items" :key="user.id">
                                <tr>
                                    <td class="whitespace-nowrap">
                                        <div class="flex items-center font-semibold">
                                            <div class="p-0.5 bg-white-dark/30 rounded-full w-max ltr:mr-2 rtl:ml-2">
                                                <img class="h-8 w-8 rounded-full object-cover" :src="`/assets/images/iconuser.png`" />
                                            </div>
                                            {{ user.name }}
                                        </div>
                                    </td>
                                    <td class="whitespace-nowrap">{{ user.email }}</td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge" :class="getRoleBadgeClass(user.roleName)">
                                            {{ user.roleName || 'No Role' }}
                                        </span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ user.workingHours }} hrs/week</td>
                                    <td class="whitespace-nowrap">
                                        <div v-if="user.skills && user.skills.length > 0" class="flex flex-wrap gap-1">
                                            <span v-for="skill in user.skills" :key="skill.id" class="badge badge-outline-info">
                                                {{ skill.name }}
                                            </span>
                                        </div>
                                        <span v-else class="text-gray-400">No skills</span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ formatDate(user.createdAt) }}</td>
                                    <td class="whitespace-nowrap">{{ formatDate(user.updatedAt) }}</td>
                                    <td class="p-3 border-b border-[#ebedf2] dark:border-[#191e3a] text-center text-white-dark">
                                        <div class="flex items-center justify-center gap-4">
                                            <router-link :to="`/apps/user-management/add/${user.id}`" class="hover:text-info">
                                                <icon-edit class="w-4.5 h-4.5" />
                                            </router-link>
                                            <button type="button" class="hover:text-danger" @click="deleteUser(user.id)">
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

useMeta({ title: 'User Management' });

const router = useRouter();
const search = ref('');
const totalItems = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);

interface Skill {
    id: number;
    name: string;
}

interface User {
    id: number;
    name: string;
    email: string;
    workingHours: number;
    roleId: number;
    roleName: string;
    skills: Skill[];
    createdAt: string;
    updatedAt: string;
}

const items = ref<User[]>([]);

const fetchUsers = async (pageNumber: number, pageSize: number, searchQuery: string = '') => {
    try {
        let url = `/api/v1/users?pageNumber=${pageNumber - 1}&pageSize=${pageSize}`;
        if (searchQuery) {
            url += `&search=${encodeURIComponent(searchQuery)}`;
        }
        
        const response = await api.get(url);
        const data = response.data;
        
        items.value = data.users.map((user: any) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            workingHours: user.workingHours || 0,
            roleId: user.roleId,
            roleName: user.roleName,
            skills: user.skills || [],
            createdAt: user.createdAt,
            updatedAt: user.updatedAt || user.createdAt
        }));
        
        totalItems.value = data.totalItems;
    } catch (error) {
        console.error('Error fetching users:', error);
    }
};

onMounted(() => {
    fetchUsers(currentPage.value, pageSize.value);
});

const changePage = (page: number) => {
    if (page < 1 || page > Math.ceil(totalItems.value / pageSize.value)) return;
    currentPage.value = page;
    fetchUsers(currentPage.value, pageSize.value, search.value);
};

const deleteUser = async (userId: number) => {
    if (confirm('Are you sure you want to delete this user?')) {
        try {
            await api.delete(`/api/v1/users/${userId}`);
            // Refresh the list if we're on the last page with one item
            if (items.value.length === 1 && currentPage.value > 1) {
                changePage(currentPage.value - 1);
            } else {
                fetchUsers(currentPage.value, pageSize.value, search.value);
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            alert('Failed to delete user. Please try again.');
        }
    }
};

const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const getRoleBadgeClass = (roleName: string) => {
    if (!roleName) return 'badge-outline-dark';
    switch (roleName.toLowerCase()) {
        case 'admin':
            return 'badge-outline-primary';
        case 'manager':
            return 'badge-outline-info';
        case 'user':
            return 'badge-outline-success';
        default:
            return 'badge-outline-dark';
    }
};

watch(search, () => {
    // Reset to first page when searching
    currentPage.value = 1;
    fetchUsers(currentPage.value, pageSize.value, search.value);
});
</script>

<style scoped>
/* Add any custom styles if needed */
.badge {
    @apply px-2 py-1 text-xs rounded-full;
}
</style>