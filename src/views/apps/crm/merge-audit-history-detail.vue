<template>
    <div class="crm-polish-page">
        <div class="crm-page-header flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
                <h2 class="text-2xl font-bold">Merge History Details</h2>
                <p class="text-white-dark mt-1 max-w-3xl">
                    Review snapshot details for merge group <span class="font-semibold">#{{ mergeGroupId }}</span>.
                </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <button type="button" class="btn btn-outline-danger" :disabled="undoing" @click="undoCurrentAction">
                    {{ undoing ? 'Undoing...' : undoButtonText(actionLabel) }}
                </button>
                <router-link :to="backRoute" class="btn btn-outline-primary">{{ backLabel }}</router-link>
            </div>
        </div>

        <div v-if="loading" class="crm-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] text-white-dark">
            Loading snapshot details...
        </div>

        <div v-else-if="errorMessage" class="crm-panel panel border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="rounded-xl border border-danger/25 bg-danger/5 text-danger px-4 py-3">
                {{ errorMessage }}
            </div>
        </div>

        <template v-else>
            <div class="crm-panel crm-detail-shell panel border-[#e0e6ed] dark:border-[#1b2e4b]">
                <div class="crm-detail-strip flex flex-wrap items-center gap-2 mb-4">
                    <span class="badge" :class="actionBadgeClass(actionLabel)">{{ actionLabel || '—' }}</span>
                    <span class="text-sm text-white-dark">{{ createdAtLabel }}</span>
                    <span class="text-sm text-white-dark">·</span>
                    <span class="text-sm text-white-dark">Resolved by {{ resolvedByLabel }}</span>
                </div>

                <div class="space-y-4">
                    <div>
                        <div class="text-sm font-semibold mb-2">Previous contact state</div>
                        <div v-if="detail.previousContactSnapshot" class="crm-snapshot-card rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-3 text-sm">
                            <div>Name: {{ previousContactValue('name') }}</div>
                            <div>Client ID: {{ previousContactValue('clientId') }}</div>
                            <div>Client: {{ previousContactValue('clientName') }}</div>
                            <div>Email: {{ previousContactValue('email') }}</div>
                            <div>Phone: {{ previousContactValue('phone') }}</div>
                            <div>Job title: {{ previousContactValue('jobTitle') }}</div>
                            <div class="mt-2">
                                <span class="font-semibold">Notes:</span>
                                <div class="mt-1 whitespace-pre-wrap break-words text-white-dark">{{ previousContactValue('notes') }}</div>
                            </div>
                        </div>
                        <div v-else class="text-sm text-white-dark">Previous contact snapshot is unavailable for this entry.</div>
                    </div>

                    <div>
                        <div class="text-sm font-semibold mb-2">Deleted leads</div>
                        <div v-if="detail.deletedLeads.length" class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div
                                v-for="lead in detail.deletedLeads"
                                :key="snapshotKey(lead)"
                                class="crm-snapshot-card rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-3 text-sm"
                            >
                                <div class="font-semibold mb-1">Lead #{{ displaySnapshotValue(lead, 'id') }}</div>
                                <div>Name: {{ displaySnapshotValue(lead, 'name') }}</div>
                                <div>Client: {{ deletedLeadClientValue(lead) }}</div>
                                <div>Email: {{ displaySnapshotValue(lead, 'email') }}</div>
                                <div>Phone: {{ displaySnapshotValue(lead, 'phone') }}</div>
                                <div>Location: {{ displaySnapshotValue(lead, 'location') }}</div>
                                <div>Source: {{ displaySnapshotValue(lead, 'source') }}</div>
                                <div>Referral source: {{ displaySnapshotValue(lead, 'referralSource') }}</div>
                                <div>Project budget: {{ displaySnapshotValue(lead, 'projectBudget') }}</div>
                                <div>Project start: {{ displaySnapshotValue(lead, 'projectStartDate') }}</div>
                                <div>Status: {{ displaySnapshotValue(lead, 'status') }}</div>
                                <div class="mt-2">
                                    <span class="font-semibold">Note:</span>
                                    <div class="mt-1 whitespace-pre-wrap break-words text-white-dark">{{ displaySnapshotValue(lead, 'note') }}</div>
                                </div>
                            </div>
                        </div>
                        <div v-else class="text-sm text-white-dark">No deleted lead snapshots are available for this entry.</div>
                    </div>
                </div>
            </div>
        </template>
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import { useMeta } from '@/composables/use-meta';

useMeta({ title: 'CRM · Merge History Details' });

type SnapshotRecord = Record<string, unknown>;

interface MergeHistoryDetailApiResponse {
    mergeGroupId: string;
    baseLeadId?: number | null;
    survivingContactId?: number | null;
    snapshotData?: Record<string, unknown> | null;
    mergedLeads?: SnapshotRecord[] | null;
    previousContactSnapshot?: SnapshotRecord | null;
    deletedLeads?: SnapshotRecord[] | null;
}

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const errorMessage = ref('');
const undoing = ref(false);
const detail = ref<{ previousContactSnapshot: SnapshotRecord | null; deletedLeads: SnapshotRecord[] }>({
    previousContactSnapshot: null,
    deletedLeads: [],
});

const mergeGroupId = computed(() => String(route.params.mergeGroupId || '').trim());
const actionLabel = computed(() => String(route.query.action || '').trim());
const resolvedByLabel = computed(() => String(route.query.resolvedBy || '').trim() || '—');
const createdAtLabel = computed(() => formatDateTime(String(route.query.createdAt || '').trim()));
const openedFromDuplicateResolution = computed(() => String(route.query.source || '').trim().toLowerCase() === 'duplicate');
const duplicateHistoryPage = computed(() => {
    const raw = String(route.query.historyPage || '').trim();
    if (!raw) return '';
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? String(Math.floor(parsed)) : '';
});
const backRoute = computed(() =>
    openedFromDuplicateResolution.value
        ? {
              path: '/apps/crm/duplicate-resolution',
              query: {
                  focus: 'history',
                  ...(duplicateHistoryPage.value ? { historyPage: duplicateHistoryPage.value } : {}),
              },
          }
        : '/apps/crm/merge-audit-history',
);
const backLabel = computed(() => (openedFromDuplicateResolution.value ? 'Back to Duplicate Resolution' : 'Back to Lead History'));

const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3200,
    customClass: { container: 'toast' },
});

function formatDateTime(value?: string | null): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function actionBadgeClass(action?: string | null): string {
    const normalized = String(action || '').toLowerCase();
    if (normalized.includes('merge')) return 'badge-outline-primary';
    if (normalized.includes('create')) return 'badge-outline-success';
    return 'badge-outline-warning';
}

function isCreatedNewAction(action?: string | null): boolean {
    return String(action || '').toLowerCase().includes('create');
}

function undoButtonText(action?: string | null): string {
    return isCreatedNewAction(action) ? 'Undo created contact' : 'Undo merge';
}

function undoDialogCopy(action?: string | null): { title: string; text: string; confirmButtonText: string; successTitle: string; errorTitle: string; errorFallback: string } {
    if (isCreatedNewAction(action)) {
        return {
            title: 'Confirm undo created contact',
            text: 'This will remove the created contact and put the lead back for review.',
            confirmButtonText: 'Yes, undo created contact',
            successTitle: 'Created contact action undone successfully.',
            errorTitle: 'Cannot undo created contact',
            errorFallback: 'Cannot undo this action because the contact or lead has changed since it was created.',
        };
    }
    return {
        title: 'Confirm undo merge',
        text: 'This will restore the contact and leads to how they were before the merge.',
        confirmButtonText: 'Yes, undo merge',
        successTitle: 'Merge undone successfully.',
        errorTitle: 'Cannot undo merge',
        errorFallback: 'Cannot undo this merge because the contact or lead has changed since the merge.',
    };
}

function getErrorMessage(error: unknown, fallback: string): string {
    const err = error as { response?: { data?: { description?: string; message?: string; error?: string } }; message?: string };
    return err?.response?.data?.description || err?.response?.data?.message || err?.response?.data?.error || err?.message || fallback;
}

async function postUndoMerge(groupId: string, payload: Record<string, string> = {}) {
    try {
        return await api.post(`/api/v1/contacts/undo-merge/${groupId}`, payload);
    } catch (error) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
            return api.post(`/api/v1/contacts/merge-history/${groupId}/undo`, payload);
        }
        throw error;
    }
}

async function undoCurrentAction() {
    if (!mergeGroupId.value || undoing.value) return;
    const copy = undoDialogCopy(actionLabel.value);
    const result = await Swal.fire({
        title: copy.title,
        text: copy.text,
        showCancelButton: true,
        confirmButtonText: copy.confirmButtonText,
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        width: 430,
    });
    if (!result.isConfirmed) return;

    undoing.value = true;
    try {
        await postUndoMerge(mergeGroupId.value);
        toast.fire({ icon: 'success', title: copy.successTitle });
        await router.push('/apps/crm/merge-audit-history');
    } catch (error) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 400) {
            await Swal.fire({
                icon: 'warning',
                title: 'Dependency resolution required',
                text: 'This undo needs additional value selection. Opening Lead History for dependency resolution.',
                confirmButtonColor: '#3085d6',
            });
            await router.push(`/apps/crm/merge-audit-history?entry=${mergeGroupId.value}`);
            return;
        }
        await Swal.fire({
            icon: 'error',
            title: copy.errorTitle,
            text: getErrorMessage(error, copy.errorFallback),
            confirmButtonColor: '#3085d6',
            width: 460,
        });
    } finally {
        undoing.value = false;
    }
}

function displaySnapshotValue(record: SnapshotRecord | null | undefined, key: string): string {
    if (!record) return '—';
    const value = record[key];
    if (value === null || value === undefined || value === '') return '—';
    if (Array.isArray(value)) return value.filter(Boolean).join(', ') || '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
}

function firstAvailableSnapshotValue(record: SnapshotRecord | null | undefined, keys: string[]): string {
    if (!record) return '—';
    for (const key of keys) {
        const value = displaySnapshotValue(record, key);
        if (value !== '—') return value;
    }
    return '—';
}

function deletedLeadClientValue(lead: SnapshotRecord | null | undefined): string {
    const clientName = displaySnapshotValue(lead, 'clientName');
    if (clientName !== '—') return clientName;
    return displaySnapshotValue(lead, 'company');
}

function previousContactValue(key: string): string {
    const snapshot = detail.value.previousContactSnapshot;
    if (!snapshot) return '—';
    if (key === 'name') {
        const directName = displaySnapshotValue(snapshot, 'name');
        if (directName !== '—') return directName;
        const firstName = firstAvailableSnapshotValue(snapshot, ['firstName', 'oldFirstName', 'appliedFirstName']);
        const lastName = firstAvailableSnapshotValue(snapshot, ['lastName', 'oldLastName', 'appliedLastName']);
        return [firstName === '—' ? '' : firstName, lastName === '—' ? '' : lastName].filter(Boolean).join(' ') || '—';
    }
    if (key === 'clientName') {
        const directClient = displaySnapshotValue(snapshot, 'clientName');
        if (directClient !== '—') return directClient;
        const directCompany = displaySnapshotValue(snapshot, 'companyName');
        if (directCompany !== '—') return directCompany;
        const client = snapshot.client as SnapshotRecord | undefined;
        const nestedClient = displaySnapshotValue(client, 'clientName');
        if (nestedClient !== '—') return nestedClient;
        return displaySnapshotValue(client, 'companyName');
    }
    if (key === 'clientId') {
        return firstAvailableSnapshotValue(snapshot, ['clientId', 'oldClientId', 'appliedClientId']);
    }
    if (key === 'email') {
        return firstAvailableSnapshotValue(snapshot, ['email', 'oldEmail', 'appliedEmail']);
    }
    if (key === 'phone') {
        return firstAvailableSnapshotValue(snapshot, ['phone', 'oldPhone', 'appliedPhone']);
    }
    if (key === 'jobTitle') {
        return firstAvailableSnapshotValue(snapshot, ['jobTitle', 'oldJobTitle', 'appliedJobTitle']);
    }
    if (key === 'notes') {
        return firstAvailableSnapshotValue(snapshot, ['notes', 'note', 'oldNotes', 'oldNote']);
    }
    return displaySnapshotValue(snapshot, key);
}

function snapshotKey(record: SnapshotRecord): string {
    const id = record.id;
    return id === null || id === undefined || id === '' ? JSON.stringify(record) : String(id);
}

async function loadDetail() {
    if (!mergeGroupId.value) {
        errorMessage.value = 'Merge group ID is missing in URL.';
        return;
    }
    loading.value = true;
    errorMessage.value = '';
    try {
        const response = await api.get<MergeHistoryDetailApiResponse>(`/api/v1/contacts/merge-history/${mergeGroupId.value}`);
        const data = response.data || {};
        const snapshotData = (data.snapshotData || {}) as Record<string, unknown>;
        const snapshotContact = (snapshotData.contact as SnapshotRecord | undefined) || null;
        const snapshotClient = (snapshotData.client as SnapshotRecord | undefined) || null;
        const previousFromSnapshotData =
            (snapshotData.previousContactSnapshot as SnapshotRecord | undefined) ||
            (snapshotData.previousContactState as SnapshotRecord | undefined) ||
            (snapshotData.previousContact as SnapshotRecord | undefined) ||
            snapshotContact ||
            null;
        const previousSnapshot =
            data.previousContactSnapshot ||
            (previousFromSnapshotData
                ? {
                      ...previousFromSnapshotData,
                      clientName:
                          displaySnapshotValue(previousFromSnapshotData, 'clientName') !== '—'
                              ? previousFromSnapshotData.clientName
                              : displaySnapshotValue(previousFromSnapshotData, 'companyName') !== '—'
                                ? previousFromSnapshotData.companyName
                                : snapshotClient?.clientName ?? snapshotClient?.companyName ?? null,
                      client: (previousFromSnapshotData.client as SnapshotRecord | undefined) || snapshotClient || undefined,
                  }
                : null);
        const mappedDeletedLeads = Array.isArray(data.deletedLeads) ? data.deletedLeads : Array.isArray(data.mergedLeads) ? data.mergedLeads : [];
        detail.value = {
            previousContactSnapshot: previousSnapshot,
            deletedLeads: mappedDeletedLeads,
        };
    } catch (error) {
        console.error('Error loading merge history detail:', error);
        errorMessage.value = 'Could not load merge history details.';
    } finally {
        loading.value = false;
    }
}

onMounted(async () => {
    await loadDetail();
});
</script>

<style scoped>
.crm-polish-page {
    @apply space-y-5;
}

.crm-page-header {
    @apply rounded-2xl border border-[#e0e6ed] bg-gradient-to-br from-white via-white to-primary/5 p-5 shadow-sm dark:border-[#1b2e4b] dark:from-[#0e1726] dark:via-[#0e1726] dark:to-primary/10;
}

.crm-panel {
    @apply rounded-2xl shadow-sm transition-shadow duration-200;
}

.crm-detail-shell {
    @apply relative overflow-hidden;
}

.crm-detail-shell::before {
    content: '';
    @apply absolute inset-0 pointer-events-none;
    background: linear-gradient(145deg, rgba(67, 97, 238, 0.05), rgba(67, 97, 238, 0.014) 48%, rgba(67, 97, 238, 0));
}

.crm-detail-strip {
    @apply rounded-xl border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/35 dark:bg-dark/35 p-3;
}

.crm-snapshot-card {
    @apply bg-white/80 shadow-sm transition-all duration-200 dark:bg-[#0b1220]/50;
}

.crm-snapshot-card:hover {
    @apply border-primary/35 shadow-md;
}

.dark .crm-detail-shell::before {
    background: linear-gradient(145deg, rgba(67, 97, 238, 0.1), rgba(67, 97, 238, 0.028) 48%, rgba(67, 97, 238, 0));
}

.badge {
    @apply px-2 py-1 text-xs rounded-full;
}
</style>
