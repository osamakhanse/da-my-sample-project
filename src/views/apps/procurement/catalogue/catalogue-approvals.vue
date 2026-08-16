<template>
    <div v-if="!loading" class="space-y-5">
        <div class="text-sm text-gray-500">
            <router-link to="/apps/procurement/catalogue" class="hover:text-primary">Item Catalogue</router-link>
            <span> / </span>
            <span>Approval queue</span>
        </div>
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
                <h1 class="text-2xl font-bold text-gray-800 dark:text-white-light">Catalogue — Pending approvals</h1>
                <p class="text-sm text-gray-500 mt-1">
                    Inserts, updates, and deletes to catalogue data require authorised review before they apply and sync procurement sheets.
                </p>
            </div>
            <router-link to="/apps/procurement/catalogue" class="btn btn-outline-primary">← Catalogue items</router-link>
        </div>

        <div class="space-y-3">
            <div v-for="a in pendingOnly" :key="a.id" class="panel p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div class="flex-1">
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="badge" :class="typeBadge(a.type)">{{ a.type }}</span>
                        <span class="badge" :class="statusBadge(a.status)">{{ a.status }}</span>
                        <span class="font-mono text-sm text-gray-600">{{ a.itemSku }}</span>
                    </div>
                    <div class="font-semibold mt-2">{{ a.itemTitle }}</div>
                    <p class="text-sm text-gray-600 mt-1">{{ a.summary }}</p>
                    
                    <div v-if="a.candidateDetails" class="mt-3 bg-gray-50 border rounded p-3 grid grid-cols-2 gap-2 text-sm">
                        <div v-if="a.candidateDetails.vendor"><span class="text-gray-500">Vendor:</span> {{ a.candidateDetails.vendor }}</div>
                        <div v-if="a.candidateDetails.vendorUrl"><span class="text-gray-500">URL:</span> <a :href="a.candidateDetails.vendorUrl" target="_blank" class="text-primary hover:underline truncate inline-block w-32 align-bottom">Link</a></div>
                        <div v-if="a.candidateDetails.price"><span class="text-gray-500">Price:</span> ${{ a.candidateDetails.price }}</div>
                        <div v-if="a.candidateDetails.discount"><span class="text-gray-500">Discount:</span> {{ a.candidateDetails.discount }}%</div>
                        <div v-if="a.candidateDetails.tax"><span class="text-gray-500">Tax:</span> {{ a.candidateDetails.tax }}%</div>
                        <div v-if="a.candidateDetails.leadTime"><span class="text-gray-500">Lead Time:</span> {{ a.candidateDetails.leadTime }} days</div>
                    </div>
                    
                    <div class="text-xs text-gray-500 mt-3">Requested by {{ a.requestedBy }} · {{ a.requestedAt }}</div>
                </div>
                <div v-if="canApprove" class="flex gap-2 shrink-0">
                    <button type="button" class="btn btn-success btn-sm" :disabled="processingId === a.id" @click="handleApprove(a.id)">Approve</button>
                    <button type="button" class="btn btn-outline-danger btn-sm" :disabled="processingId === a.id" @click="handleReject(a.id)">Reject</button>
                </div>
            </div>
            <div v-if="pendingOnly.length === 0" class="panel p-10 text-center text-gray-500">
                No pending catalogue approvals.
            </div>
        </div>

        <div class="panel p-5 bg-[#f8fafc] text-sm text-gray-600 border border-gray-200">
            <strong>Sync lifecycle:</strong> when an approval completes, queued changes propagate to procurement line candidates and optionally re-price open lines depending on workspace rules (design-only note).
        </div>
    </div>
    <div v-else class="p-10 text-center text-gray-500">
        <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
        <div class="mt-4">Loading approvals...</div>
    </div>
</template>

<script lang="ts" setup>
import { computed, ref, onMounted } from 'vue';
import { useMeta } from '@/composables/use-meta';
import { statusBadge } from './mock-data';
import { canEditProjects } from '@/utils/permissions';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';

useMeta({ title: 'Catalogue Approvals' });

const canApprove = computed(() => canEditProjects());

const loading = ref(false);
const approvals = ref<any[]>([]);

const fetchApprovals = async () => {
    loading.value = true;
    try {
        const { data } = await api.get('/api/v1/catalogue/approvals');
        approvals.value = Array.isArray(data) ? data : [];
    } catch (e) {
        console.error('Failed to fetch catalogue approvals', e);
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    fetchApprovals();
});

const pendingOnly = computed(() => approvals.value.filter((x) => x.status === 'Pending'));

const processingId = ref<number | null>(null);

const handleApprove = async (id: number) => {
    const result = await Swal.fire({
        title: 'Approve Sync?',
        text: 'This will map the candidate fields back into the master catalogue.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Approve',
    });
    if (!result.isConfirmed) return;
    
    processingId.value = id;
    try {
        await api.post(`/api/v1/catalogue/approvals/${id}/approve`);
        Swal.fire('Approved', 'Catalogue has been successfully updated.', 'success');
        fetchApprovals();
    } catch (e: any) {
        const msg = e?.response?.data?.description || 'Failed to approve.';
        Swal.fire('Error', msg, 'error');
    } finally {
        processingId.value = null;
    }
};

const handleReject = async (id: number) => {
    const result = await Swal.fire({
        title: 'Reject Sync?',
        text: 'This will discard the catalogue sync request. The original candidate is unaffected.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Reject',
        confirmButtonColor: '#e7515a',
    });
    if (!result.isConfirmed) return;

    processingId.value = id;
    try {
        await api.post(`/api/v1/catalogue/approvals/${id}/reject`);
        Swal.fire('Rejected', 'The sync request was rejected.', 'success');
        fetchApprovals();
    } catch (e: any) {
        const msg = e?.response?.data?.description || 'Failed to reject.';
        Swal.fire('Error', msg, 'error');
    } finally {
        processingId.value = null;
    }
};

const typeBadge = (t: string) => {
    if (t === 'Insert') return 'bg-blue-50 text-blue-800 ring-1 ring-blue-200';
    if (t === 'Update') return 'bg-violet-50 text-violet-800 ring-1 ring-violet-200';
    return 'bg-rose-50 text-rose-800 ring-1 ring-rose-200';
};
</script>

<style scoped>
.badge {
    @apply inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full;
}
</style>
