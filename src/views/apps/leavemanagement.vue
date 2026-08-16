<template>
    <div>
        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="datatable invoice-table">
                <div class="mb-4.5 px-5 flex md:items-center md:flex-row flex-col gap-5">
                    <div class="text-lg font-semibold">Leave Approvals</div>
                    <div class="ltr:ml-auto rtl:mr-auto">
                        <input v-model="search" type="text" class="form-input" placeholder="Search..." />
                    </div>
                </div>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>Requester</th>
                                <th>Leave Type</th>
                                <th>Start Date</th>
                                <th>End Date</th>
                                <th>Reason</th>
                                <th>Status</th>
                                <th class="text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-for="leave in filteredLeaves" :key="leave.id">
                                <tr>
                                    <td class="whitespace-nowrap">
                                        <div class="flex items-center font-semibold">
                                            <div class="p-0.5 bg-white-dark/30 rounded-full w-max ltr:mr-2 rtl:ml-2">
                                                <img class="h-8 w-8 rounded-full object-cover" :src="`/assets/images/iconuser.png`" />
                                            </div>
                                            {{ leave.userName }}
                                        </div>
                                    </td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge" :class="getLeaveTypeBadgeClass(leave.type)">
                                            {{ formatLeaveType(leave.type) }}
                                        </span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ formatDate(leave.start) }}</td>
                                    <td class="whitespace-nowrap">{{ formatDate(leave.end) }}</td>
                                    <td>{{ leave.description }}</td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge" :class="getStatusBadgeClass(leave.isApproved)">
                                            {{ getStatusText(leave.isApproved) }}
                                        </span>
                                    </td>
                                    <td class="p-3 border-b border-[#ebedf2] dark:border-[#191e3a] text-center text-white-dark">
                                        <div class="flex items-center justify-center gap-4" v-if="leave.isApproved === null">
                                            <button type="button" class="hover:text-success" @click="approveLeave(leave.id)">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                                    <polyline points="20 6 9 17 4 12"></polyline>
                                                </svg>
                                            </button>
                                            <button type="button" class="hover:text-danger" @click="rejectLeave(leave.id)">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                                </svg>
                                            </button>
                                        </div>
                                        <span v-else class="text-gray-400">Action taken</span>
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
import { ref, computed, onMounted } from 'vue';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';

useMeta({ title: 'Leave Approvals' });

interface LeaveItem {
    id: number;
    title: string;
    start: string;
    end: string;
    type: string;
    description: string;
    userName: string;
    userEmail: string;
    isApproved: boolean | null;
}

const leaves = ref<LeaveItem[]>([]);
const search = ref('');
const totalItems = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);

const filteredLeaves = computed(() => {
    const searchTerm = search.value.toLowerCase();
    return leaves.value.filter(leave => 
        leave.userName.toLowerCase().includes(searchTerm) ||
        leave.description.toLowerCase().includes(searchTerm) ||
        leave.type.toLowerCase().includes(searchTerm)
    ).slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value);
});

const fetchLeaves = async () => {
    try {
        const response = await api.get('/api/v1/events/leaves/pending', {
            params: {
                type: 'leave',
                pageNumber: currentPage.value - 1,
                pageSize: pageSize.value
            }
        });
        
        leaves.value = response.data.events.map((event: any) => ({
            id: event.id,
            title: event.title,
            start: event.start,
            end: event.end,
            type: event.type,
            description: event.title,
            userName: event.createdByName || 'Unknown',
            userEmail: event.createdByEmail || '',
            isApproved: event.isApproved
        }));
        
        totalItems.value = response.data.totalItems; // Adjust based on your API response
    } catch (error) {
        console.error('Error fetching leave requests:', error);
    }
};

const approveLeave = async (leaveId: number) => {
    try {
        await api.put(`/api/v1/events/${leaveId}/feedback`, {
            isApproved: true
        });
        await fetchLeaves();
    } catch (error) {
        console.error('Error approving leave:', error);
    }
};

const rejectLeave = async (leaveId: number) => {
    try {
        await api.put(`/api/v1/events/${leaveId}/feedback`, {
            isApproved: false
        });
        await fetchLeaves();
    } catch (error) {
        console.error('Error rejecting leave:', error);
    }
};

const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
};

const formatLeaveType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
};

const getLeaveTypeBadgeClass = (type: string) => {
    switch(type) {
        case 'primary': return 'badge-outline-primary';
        case 'info': return 'badge-outline-info';
        case 'success': return 'badge-outline-success';
        case 'danger': return 'badge-outline-danger';
        default: return 'badge-outline-primary';
    }
};

const getStatusBadgeClass = (status: boolean | null) => {
    if (status === null) return 'badge-outline-warning';
    return status ? 'badge-outline-success' : 'badge-outline-danger';
};

const getStatusText = (status: boolean | null) => {
    if (status === null) return 'Pending';
    return status ? 'Approved' : 'Rejected';
};

const changePage = (page: number) => {
    if (page < 1 || page > Math.ceil(totalItems.value / pageSize.value)) return;
    currentPage.value = page;
    fetchLeaves();
};

onMounted(() => {
    fetchLeaves();
});
</script>